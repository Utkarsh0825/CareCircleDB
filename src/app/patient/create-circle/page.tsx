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
    const prefix = 'CARE'
    const randomNumber = Math.floor(1000 + Math.random() * 9000)
    return `${prefix}${randomNumber}`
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
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">Create Your Circle</CardTitle>
          <p className="text-muted-foreground">
            Set up your care circle and invite caregivers to join
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label htmlFor="circleName" className="block text-sm font-medium mb-2">
              Circle Name
            </label>
            <Input
              id="circleName"
              type="text"
              placeholder="e.g., Sarah's Support Circle"
              value={circleName}
              onChange={(e) => setCircleName(e.target.value)}
              required
            />
          </div>

          <div className="space-y-3">
            <h4 className="font-medium">As a Patient, you can:</h4>
            <ul className="text-sm text-muted-foreground space-y-1">
              <li>• Create tasks for caregivers to help with</li>
              <li>• Share daily updates and mood</li>
              <li>• Track your chemo treatment schedule</li>
              <li>• Receive support from your care circle</li>
            </ul>
          </div>

          <Button 
            onClick={createCircle} 
            disabled={creating || !circleName.trim()}
            className="w-full"
          >
            {creating ? "Creating Circle..." : "Create Circle"}
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}