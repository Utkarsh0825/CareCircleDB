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

  const send = async () => {
    if (!circleId) return
    const text = inputRef.current?.value?.trim()
    if (!text) return
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    await supabase.from('chat_messages').insert({ circle_id: circleId, sender_id: user.id, message: text })
    if (inputRef.current) inputRef.current.value = ""
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Updates & Chat</h1>
        <p className="text-muted-foreground">Private conversation for your circle</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Group Chat</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-80 overflow-y-auto border rounded-md p-3 mb-3 space-y-2">
            {messages.map(m => (
              <div key={m.id} className="text-sm">
                <span className="text-muted-foreground mr-2">{new Date(m.created_at).toLocaleTimeString()}</span>
                {m.message}
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <input ref={inputRef} className="w-full border rounded-md px-3 py-2 bg-background" placeholder="Type a message" />
            <Button onClick={send}>Send</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}


