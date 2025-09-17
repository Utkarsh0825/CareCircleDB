"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

export default function CreateCirclePage() {
  const supabase = createClient()
  const router = useRouter()
  const [circleName, setCircleName] = useState("")
  const [creating, setCreating] = useState(false)

  const generateInviteCode = () => {
    return Math.random().toString(36).substring(2, 10).toUpperCase()
  }

  const createCircle = async () => {
    if (!circleName.trim()) return
    setCreating(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const inviteCode = generateInviteCode()
      
      // Create circle
      const { data: circle, error: circleError } = await supabase
        .from('circles')
        .insert({
          name: circleName.trim(),
          invite_code: inviteCode,
          created_by: user.id
        })
        .select()
        .single()

      if (circleError) throw circleError

      // Update user to be patient and assign to circle
      const { error: userError } = await supabase
        .from('users')
        .update({
          role: 'patient',
          circle_id: circle.id
        })
        .eq('id', user.id)

      if (userError) throw userError

      router.push('/dashboard')
    } catch (error: unknown) {
      const err = error as Error
      alert(err.message || 'Failed to create circle')
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Create Your Care Circle</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Circle Name</label>
            <Input
              value={circleName}
              onChange={(e) => setCircleName(e.target.value)}
              placeholder="e.g., Sarah's Support Circle"
            />
          </div>
          <Button 
            onClick={createCircle} 
            disabled={creating || !circleName.trim()}
            className="w-full"
          >
            {creating ? 'Creating...' : 'Create Circle'}
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
