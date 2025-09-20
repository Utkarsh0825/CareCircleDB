"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"


import { useToast } from '@/hooks/use-toast'
export default function CreateCirclePage() {
  const { toast } = useToast()

  const supabase = createClient()
  const router = useRouter()
  const [circleName, setCircleName] = useState("")
  const [creating, setCreating] = useState(false)
  const [user, setUser] = useState<{ id: string; email?: string } | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const checkUser = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/auth/signin')
        return
      }
      setUser(user)
      setLoading(false)
    }
    checkUser()
  }, [supabase.auth, router])

  const generateInviteCode = () => {
    const prefix = 'CARE'
    const randomNumber = Math.floor(1000 + Math.random() * 9000)
    return `${prefix}${randomNumber}`
  }

  const createCircle = async () => {
    if (!circleName.trim()) return
    setCreating(true)
    try {
      const response = await fetch('/api/circles/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ circleName: circleName.trim() }),
      })

      const data = await response.json()

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Failed to create circle')
      }

      // Redirect to dashboard
      router.push('/dashboard')
    } catch (error: unknown) {
      const err = error as Error
      toast({
          title: "Error",
          description: `Failed to create circle: ${err.message}`,
          variant: "destructive"
        })
    } finally {
      setCreating(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="p-6 text-center">
            <p>Loading...</p>
          </CardContent>
        </Card>
      </div>
    )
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