"use client"

import { useEffect, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

interface Treatment {
  id: string
  start_date: string
  cycle_length_days: number
  total_cycles: number
  current_cycle: number
  status: string
}

export default function ChemoPage() {
  const supabase = createClient()
  const [circleId, setCircleId] = useState<string | null>(null)
  const [treatments, setTreatments] = useState<Treatment[]>([])

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const { data: profile } = await supabase.from('users').select('circle_id').eq('id', user.id).single()
      if (!profile?.circle_id) return
      setCircleId(profile.circle_id)
      const { data } = await supabase
        .from('chemo_treatments')
        .select('id, start_date, cycle_length_days, total_cycles, current_cycle, status')
        .eq('circle_id', profile.circle_id)
        .order('start_date', { ascending: false })
      setTreatments(data || [])
    }
    init()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Chemo Schedule</h1>
        <p className="text-muted-foreground">Treatment dates and cycle overview</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Planned Treatments</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {treatments.length === 0 ? (
            <div className="text-sm text-muted-foreground">No treatments yet</div>
          ) : (
            treatments.map(t => (
              <div key={t.id} className="rounded-md border p-3">
                <div className="font-medium">Start: {new Date(t.start_date).toLocaleDateString()}</div>
                <div className="text-sm text-muted-foreground">Cycle length: {t.cycle_length_days} days · Total cycles: {t.total_cycles}</div>
                <div className="text-sm">Current cycle: {t.current_cycle} · Status: {t.status}</div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  )
}


