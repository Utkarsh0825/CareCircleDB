"use client"

import { useState, useEffect, useCallback, Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { Heart, ArrowLeft, Users, UserPlus, UserCheck } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { createClient } from "@/lib/supabase/client"

export const dynamic = 'force-dynamic'

type UserType = 'patient' | 'caregiver' | null

function SignUpContent() {
  const [userType, setUserType] = useState<UserType>(null)
  const [formData, setFormData] = useState({
    displayName: "",
    email: "",
    password: "",
    confirmPassword: "",
    circleName: "",
    inviteCode: ""
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [circleInfo, setCircleInfo] = useState<{ id: string; name: string; invite_code: string } | null>(null)
  const router = useRouter()
  const searchParams = useSearchParams()
  const inviteCode = searchParams.get('invite')
  const supabase = createClient()
  
  console.log('Signup page loaded - inviteCode:', inviteCode, 'searchParams:', searchParams.toString())

  const fetchCircleInfo = useCallback(async (code: string) => {
    try {
      console.log('Fetching circle info for invite code:', code)
      setError("") // Clear any previous errors
      const response = await fetch('/api/circles/join', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ inviteCode: code }),
      })

      const data = await response.json()
      console.log('Circle info response:', { response: response.ok, data })

      if (!response.ok || !data.success) {
        console.log('Circle info error:', data.error)
        setError(data.error || "Invalid invite code")
        return
      }

      console.log('Setting circle info:', data.circle)
      setCircleInfo(data.circle)
      setUserType('caregiver')
      setError("") // Clear error on success
    } catch (error) {
      console.log('Circle info fetch error:', error)
      setError("Failed to validate invite code")
    }
  }, [])

  useEffect(() => {
    console.log('Signup page useEffect - inviteCode:', inviteCode, 'userType:', userType)
    if (inviteCode) {
      fetchCircleInfo(inviteCode)
    }
  }, [inviteCode])

  useEffect(() => {
    console.log('UserType changed to:', userType)
  }, [userType])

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

    if (userType === 'patient' && !formData.circleName.trim()) {
      setError("Circle name is required")
      setLoading(false)
      return
    }

    if (userType === 'caregiver' && !circleInfo && !formData.inviteCode.trim()) {
      setError("Invite code is required")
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
        if (authError.message.includes('already registered') || authError.message.includes('User already registered')) {
          // User already exists, try to sign them in and then join the circle
          console.log('User already exists, attempting to sign in...')
          const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
            email: formData.email,
            password: formData.password,
          })

          if (signInError) {
            setError("User already exists. Please sign in with your existing password.")
            setLoading(false)
            return
          }

          if (signInData.user) {
            // User successfully signed in, now handle the circle joining
            if (userType === 'caregiver') {
              // Use existing circle info or validate new invite code
              let targetCircle = circleInfo
              
              if (!targetCircle && formData.inviteCode) {
                const circleResponse = await fetch('/api/circles/join', {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                  },
                  body: JSON.stringify({ inviteCode: formData.inviteCode }),
                })

                if (!circleResponse.ok) {
                  const errorData = await circleResponse.json()
                  setError(errorData.error || "Invalid invite code")
                  setLoading(false)
                  return
                }

                const circleData = await circleResponse.json()
                targetCircle = circleData.circle
              }

              if (!targetCircle) {
                setError("No valid circle found")
                setLoading(false)
                return
              }

              // Create user profile for existing user
              console.log('Creating caregiver profile for existing user with data:', {
                userId: signInData.user.id,
                email: formData.email,
                displayName: formData.displayName,
                role: 'caregiver',
                circleId: targetCircle.id,
              })
              
          const profileResponse = await fetch('/api/users/create-caregiver-profile', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              userId: signInData.user.id,
              email: formData.email,
              displayName: formData.displayName,
              role: 'caregiver',
              circleId: targetCircle.id,
            }),
          })

          console.log('Profile response status:', profileResponse.status)
          console.log('Profile response headers:', Object.fromEntries(profileResponse.headers.entries()))
          const profileData = await profileResponse.json()
          console.log('Profile response data:', profileData)

              if (!profileResponse.ok) {
                console.error('Profile creation failed:', profileData)
                if (profileData.error === 'User is already in a circle') {
                  setError("You are already a member of a care circle. Please sign in to access your dashboard.")
                } else {
                  setError(profileData.error || "Failed to create profile. Please try again.")
                }
                setLoading(false)
                return
              }

              console.log('Profile created successfully, redirecting to dashboard...')
              // Small delay to ensure profile is fully created
              await new Promise(resolve => setTimeout(resolve, 1000))
              // Redirect to dashboard
              router.push('/dashboard')
            } else {
              // Patient - user already exists, redirect to signin
              setError("User already exists. Please sign in instead.")
              setLoading(false)
              return
            }
          }
        } else {
          setError(authError.message)
        }
        setLoading(false)
        return
      }

      if (authData.user) {
        if (userType === 'patient') {
          // Create circle and user profile in one API call
          const circleResponse = await fetch('/api/circles/create', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ 
              circleName: formData.circleName,
              userData: {
                userId: authData.user.id,
                email: formData.email,
                displayName: formData.displayName,
                role: 'patient'
              }
            }),
          })

          if (!circleResponse.ok) {
            const errorData = await circleResponse.json()
            setError(errorData.error || "Failed to create circle. Please try again.")
            setLoading(false)
            return
          }

          // Redirect to dashboard
          router.push('/dashboard')
        } else if (userType === 'caregiver') {
          // Use existing circle info or validate new invite code
          let targetCircle = circleInfo
          
          if (!targetCircle && formData.inviteCode) {
            const circleResponse = await fetch('/api/circles/join', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({ inviteCode: formData.inviteCode }),
            })

            if (!circleResponse.ok) {
              const errorData = await circleResponse.json()
              setError(errorData.error || "Invalid invite code")
              setLoading(false)
              return
            }

            const circleData = await circleResponse.json()
            targetCircle = circleData.circle
          }

          if (!targetCircle) {
            setError("No valid circle found")
            setLoading(false)
            return
          }

          // Create user profile
          console.log('Creating caregiver profile with data:', {
            userId: authData.user.id,
            email: formData.email,
            displayName: formData.displayName,
            role: 'caregiver',
            circleId: targetCircle.id,
          })
          
          const profileResponse = await fetch('/api/users/create-caregiver-profile', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              userId: authData.user.id,
              email: formData.email,
              displayName: formData.displayName,
              role: 'caregiver',
              circleId: targetCircle.id,
            }),
          })

          console.log('Profile response status:', profileResponse.status)
          const profileData = await profileResponse.json()
          console.log('Profile response data:', profileData)

          if (!profileResponse.ok) {
            console.error('Profile creation failed:', profileData)
            if (profileData.error === 'User is already in a circle') {
              setError("You are already a member of a care circle. Please sign in to access your dashboard.")
            } else {
              setError(profileData.error || "Failed to create profile. Please try again.")
            }
            setLoading(false)
            return
          }

          console.log('Profile created successfully, redirecting to dashboard...')
          // Small delay to ensure profile is fully created
          await new Promise(resolve => setTimeout(resolve, 1000))
          // Redirect to dashboard
          router.push('/dashboard')
        }
      }
    } catch {
      setError("Something went wrong. Please try again.")
      setLoading(false)
    }
  }

  // If coming with invite code, show caregiver signup
  if (inviteCode && circleInfo) {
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

          {/* Sign Up Form */}
          <Card>
            <CardHeader className="text-center">
              <CardTitle className="text-2xl">Join as a Caregiver</CardTitle>
              <CardDescription>
                You&apos;re joining {circleInfo.name}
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
                    Email *
                  </label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="your@email.com"
                    value={formData.email}
                    onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                    required
                  />
                </div>

                <div>
                  <label htmlFor="password" className="block text-sm font-medium mb-2">
                    Password *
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
                    Confirm Password *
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
                    {error.includes('already registered') && (
                      <div className="mt-2">
                        <Link href="/auth/signin" className="text-primary hover:underline">
                          Sign in instead
                        </Link>
                      </div>
                    )}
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

  // Main signup page - choose user type
  if (!userType) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="w-full max-w-2xl">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="flex items-center justify-center mb-4">
              <Heart className="h-8 w-8 text-primary mr-2" />
              <span className="text-2xl font-bold">CareCircle</span>
            </div>
            <h1 className="text-3xl font-bold mb-2">Get Started</h1>
            <p className="text-muted-foreground">Choose how you&apos;d like to join CareCircle</p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {/* Patient Option */}
            <Card 
              className="cursor-pointer hover:shadow-lg transition-shadow border-2 hover:border-primary/50"
              onClick={() => setUserType('patient')}
            >
              <CardHeader className="text-center">
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                  <UserPlus className="h-6 w-6 text-primary" />
                </div>
                <CardTitle className="text-xl">I&apos;m a Patient</CardTitle>
                <CardDescription>
                  Create your own care circle and invite family and friends to support you
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="text-sm text-muted-foreground space-y-2">
                  <li>• Create your private care circle</li>
                  <li>• Share daily updates and mood</li>
                  <li>• Coordinate help from loved ones</li>
                  <li>• Track your treatment schedule</li>
                </ul>
                <Button className="w-full mt-4">
                  Create Circle
                </Button>
              </CardContent>
            </Card>

            {/* Caregiver Option */}
            <Card 
              className="cursor-pointer hover:shadow-lg transition-shadow border-2 hover:border-primary/50"
              onClick={() => setUserType('caregiver')}
            >
              <CardHeader className="text-center">
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                  <UserCheck className="h-6 w-6 text-primary" />
                </div>
                <CardTitle className="text-xl">I&apos;m a Caregiver</CardTitle>
                <CardDescription>
                  Join an existing care circle to support a loved one
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="text-sm text-muted-foreground space-y-2">
                  <li>• Join with an invite code</li>
                  <li>• Claim tasks to help out</li>
                  <li>• Read patient updates</li>
                  <li>• Send support and gifts</li>
                </ul>
                <Button className="w-full mt-4">
                  Join Circle
                </Button>
              </CardContent>
            </Card>
          </div>

          <div className="mt-8 text-center">
            <p className="text-sm text-muted-foreground">
              Already have an account?{" "}
              <Link href="/auth/signin" className="text-primary hover:underline">
                Sign in here
              </Link>
            </p>
          </div>
        </div>
      </div>
    )
  }

  // Patient signup form
  if (userType === 'patient') {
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

          {/* Sign Up Form */}
          <Card>
            <CardHeader className="text-center">
              <CardTitle className="text-2xl">Create Your Circle</CardTitle>
              <CardDescription>
                Set up your care circle and invite your support network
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
                    placeholder="e.g., Sarah Johnson"
                    value={formData.displayName}
                    onChange={(e) => setFormData(prev => ({ ...prev, displayName: e.target.value }))}
                    required
                  />
                </div>

                <div>
                  <label htmlFor="email" className="block text-sm font-medium mb-2">
                    Email *
                  </label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="your@email.com"
                    value={formData.email}
                    onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                    required
                  />
                </div>

                <div>
                  <label htmlFor="circleName" className="block text-sm font-medium mb-2">
                    Circle Name *
                  </label>
                  <Input
                    id="circleName"
                    type="text"
                    placeholder="e.g., Sarah's Care Circle"
                    value={formData.circleName}
                    onChange={(e) => setFormData(prev => ({ ...prev, circleName: e.target.value }))}
                    required
                  />
                </div>

                <div>
                  <label htmlFor="password" className="block text-sm font-medium mb-2">
                    Password *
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
                    Confirm Password *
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
                    {error.includes('already registered') && (
                      <div className="mt-2">
                        <Link href="/auth/signin" className="text-primary hover:underline">
                          Sign in instead
                        </Link>
                      </div>
                    )}
                  </div>
                )}

                <div className="space-y-3">
                  <h4 className="font-medium">As a Patient, you can:</h4>
                  <ul className="text-sm text-muted-foreground space-y-1">
                    <li>• Share daily updates and mood</li>
                    <li>• Create tasks for your caregivers</li>
                    <li>• Track your treatment schedule</li>
                    <li>• Receive support from your circle</li>
                  </ul>
                </div>

                <div className="flex space-x-3">
                  <Button type="button" variant="outline" className="flex-1" onClick={() => setUserType(null)}>
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back
                  </Button>
                  <Button type="submit" className="flex-1" disabled={loading}>
                    {loading ? "Creating..." : "Create Circle"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  // Caregiver signup form
  if (userType === 'caregiver') {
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

          {/* Sign Up Form */}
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
                    Email *
                  </label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="your@email.com"
                    value={formData.email}
                    onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                    required
                  />
                </div>

                <div>
                  <label htmlFor="inviteCode" className="block text-sm font-medium mb-2">
                    Invite Code *
                  </label>
                  <Input
                    id="inviteCode"
                    type="text"
                    placeholder="CARE1234"
                    value={formData.inviteCode}
                    onChange={(e) => setFormData(prev => ({ ...prev, inviteCode: e.target.value.toUpperCase() }))}
                    maxLength={8}
                    required
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Format: CARE1234 (8 characters: 4 letters + 4 numbers)
                  </p>
                </div>

                <div>
                  <label htmlFor="password" className="block text-sm font-medium mb-2">
                    Password *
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
                    Confirm Password *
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
                    {error.includes('already registered') && (
                      <div className="mt-2">
                        <Link href="/auth/signin" className="text-primary hover:underline">
                          Sign in instead
                        </Link>
                      </div>
                    )}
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
                  <Button type="button" variant="outline" className="flex-1" onClick={() => setUserType(null)}>
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back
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

  return null
}

export default function SignUpPage() {
  return (
    <Suspense fallback={<div className="p-6 text-center text-muted-foreground">Loading…</div>}>
      <SignUpContent />
    </Suspense>
  )
}