"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Heart, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { createClient } from "@/lib/supabase/client"

export default function JoinCirclePage() {
  const [inviteCode, setInviteCode] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const router = useRouter()
  const supabase = createClient()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError("")

    try {
      // Validate invite code format - exactly 8 characters: 4 letters + 4 numbers
      if (!inviteCode.match(/^[A-Z]{4}\d{4}$/)) {
        setError("Invalid invite code format. Please use format: CARE1234 (8 characters)")
        setLoading(false)
        return
      }

      // Check if circle exists using API route
      const response = await fetch('/api/circles/join', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ inviteCode }),
      })

      const data = await response.json()

      if (!response.ok || !data.success) {
        setError(data.error || "Invalid invite code. Please check and try again.")
        setLoading(false)
        return
      }

      // Redirect to sign up with invite code
      router.push(`/auth/signup?invite=${inviteCode}`)
    } catch {
      setError("Something went wrong. Please try again.")
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-4">
            <Heart className="h-8 w-8 text-primary mr-2" />
            <span className="text-2xl font-bold">CareCircle</span>
          </div>
        </div>

        {/* Join Form */}
        <Card>
          <CardHeader className="text-center">
            <CardTitle className="text-2xl">Join a Circle</CardTitle>
            <CardDescription>
              Enter your invite code to join a care circle
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="inviteCode" className="block text-sm font-medium mb-2">
                  Invite Code
                </label>
                <Input
                  id="inviteCode"
                  type="text"
                  placeholder="CARE1234"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                  maxLength={8}
                  required
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Format: CARE1234 (8 characters: 4 letters + 4 numbers)
                </p>
              </div>

              {error && (
                <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-md">
                  {error}
                </div>
              )}

              <div className="text-sm text-muted-foreground">
                As a Caregiver, you&apos;ll be able to claim tasks, read updates, and support the patient.
              </div>

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Validating..." : "Continue"}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </form>

            <div className="mt-6 text-center space-y-2">
              <p className="text-sm text-muted-foreground">
                Already have an account?{" "}
                <Link href="/auth/signin" className="text-primary hover:underline">
                  Sign in here
                </Link>
              </p>
              <p className="text-sm text-muted-foreground">
                Are you a patient?{" "}
                <Link href="/patient/create-circle" className="text-primary hover:underline">
                  Create your circle
                </Link>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}