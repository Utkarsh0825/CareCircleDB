"use client"

import { useEffect, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

export default function SettingsPage() {
  const supabase = createClient()
  const [displayName, setDisplayName] = useState("")
  const [emailOptIn, setEmailOptIn] = useState(true)
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const { data } = await supabase.from('users').select('display_name, email_opt_in, avatar_url').eq('id', user.id).single()
      if (data) {
        setDisplayName(data.display_name || "")
        setEmailOptIn(Boolean(data.email_opt_in))
        setAvatarUrl(data.avatar_url)
      }
    }
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const onAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 5 * 1024 * 1024) { alert('Max 5MB'); return }
    if (!/(png|jpg|jpeg)$/i.test(file.name)) { alert('Only JPG/PNG'); return }
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const path = `${user.id}/${Date.now()}-${file.name}`
    const { error } = await supabase.storage.from('avatars').upload(path, file, { upsert: true })
    if (error) { alert(error.message); return }
    const { data: pub } = supabase.storage.from('avatars').getPublicUrl(path)
    setAvatarUrl(pub.publicUrl)
  }

  const save = async () => {
    setSaving(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    await supabase.from('users').update({ display_name: displayName, email_opt_in: emailOptIn, avatar_url: avatarUrl }).eq('id', user.id)
    setSaving(false)
    alert('Saved')
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Settings</h1>
        <p className="text-muted-foreground">Manage your profile and notifications</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <img src={avatarUrl || "/placeholder.svg"} alt="avatar" className="h-16 w-16 rounded-full border" />
            <input type="file" accept="image/png,image/jpeg" onChange={onAvatarChange} />
          </div>
          <div>
            <label className="block text-sm mb-1">Display name</label>
            <input className="w-full border rounded-md px-3 py-2 bg-background" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
          </div>
          <div className="flex items-center gap-2">
            <input id="emailOptIn" type="checkbox" checked={emailOptIn} onChange={(e) => setEmailOptIn(e.target.checked)} />
            <label htmlFor="emailOptIn" className="text-sm">Receive email notifications</label>
          </div>
          <Button onClick={save} disabled={saving}>{saving ? 'Saving...' : 'Save changes'}</Button>
        </CardContent>
      </Card>
    </div>
  )
}


