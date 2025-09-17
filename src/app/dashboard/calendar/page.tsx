"use client"

import { useEffect, useState } from "react"
import { addDays, format, startOfToday } from "date-fns"
import { Calendar as CalendarIcon, Clock } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

interface Task {
  id: string
  title: string
  task_date: string
  start_time: string
  end_time: string
  max_slots: number
  claimed_slots: number
  location: string | null
}

export default function CalendarPage() {
  const supabase = createClient()
  const [date, setDate] = useState<Date>(startOfToday())
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [claimingId, setClaimingId] = useState<string | null>(null)
  const [circleId, setCircleId] = useState<string | null>(null)

  useEffect(() => {
    const fetchTasks = async () => {
      setLoading(true)
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const { data: profile } = await supabase.from('users').select('*').eq('id', user.id).single()
      if (!profile?.circle_id) { setTasks([]); setLoading(false); return }
      setCircleId(profile.circle_id)
      const iso = format(date, 'yyyy-MM-dd')
      const { data } = await supabase
        .from('tasks')
        .select('id, title, task_date, start_time, end_time, max_slots, claimed_slots, location')
        .eq('circle_id', profile.circle_id)
        .eq('task_date', iso)
        .order('start_time', { ascending: true })
      setTasks(data || [])
      setLoading(false)
    }
    fetchTasks()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date])

  // Realtime updates for claims and tasks
  useEffect(() => {
    if (!circleId) return
    const channel = supabase.channel(`calendar-${circleId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'task_claims' }, () => {
        // refetch for current day
        const refetch = async () => {
          const iso = format(date, 'yyyy-MM-dd')
          const { data } = await supabase
            .from('tasks')
            .select('id, title, task_date, start_time, end_time, max_slots, claimed_slots, location')
            .eq('circle_id', circleId)
            .eq('task_date', iso)
            .order('start_time', { ascending: true })
          setTasks(data || [])
        }
        refetch()
      })
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [circleId, date])

  const handleClaim = async (taskId: string) => {
    try {
      setClaimingId(taskId)
      const res = await fetch("/api/tasks/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ task_id: taskId })
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        alert(err.message || "Unable to claim this task. Please try again.")
        return
      }
      // refresh list
      const iso = format(date, 'yyyy-MM-dd')
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const { data: profile } = await supabase.from('users').select('*').eq('id', user.id).single()
      if (!profile?.circle_id) return
      const { data } = await supabase
        .from('tasks')
        .select('id, title, task_date, start_time, end_time, max_slots, claimed_slots, location')
        .eq('circle_id', profile.circle_id)
        .eq('task_date', iso)
        .order('start_time', { ascending: true })
      setTasks(data || [])
    } finally {
      setClaimingId(null)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Calendar</h1>
          <p className="text-muted-foreground">View and manage tasks for your support circle</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => setDate(addDays(date, -1))}>Prev</Button>
          <Button variant="outline" disabled className="rounded-full">
            <CalendarIcon className="mr-2 h-4 w-4" /> {format(date, 'MMM d, yyyy')}
          </Button>
          <Button variant="outline" onClick={() => setDate(addDays(date, 1))}>Next</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Today&apos;s Tasks</CardTitle>
            <CardDescription>{format(date, 'EEEE, MMMM d')}</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-sm text-muted-foreground">Loading...</p>
            ) : tasks.length === 0 ? (
              <div className="text-center py-8">
                <Clock className="mx-auto h-10 w-10 text-muted-foreground mb-2" />
                <p className="text-muted-foreground">No tasks today</p>
              </div>
            ) : (
              <div className="space-y-3">
                {tasks.map((t) => (
                  <div key={t.id} className="flex items-center justify-between rounded-lg border p-3">
                    <div>
                      <p className="font-medium">{t.title}</p>
                      <p className="text-sm text-muted-foreground">
                        {t.start_time} - {t.end_time} {t.location ? `· ${t.location}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-sm text-muted-foreground">
                        {t.claimed_slots}/{t.max_slots} claimed
                      </div>
                      <Button
                        size="sm"
                        disabled={t.claimed_slots >= t.max_slots || claimingId === t.id}
                        onClick={() => handleClaim(t.id)}
                      >
                        {claimingId === t.id ? 'Claiming...' : 'Claim'}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Upcoming</CardTitle>
            <CardDescription>Next 30 days</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">Coming soon</p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}


