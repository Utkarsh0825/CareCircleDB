"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Header } from "@/components/layout/header"
import { Sidebar } from "@/components/layout/sidebar"

interface User {
  id: string
  display_name: string
  role: string
  circle_id: string | null
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    const getUser = async () => {
      try {
        const { data: { user: authUser } } = await supabase.auth.getUser()
        
        if (!authUser) {
          router.push('/auth/signin')
          return
        }

        // Get user profile using API route
        console.log('Dashboard layout: Fetching user profile...')
        const profileResponse = await fetch('/api/users/profile')
        console.log('Profile response status:', profileResponse.status)
        
        if (!profileResponse.ok) {
          console.error('Profile fetch failed, redirecting to sign in')
          router.push('/auth/signin')
          return
        }
        
        const profileData = await profileResponse.json()
        console.log('Profile data:', profileData)
        
        if (!profileData.success || !profileData.user) {
          console.error('Profile data invalid, redirecting to sign in')
          router.push('/auth/signin')
          return
        }
        
        const userProfile = profileData.user

        setUser(userProfile)
      } catch (error) {
        console.error('Error fetching user:', error)
        router.push('/auth/signin')
      } finally {
        setLoading(false)
      }
    }

    getUser()
  }, [router, supabase])

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    router.push('/')
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p>Loading...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return null
  }

  return (
    <div className="min-h-screen bg-background">
      <Header user={user} onSignOut={handleSignOut} />
      <div className="flex">
        <Sidebar />
        <main className="flex-1 p-4 md:p-6">
          {children}
        </main>
      </div>
    </div>
  )
}
