"use client"

import { useState, useEffect, useCallback, Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { Heart, ArrowLeft, Users } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { createClient } from "@/lib/supabase/client"

export const dynamic = 'force-dynamic'

function SignUpContent() {
  const [formData, setFormData] = useState({
    displayName: "",
    email: "",
    password: "",
    confirmPassword: ""
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [circleInfo, setCircleInfo] = useState<{ id: string; name: string; invite_code: string } | null>(null)
  const router = useRouter()
  const searchParams = useSearchParams()
  const inviteCode = searchParams.get('invite')
  const supabase = createClient()

  const fetchCircleInfo = useCallback(async (code: string) => {
    try {
      const { data: circle, error } = await supabase
        .from('circles')
        .select('*')
        .eq('invite_code', code)
        .eq('is_active', true)
        .single()

      if (error || !circle) {
        setError("Invalid invite code")
        return
      }

      setCircleInfo(circle)
    } catch {
      setError("Failed to validate invite code")
    }
  }, [supabase])

  useEffect(() => {
    if (inviteCode) {
      fetchCircleInfo(inviteCode)
    }
  }, [inviteCode, fetchCircleInfo])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError("")

    // Validation
    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match")
      setLoading(false)
      return
    }

    if (formData.password.length < 6) {
      setError("Password must be at least 6 characters")
      setLoading(false)
      return
    }

    try {
      // Sign up with Supabase Auth
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: formData.email,
        password: formData.password,
      })

      if (authError) {
        setError(authError.message)
        setLoading(false)
        return
      }

      if (authData.user && circleInfo) {
        // Create user profile
        const { error: profileError } = await supabase
          .from('users')
          .insert({
            id: authData.user.id,
            email: formData.email,
            display_name: formData.displayName,
            role: 'caregiver',
            circle_id: circleInfo.id,
          })

        if (profileError) {
          setError("Failed to create profile. Please try again.")
          setLoading(false)
          return
        }

        // Redirect to dashboard
        router.push('/dashboard')
      }
    } catch {
      setError("Something went wrong. Please try again.")
      setLoading(false)
    }
  }

  if (!inviteCode) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="text-center">
              <h2 className="text-xl font-semibold mb-2">Invalid Access</h2>
              <p className="text-muted-foreground mb-4">
                You need a valid invite code to join a circle.
              </p>
              <Button asChild>
                <Link href="/join">Get Invite Code</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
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

        {/* Circle Info */}
        {circleInfo && (
          <Card className="mb-6 bg-primary/5 border-primary/20">
            <CardContent className="pt-6">
              <div className="flex items-center space-x-3">
                <Users className="h-5 w-5 text-primary" />
                <div>
                  <h3 className="font-semibold">Circle Information</h3>
                  <p className="text-sm text-muted-foreground">
                    Circle: {circleInfo.name}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Invite Code: {circleInfo.invite_code}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Sign Up Form */}
        <Card>
          <CardHeader className="text-center">
            <CardTitle className="text-2xl">Join as a Caregiver</CardTitle>
            <CardDescription>
              You&apos;re joining {circleInfo?.name || 'Care Circle'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="displayName" className="block text-sm font-medium mb-2">
                  Your Name *
                </label>
                <Input
                  id="displayName"
                  type="text"
                  placeholder="e.g., John Smith"
                  value={formData.displayName}
                  onChange={(e) => setFormData(prev => ({ ...prev, displayName: e.target.value }))}
                  required
                />
              </div>

              <div>
                <label htmlFor="email" className="block text-sm font-medium mb-2">
                  Email
                </label>
                <Input
                  id="email"
                  type="email"
                  placeholder="your@email.com"
                  value={formData.email}
                  onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                  required
                />
                <p className="text-sm text-muted-foreground mt-1">
                  This email is from your sign-in
                </p>
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-medium mb-2">
                  Password
                </label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Create a password"
                  value={formData.password}
                  onChange={(e) => setFormData(prev => ({ ...prev, password: e.target.value }))}
                  required
                />
              </div>

              <div>
                <label htmlFor="confirmPassword" className="block text-sm font-medium mb-2">
                  Confirm Password
                </label>
                <Input
                  id="confirmPassword"
                  type="password"
                  placeholder="Confirm your password"
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData(prev => ({ ...prev, confirmPassword: e.target.value }))}
                  required
                />
              </div>

              {error && (
                <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-md">
                  {error}
                </div>
              )}

              <div className="space-y-3">
                <h4 className="font-medium">As a Caregiver, you can:</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• View and claim tasks to help out</li>
                  <li>• Read updates from the patient</li>
                  <li>• Send gifts and support</li>
                  <li>• Download calendar events for claimed tasks</li>
                </ul>
              </div>

              <div className="flex space-x-3">
                <Button type="button" variant="outline" className="flex-1" asChild>
                  <Link href="/join">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back
                  </Link>
                </Button>
                <Button type="submit" className="flex-1" disabled={loading}>
                  {loading ? "Joining..." : "Join Circle"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default function SignUpPage() {
  return (
    <Suspense fallback={<div className="p-6 text-center text-muted-foreground">Loading…</div>}>
      <SignUpContent />
    </Suspense>
  )
}