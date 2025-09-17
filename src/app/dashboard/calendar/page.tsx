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

  const claimTask = async (taskId: string) => {
    setClaimingId(taskId)
    try {
      const res = await fetch('/api/tasks/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ task_id: taskId })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.message)
      // Refresh tasks
      const iso = format(date, 'yyyy-MM-dd')
      const { data: tasks } = await supabase
        .from('tasks')
        .select('id, title, task_date, start_time, end_time, max_slots, claimed_slots, location')
        .eq('circle_id', circleId)
        .eq('task_date', iso)
        .order('start_time', { ascending: true })
      setTasks(tasks || [])
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Failed to claim task')
    } finally {
      setClaimingId(null)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Calendar</h1>
        <p className="text-muted-foreground">View and claim tasks for the day</p>
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Button variant="outline" onClick={() => setDate(addDays(date, -1))}>Previous</Button>
          <div className="flex items-center space-x-2">
            <CalendarIcon className="h-4 w-4" />
            <span className="font-medium">{format(date, 'EEEE, MMMM d, yyyy')}</span>
          </div>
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
                {tasks.map(task => (
                  <div key={task.id} className="border rounded-lg p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className="font-medium">{task.title}</h3>
                        <p className="text-sm text-muted-foreground mt-1">
                          {task.start_time} - {task.end_time}
                        </p>
                        {task.location && (
                          <p className="text-sm text-muted-foreground">📍 {task.location}</p>
                        )}
                        <p className="text-sm text-muted-foreground mt-2">
                          {task.claimed_slots} of {task.max_slots} slots claimed
                        </p>
                      </div>
                      <Button
                        size="sm"
                        onClick={() => claimTask(task.id)}
                        disabled={task.claimed_slots >= task.max_slots || claimingId === task.id}
                      >
                        {claimingId === task.id ? 'Claiming...' : 
                         task.claimed_slots >= task.max_slots ? 'Full' : 'Claim'}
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
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>Manage your tasks</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button className="w-full" variant="outline">
              View All Tasks
            </Button>
            <Button className="w-full" variant="outline">
              Download Calendar
            </Button>
            <Button className="w-full" variant="outline">
              Set Reminders
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}