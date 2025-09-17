"use client"

import { useEffect, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

interface Member {
  id: string
  display_name: string
  email: string
  avatar_url: string | null
}

export default function SuperstarsPage() {
  const supabase = createClient()
  const [inviteCode, setInviteCode] = useState<string | null>(null)
  const [members, setMembers] = useState<Member[]>([])

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const { data: me } = await supabase.from('users').select('circle_id').eq('id', user.id).single()
      if (!me?.circle_id) return
      // fetch circle invite code and members
      const [{ data: circle }, { data: list }] = await Promise.all([
        supabase.from('circles').select('invite_code').eq('id', me.circle_id).single(),
        supabase.from('users').select('id, display_name, email, avatar_url').eq('circle_id', me.circle_id).order('joined_at', { ascending: true })
      ])
      setInviteCode(circle?.invite_code || null)
      setMembers(list || [])
    }
    init()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Superstars</h1>
        <p className="text-muted-foreground">Share the invite code to add caregivers</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Invite Code</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-3">
            <div className="font-mono text-lg px-3 py-2 rounded-md border bg-background">{inviteCode || '—'}</div>
            <button
              className="text-sm px-3 py-2 rounded-md border hover:bg-accent"
              onClick={() => inviteCode && navigator.clipboard.writeText(inviteCode)}
            >Copy</button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Members</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {members.map(m => (
              <div key={m.id} className="flex items-center gap-3 border rounded-md p-3">
                <img src={m.avatar_url || '/placeholder.svg'} className="h-10 w-10 rounded-full border" alt="" />
                <div>
                  <div className="font-medium">{m.display_name}</div>
                  <div className="text-xs text-muted-foreground">{m.email}</div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}


