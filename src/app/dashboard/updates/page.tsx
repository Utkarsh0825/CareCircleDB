"use client"

import { useEffect, useRef, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

interface Message {
  id: string
  sender_id: string
  message: string
  created_at: string
}

export default function UpdatesPage() {
  const supabase = createClient()
  const [circleId, setCircleId] = useState<string | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const { data: profile } = await supabase.from('users').select('circle_id').eq('id', user.id).single()
      if (!profile?.circle_id) return
      setCircleId(profile.circle_id)
      const { data } = await supabase
        .from('chat_messages')
        .select('id, sender_id, message, created_at')
        .eq('circle_id', profile.circle_id)
        .order('created_at', { ascending: true })
      setMessages(data || [])
    }
    init()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!circleId) return
    const channel = supabase.channel(`chat-${circleId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_messages' }, (payload) => {
        const row = payload.new as { id: string; sender_id: string; message: string; created_at: string; circle_id: string }
        if (row.circle_id !== circleId) return
        setMessages((prev) => [...prev, { id: row.id, sender_id: row.sender_id, message: row.message, created_at: row.created_at }])
      })
      .subscribe()
    return () => { supabase.removeChannel(channel) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [circleId])

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    const input = inputRef.current
    if (!input?.value.trim() || !circleId) return

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { error } = await supabase
      .from('chat_messages')
      .insert({
        circle_id: circleId,
        sender_id: user.id,
        message: input.value.trim()
      })

    if (error) {
      console.error('Error sending message:', error)
      return
    }

    input.value = ''
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Updates</h1>
        <p className="text-muted-foreground">Real-time chat with your care circle</p>
      </div>

      <Card className="h-[600px] flex flex-col">
        <CardHeader>
          <CardTitle>Group Chat</CardTitle>
        </CardHeader>
        <CardContent className="flex-1 flex flex-col">
          <div className="flex-1 overflow-y-auto space-y-3 mb-4">
            {messages.map(message => (
              <div key={message.id} className="flex items-start space-x-3">
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                  <span className="text-sm font-medium">
                    {message.sender_id.slice(0, 2).toUpperCase()}
                  </span>
                </div>
                <div className="flex-1">
                  <p className="text-sm text-muted-foreground">
                    {new Date(message.created_at).toLocaleTimeString()}
                  </p>
                  <p className="text-sm">{message.message}</p>
                </div>
              </div>
            ))}
          </div>
          <form onSubmit={sendMessage} className="flex space-x-2">
            <input
              ref={inputRef}
              type="text"
              placeholder="Type a message..."
              className="flex-1 px-3 py-2 border rounded-md bg-background"
            />
            <Button type="submit">Send</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}