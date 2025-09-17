"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { 
  Clock, 
  DollarSign, 
  Users, 
  FileText, 
  ArrowLeft,
  Heart
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { createClient } from "@/lib/supabase/client"
import { formatDate, getInitials } from "@/lib/utils"
import { MOOD_STATUS } from "@/lib/constants"

interface PatientUpdate {
  id: string
  message: string
  mood_status: keyof typeof MOOD_STATUS
  created_at: string
  patient: {
    display_name: string
  }
}

interface Task {
  id: string
  title: string
  task_date: string
  start_time: string
  end_time: string
  claimed_slots: number
  max_slots: number
}

interface Gift {
  id: string
  amount: number
  sender: {
    display_name: string
  }
  created_at: string
}

interface CircleStats {
  superstars: number
  updates: number
}

export default function DashboardPage() {
  const [user, setUser] = useState<{ id: string; display_name: string; role: string; circle_id: string } | null>(null)
  const [latestUpdate, setLatestUpdate] = useState<PatientUpdate | null>(null)
  const [tasks, setTasks] = useState<Task[]>([])
  const [gifts, setGifts] = useState<Gift[]>([])
  const [stats, setStats] = useState<CircleStats>({ superstars: 0, updates: 0 })
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const { data: { user: authUser } } = await supabase.auth.getUser()
        if (!authUser) return

        // Get user profile
        const { data: userProfile } = await supabase
          .from('users')
          .select('*')
          .eq('id', authUser.id)
          .single()

        if (!userProfile?.circle_id) return

        setUser(userProfile)

        // Get latest patient update
        const { data: latestUpdateData } = await supabase
          .from('patient_updates')
          .select(`
            id,
            message,
            mood_status,
            created_at,
            patient:users!patient_updates_patient_id_fkey(display_name)
          `)
          .eq('circle_id', userProfile.circle_id)
          .order('created_at', { ascending: false })
          .limit(1)
          .single()

        setLatestUpdate(latestUpdateData)

        // Get today's tasks
        const today = new Date().toISOString().split('T')[0]
        const { data: tasksData } = await supabase
          .from('tasks')
          .select('id, title, task_date, start_time, end_time, claimed_slots, max_slots')
          .eq('circle_id', userProfile.circle_id)
          .eq('task_date', today)
          .eq('status', 'active')

        setTasks(tasksData || [])

        // Get recent gifts
        const { data: giftsData } = await supabase
          .from('gifts')
          .select(`
            id,
            amount,
            created_at,
            sender:users!gifts_sender_id_fkey(display_name)
          `)
          .eq('circle_id', userProfile.circle_id)
          .order('created_at', { ascending: false })
          .limit(5)

        setGifts(giftsData || [])

        // Get circle stats
        const { count: superstarsCount } = await supabase
          .from('users')
          .select('*', { count: 'exact', head: true })
          .eq('circle_id', userProfile.circle_id)
          .eq('role', 'caregiver')

        const { count: updatesCount } = await supabase
          .from('patient_updates')
          .select('*', { count: 'exact', head: true })
          .eq('circle_id', userProfile.circle_id)

        setStats({
          superstars: superstarsCount || 0,
          updates: updatesCount || 0
        })

      } catch (error) {
        console.error('Error fetching dashboard data:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchDashboardData()
  }, [supabase])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  const totalGifts = gifts.reduce((sum, gift) => sum + gift.amount, 0)
  const unclaimedTasks = tasks.filter(task => task.claimed_slots < task.max_slots)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Welcome back, {user?.display_name}</h1>
          <p className="text-muted-foreground">
            Here&apos;s what&apos;s happening in your care circle today. As a Caregiver, you can claim tasks, read updates, and support the patient.
          </p>
        </div>
        <Button variant="outline" asChild>
          <a href="/dashboard">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Home
          </a>
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Latest Update */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <FileText className="mr-2 h-5 w-5" />
                Latest Update
              </CardTitle>
              <CardDescription>
                Most recent post from {latestUpdate?.patient?.display_name || 'the patient'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {latestUpdate ? (
                <div className="space-y-4">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                      <span className="text-sm font-medium">
                        {getInitials(latestUpdate.patient.display_name)}
                      </span>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <span className="font-medium">{latestUpdate.patient.display_name}</span>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${MOOD_STATUS[latestUpdate.mood_status].color} text-white`}>
                          {MOOD_STATUS[latestUpdate.mood_status].label}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {formatDate(latestUpdate.created_at)}
                      </p>
                    </div>
                  </div>
                  <p className="text-sm">{latestUpdate.message}</p>
                </div>
              ) : (
                <p className="text-muted-foreground">No updates yet</p>
              )}
            </CardContent>
          </Card>

          {/* What's Needed Now */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Clock className="mr-2 h-5 w-5" />
                What's Needed Now
              </CardTitle>
              <CardDescription>
                Unclaimed tasks for today and tomorrow
              </CardDescription>
            </CardHeader>
            <CardContent>
              {unclaimedTasks.length > 0 ? (
                <div className="space-y-3">
                  {unclaimedTasks.map((task) => (
                    <div key={task.id} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                      <div>
                        <p className="font-medium">{task.title}</p>
                        <p className="text-sm text-muted-foreground">
                          {task.start_time} - {task.end_time}
                        </p>
                      </div>
                      <Button size="sm">Claim Task</Button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Clock className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                  <p className="text-muted-foreground mb-2">No tasks need claiming</p>
                  <p className="text-sm text-muted-foreground">
                    All tasks are covered for now. Great job, team!
                  </p>
                  <Button className="mt-4" asChild>
                    <a href="/dashboard/calendar">View Calendar</a>
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Gifts */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <DollarSign className="mr-2 h-5 w-5" />
                Gifts
              </CardTitle>
              <CardDescription>Support received</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center mb-4">
                <div className="text-3xl font-bold text-primary">${totalGifts.toFixed(2)}</div>
                <p className="text-sm text-muted-foreground">Total raised</p>
              </div>
              
              {gifts.length > 0 && (
                <div className="space-y-2">
                  <p className="text-sm font-medium">Recent gifts:</p>
                  {gifts.map((gift) => (
                    <div key={gift.id} className="flex justify-between text-sm">
                      <span>{gift.sender.display_name}</span>
                      <span className="font-medium">${gift.amount.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              )}
              
              <Button className="w-full mt-4">Send a Gift</Button>
            </CardContent>
          </Card>

          {/* Circle Info */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Users className="mr-2 h-5 w-5" />
                Circle Info
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm">Superstars</span>
                  <span className="font-medium">{stats.superstars}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">Updates</span>
                  <span className="font-medium">{stats.updates}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
