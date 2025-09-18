"use client"

import { useEffect, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

const moodOptions = [
  { value: 'great', emoji: '😊', label: 'Great' },
  { value: 'good', emoji: '🙂', label: 'Good' },
  { value: 'okay', emoji: '😐', label: 'Okay' },
  { value: 'tough', emoji: '😔', label: 'Tough' },
  { value: 'bad', emoji: '😢', label: 'Bad' }
] as const

export default function MoodPage() {
  const supabase = createClient()
  const [circleId, setCircleId] = useState<string | null>(null)
  const [selectedMood, setSelectedMood] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const profileResponse = await fetch('/api/users/profile')
      if (!profileResponse.ok) return
      const profileData = await profileResponse.json()
      if (!profileData.success || !profileData.user?.circle_id || profileData.user.role !== 'patient') return
      setCircleId(profileData.user.circle_id)
    }
    init()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const submitMood = async (mood: string) => {
    if (!circleId) return
    setSubmitting(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const response = await fetch('/api/mood/entries', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          mood: mood as 'great' | 'good' | 'okay' | 'tough' | 'bad',
          notes: null
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        console.error('Failed to save mood:', errorData)
        return
      }
      setSelectedMood(mood)
      // Trigger email if tough or bad
      if (mood === 'tough' || mood === 'bad') {
        await fetch('/api/notifications/bad-day', { method: 'POST', body: JSON.stringify({ mood }) })
      }
    } finally {
      setSubmitting(false)
    }
  }

  if (!circleId) {
    return <div className="p-6 text-center text-muted-foreground">Only patients can access mood tracking</div>
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">How are you feeling today?</h1>
        <p className="text-muted-foreground">Your caregivers will be notified if you select Tough or Bad</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Mood Check-in</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-5 gap-4">
            {moodOptions.map(option => (
              <Button
                key={option.value}
                variant={selectedMood === option.value ? "default" : "outline"}
                className="h-20 flex-col gap-2"
                onClick={() => submitMood(option.value)}
                disabled={submitting}
              >
                <span className="text-2xl">{option.emoji}</span>
                <span className="text-sm">{option.label}</span>
              </Button>
            ))}
          </div>
          {selectedMood && (
            <div className="mt-4 text-center text-sm text-muted-foreground">
              Thank you for sharing. Your caregivers have been notified.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}