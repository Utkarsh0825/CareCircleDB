"use client"

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { MessageCircle, Smile, Meh, Frown, AlertTriangle, Calendar, Clock, CheckCircle, Heart } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { formatDate, getInitials } from '@/lib/utils'
import { format, addDays, addWeeks, addMonths, addYears, subDays, subWeeks, subMonths, subYears, isSameDay, parseISO, startOfWeek, endOfWeek, startOfMonth, endOfMonth, startOfYear, endOfYear, eachDayOfInterval, eachWeekOfInterval, eachMonthOfInterval, isToday, isSameMonth, isSameYear } from 'date-fns'

interface ChatMessage {
  id: string
  message: string
  created_at: string
  sender: {
    display_name: string
    role: string
  }
}

interface ChemoTreatment {
  id: string
  start_date: string
  cycle_length_days: number
  total_cycles: number
  current_cycle: number
  treatment_dates: string[]
  status: string
}

interface PatientUpdate {
  id: string
  circle_id: string
  patient_id: string
  message: string
  mood_status: string
  created_at: string
  patient?: {
    display_name: string
  }
}

export default function UpdatesPage() {
  const [user, setUser] = useState<{ id: string; display_name: string; role: string; circle_id: string } | null>(null)
  const [activeTab, setActiveTab] = useState<'chat' | 'chemo'>('chat')
  
  // Chat state
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([])
  const [chatContent, setChatContent] = useState('')
  const [isSubmittingChat, setIsSubmittingChat] = useState(false)
  
  // Patient update state
  const [updates, setUpdates] = useState<PatientUpdate[]>([])
  const [content, setContent] = useState('')
  const [mood, setMood] = useState<'GOOD' | 'OKAY' | 'BAD'>('OKAY')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showAlert, setShowAlert] = useState(false)
  
  // Chemo state
  const [chemoTreatment, setChemoTreatment] = useState<ChemoTreatment | null>(null)
  const [startDate, setStartDate] = useState('')
  const [cycleLength, setCycleLength] = useState(21)
  const [totalCycles, setTotalCycles] = useState(6)
  const [isSubmittingChemo, setIsSubmittingChemo] = useState(false)
  const [selectedDate, setSelectedDate] = useState(new Date())
  const [viewMode, setViewMode] = useState<'week' | 'month' | 'year'>('month')
  const [currentDate, setCurrentDate] = useState(new Date())
  
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    const fetchData = async () => {
      try {
        const { data: { user: authUser } } = await supabase.auth.getUser()
        if (!authUser) return

        const { data: userProfile } = await supabase
          .from('users')
          .select('*')
          .eq('id', authUser.id)
          .single()

        if (!userProfile?.circle_id) return

        setUser(userProfile)

        // Get chat messages
        const { data: chatData } = await supabase
          .from('chat_messages')
          .select(`
            *,
            sender:users!chat_messages_sender_id_fkey(display_name, role)
          `)
          .eq('circle_id', userProfile.circle_id)
          .order('created_at', { ascending: true })

        if (chatData) {
          setChatMessages(chatData.map(msg => ({
            ...msg,
            sender: Array.isArray(msg.sender) ? msg.sender[0] : msg.sender
          })))
        }

        // Get patient updates
        const { data: updatesData } = await supabase
          .from('patient_updates')
          .select(`
            *,
            patient:users!patient_updates_patient_id_fkey(display_name)
          `)
          .eq('circle_id', userProfile.circle_id)
          .order('created_at', { ascending: false })

        if (updatesData) {
          setUpdates(updatesData.map(update => ({
            ...update,
            patient: Array.isArray(update.patient) ? update.patient[0] : update.patient
          })))
        }

        // Get chemo treatment (if exists)
        try {
          const chemoResponse = await fetch('/api/chemo/treatments')
          if (chemoResponse.ok) {
            const chemoData = await chemoResponse.json()
            if (chemoData.success && chemoData.treatments.length > 0) {
              const chemo = chemoData.treatments[0]
              setChemoTreatment(chemo)
              setStartDate(chemo.start_date)
              setCycleLength(chemo.cycle_length_days)
              setTotalCycles(chemo.total_cycles)
            }
          }
        } catch (error) {
          console.error('Error fetching chemo treatments:', error)
        }

      } catch (error) {
        console.error('Error fetching data:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [supabase])

  // Real-time subscriptions for chat and updates
  useEffect(() => {
    if (!user?.circle_id) return

    console.log('🔄 Setting up real-time subscriptions for updates page:', user.circle_id)

    // Subscribe to chat messages changes
    const chatChannel = supabase
      .channel('updates-chat')
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'chat_messages',
        filter: `circle_id=eq.${user.circle_id}`
      }, (payload) => {
        console.log('💬 New chat message detected:', payload.new)
        
        // Get sender info for the new message
        supabase
          .from('users')
          .select('display_name, role')
          .eq('id', payload.new.sender_id)
          .single()
          .then(({ data: senderData }) => {
            if (senderData) {
              const newMessage = {
                ...payload.new,
                sender: senderData
              }
              setChatMessages(prev => [...prev, newMessage])
            }
          })
          .catch(err => console.error('Error fetching sender info:', err))
      })
      .subscribe()

    // Subscribe to patient updates changes
    const updatesChannel = supabase
      .channel('updates-patient-updates')
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'patient_updates',
        filter: `circle_id=eq.${user.circle_id}`
      }, (payload) => {
        console.log('📝 New patient update detected:', payload.new)
        
        // Get patient info for the new update
        supabase
          .from('users')
          .select('display_name')
          .eq('id', payload.new.patient_id)
          .single()
          .then(({ data: patientData }) => {
            if (patientData) {
              const newUpdate = {
                ...payload.new,
                patient: patientData
              }
              setUpdates(prev => [newUpdate, ...prev])
            }
          })
          .catch(err => console.error('Error fetching patient info:', err))
      })
      .subscribe()

    // Subscribe to chemo treatments changes
    const chemoChannel = supabase
      .channel('updates-chemo')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'chemo_treatments',
        filter: `circle_id=eq.${user.circle_id}`
      }, (payload) => {
        console.log('💊 Chemo treatment change detected:', payload.eventType, payload.new)
        
        if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
          setChemoTreatment(payload.new)
          setStartDate(payload.new.start_date)
          setCycleLength(payload.new.cycle_length_days)
          setTotalCycles(payload.new.total_cycles)
        }
      })
      .subscribe()

    // Cleanup function
    return () => {
      console.log('🧹 Cleaning up updates page real-time subscriptions')
      supabase.removeChannel(chatChannel)
      supabase.removeChannel(updatesChannel)
      supabase.removeChannel(chemoChannel)
    }
  }, [user?.circle_id, supabase])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading updates...</p>
        </div>
      </div>
    )
  }

  if (!user) return null

  const isPatient = user.role === 'patient'
  const canPostUpdates = isPatient

  // Chat handlers
  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!chatContent.trim() || !user?.circle_id) return

    setIsSubmittingChat(true)
    try {
      const { error } = await supabase
        .from('chat_messages')
        .insert({
          circle_id: user.circle_id,
          sender_id: user.id,
          message: chatContent.trim(),
          message_type: 'text'
        })

      if (error) throw error

      setChatContent('')
      // Real-time subscription will handle updating the chat messages automatically
    } catch (error) {
      console.error('Failed to send message:', error)
      alert('Failed to send message')
    } finally {
      setIsSubmittingChat(false)
    }
  }

  // Chemo handlers
  const handleChemoSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!startDate || !user?.circle_id) return

    setIsSubmittingChemo(true)
    try {
      const { data: { user: authUser } } = await supabase.auth.getUser()
      if (!authUser) return

      const treatmentData = {
        circle_id: user.circle_id,
        patient_id: authUser.id,
        start_date: startDate,
        cycle_length_days: cycleLength,
        total_cycles: totalCycles,
        current_cycle: 1,
        status: 'active'
      }

      // Save chemo treatment using API route
      const response = await fetch('/api/chemo/save', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          treatmentData,
          isUpdate: !!chemoTreatment,
          treatmentId: chemoTreatment?.id
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        console.error('Failed to save chemo treatment:', errorData)
        return
      }

      // Refresh chemo data
      try {
        const chemoResponse = await fetch('/api/chemo/treatments')
        if (chemoResponse.ok) {
          const chemoData = await chemoResponse.json()
          if (chemoData.success && chemoData.treatments.length > 0) {
            const chemo = chemoData.treatments[0]
            setChemoTreatment(chemo)
          }
        }
      } catch (error) {
        console.error('Error refreshing chemo data:', error)
      }
    } catch (error) {
      console.error('Failed to save chemo treatment:', error)
      alert('Failed to save chemo treatment')
    } finally {
      setIsSubmittingChemo(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!content.trim() || !user?.circle_id) return

    setIsSubmitting(true)

    try {
      const { error } = await supabase
        .from('patient_updates')
        .insert({
          circle_id: user.circle_id,
          patient_id: user.id,
          message: content.trim(),
          mood_status: mood,
          created_at: new Date().toISOString()
        })

      if (error) throw error

      // Check if this is a bad day and should trigger alert
      if (mood === 'BAD') {
        // Send bad day alert to caregivers
        const alertResponse = await fetch('/api/notifications/bad-day', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            circle_id: user.circle_id,
            patient_name: user.display_name,
            message: content.trim()
          })
        })

        if (alertResponse.ok) {
          setShowAlert(true)
          setTimeout(() => setShowAlert(false), 5000)
        }
      }

      // Reset form
      setContent('')
      setMood('OKAY')
      
      // Refresh updates
      const { data: updatesData } = await supabase
        .from('patient_updates')
        .select(`
          *,
          patient:users!patient_updates_patient_id_fkey(display_name)
        `)
        .eq('circle_id', user.circle_id)
        .order('created_at', { ascending: false })

      if (updatesData) {
        setUpdates(updatesData.map(update => ({
          ...update,
          patient: Array.isArray(update.patient) ? update.patient[0] : update.patient
        })))
      }
    } catch (error) {
      console.error('Failed to post update:', error)
      alert('Failed to post update')
    } finally {
      setIsSubmitting(false)
    }
  }

  const getMoodIcon = (mood: string) => {
    switch (mood) {
      case 'GOOD': return <Smile className="h-4 w-4" />
      case 'OKAY': return <Meh className="h-4 w-4" />
      case 'BAD': return <Frown className="h-4 w-4" />
      default: return <Meh className="h-4 w-4" />
    }
  }

  const getMoodVariant = (mood: string) => {
    switch (mood) {
      case 'GOOD': return 'default'
      case 'OKAY': return 'secondary'
      case 'BAD': return 'destructive'
      default: return 'secondary'
    }
  }

  const generateCalendarDays = () => {
    if (viewMode === 'week') {
      const start = startOfWeek(currentDate)
      return eachDayOfInterval({ start, end: endOfWeek(currentDate) })
    } else if (viewMode === 'month') {
      const start = startOfMonth(currentDate)
      const end = endOfMonth(currentDate)
      const startWeek = startOfWeek(start)
      const endWeek = endOfWeek(end)
      return eachDayOfInterval({ start: startWeek, end: endWeek })
    } else if (viewMode === 'year') {
      const start = startOfYear(currentDate)
      const end = endOfYear(currentDate)
      return eachMonthOfInterval({ start, end })
    }
    return []
  }

  const navigateCalendar = (direction: 'prev' | 'next') => {
    if (viewMode === 'week') {
      setCurrentDate(direction === 'prev' ? subWeeks(currentDate, 1) : addWeeks(currentDate, 1))
    } else if (viewMode === 'month') {
      setCurrentDate(direction === 'prev' ? subMonths(currentDate, 1) : addMonths(currentDate, 1))
    } else if (viewMode === 'year') {
      setCurrentDate(direction === 'prev' ? subYears(currentDate, 1) : addYears(currentDate, 1))
    }
  }

  const goToToday = () => {
    const today = new Date()
    setCurrentDate(today)
    setSelectedDate(today)
  }

  return (
    <div className="space-y-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold mb-2">Daily Updates</h1>
          <p className="text-muted-foreground">
            Share how you&apos;re feeling and keep your support circle updated.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link href="/dashboard">← Back to Dashboard</Link>
          </Button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex gap-2 mb-6">
        <Button
          variant={activeTab === 'chat' ? 'default' : 'outline'}
          onClick={() => setActiveTab('chat')}
          className="flex items-center gap-2"
        >
          <MessageCircle className="h-4 w-4" />
          Chat Update
        </Button>
        <Button
          variant={activeTab === 'chemo' ? 'default' : 'outline'}
          onClick={() => setActiveTab('chemo')}
          className="flex items-center gap-2"
        >
          <Calendar className="h-4 w-4" />
          Chemo Update
        </Button>
      </div>

      {showAlert && (
        <Alert id="bad-day-info">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            Bad day alert sent to your support circle. They&apos;ll be notified to check for unclaimed tasks today.
          </AlertDescription>
        </Alert>
      )}

      {/* Chat Update Tab */}
      {activeTab === 'chat' && (
        <div className="space-y-6">
          {/* Post Update Form - Only for Patients */}
          {canPostUpdates && (
            <Card id="update-composer">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageCircle className="h-5 w-5" />
                  Share Your Update
                </CardTitle>
                <CardDescription>
                  Let your support circle know how you&apos;re doing today
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div id="mood-selection" className="space-y-2">
                    <Label>How are you feeling today?</Label>
                    <RadioGroup value={mood} onValueChange={(value: 'GOOD' | 'OKAY' | 'BAD') => setMood(value)}>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="GOOD" id="good" />
                        <Label htmlFor="good" className="flex items-center gap-2 cursor-pointer">
                          <Smile className="h-4 w-4 text-green-600" />
                          Good
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="OKAY" id="okay" />
                        <Label htmlFor="okay" className="flex items-center gap-2 cursor-pointer">
                          <Meh className="h-4 w-4 text-yellow-600" />
                          Okay
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="BAD" id="bad" />
                        <Label htmlFor="bad" className="flex items-center gap-2 cursor-pointer">
                          <Frown className="h-4 w-4 text-red-600" />
                          Bad
                        </Label>
                      </div>
                    </RadioGroup>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="content">What would you like to share?</Label>
                    <Textarea
                      id="content"
                      placeholder="Share how you're feeling, what you need help with, or any updates..."
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                      rows={4}
                      required
                    />
                  </div>

                  <Button type="submit" disabled={isSubmitting || !content.trim()}>
                    {isSubmitting ? 'Posting...' : 'Post Update'}
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}

          {/* Group Chat */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageCircle className="h-5 w-5" />
                Group Chat
              </CardTitle>
              <CardDescription>
                {user ? `${user.role === 'patient' ? '1' : 'Multiple'} members in this circle` : 'Loading...'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {chatMessages.length === 0 ? (
                <div className="text-center py-8">
                  <MessageCircle className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-2">No messages yet</h3>
                  <p className="text-muted-foreground">
                    Start a conversation with your care circle!
                  </p>
                </div>
              ) : (
                <div className="space-y-4 max-h-96 overflow-y-auto">
                  {chatMessages.map(message => (
                    <div key={message.id} className="flex gap-3 p-3 bg-muted/30 rounded-lg">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback className="text-xs">
                          {getInitials(message.sender?.display_name || 'U')}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium text-sm">
                            {message.sender?.display_name || 'Unknown'}
                          </span>
                          <Badge variant="outline" className="text-xs">
                            {message.sender?.role || 'user'}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            {formatDate(message.created_at)}
                          </span>
                        </div>
                        <p className="text-sm text-foreground">
                          {message.message}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Chat Input */}
              <form onSubmit={handleChatSubmit} className="mt-4 flex gap-2">
                <Input
                  placeholder="Type your message..."
                  value={chatContent}
                  onChange={(e) => setChatContent(e.target.value)}
                  className="flex-1"
                />
                <Button type="submit" disabled={isSubmittingChat || !chatContent.trim()}>
                  {isSubmittingChat ? 'Sending...' : 'Send'}
                </Button>
              </form>
              <p className="text-xs text-muted-foreground mt-2">
                Press Enter to send - Updates automatically
              </p>
            </CardContent>
          </Card>

          {/* Updates List */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageCircle className="h-5 w-5" />
                Recent Updates
              </CardTitle>
              <CardDescription>
                Latest posts from your support circle
              </CardDescription>
            </CardHeader>
            <CardContent>
              {updates.length === 0 ? (
                <div className="text-center py-8">
                  <MessageCircle className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-2">No updates yet</h3>
                  <p className="text-muted-foreground">
                    {isPatient ? "Share your first update to get started!" : "Updates from the patient will appear here."}
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {updates.map(update => (
                    <div key={update.id} className="flex gap-3 p-4 bg-muted/30 rounded-lg">
                      <Avatar className="h-10 w-10">
                        <AvatarFallback>
                          {update.patient?.display_name?.split(' ').map((n: string) => n[0]).join('') || 'U'}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium">
                            {update.patient?.display_name || 'Unknown'}
                          </span>
                          <Badge 
                            variant={getMoodVariant(update.mood_status)}
                          >
                            {getMoodIcon(update.mood_status)}
                            <span className="ml-1">{update.mood_status}</span>
                          </Badge>
                          <span className="text-sm text-muted-foreground">
                            {new Date(update.created_at).toLocaleDateString('en-US', { 
                              month: 'short', 
                              day: 'numeric', 
                              hour: 'numeric', 
                              minute: '2-digit' 
                            })}
                          </span>
                        </div>
                        <p className="text-sm text-foreground">
                          {update.message}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Chemo Update Tab */}
      {activeTab === 'chemo' && (
        <div className="space-y-6">
          {/* Treatment Calendar */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Treatment Calendar
              </CardTitle>
              <CardDescription>
                Navigate through weeks, months, and years to plan and track your chemo schedule
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between mb-4">
                <Select value={viewMode} onValueChange={(value: 'week' | 'month' | 'year') => setViewMode(value)}>
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="week">Week</SelectItem>
                    <SelectItem value="month">Month</SelectItem>
                    <SelectItem value="year">Year</SelectItem>
                  </SelectContent>
                </Select>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={goToToday}>Today</Button>
                  <Button size="sm">Schedule Chemo</Button>
                </div>
              </div>
              
              {/* Calendar Display */}
              <div className="border rounded-lg p-4">
                <div className="flex items-center justify-between mb-4">
                  <div className="text-center text-lg font-medium">
                    {viewMode === 'year' 
                      ? currentDate.getFullYear()
                      : currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
                    }
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => navigateCalendar('prev')}>
                      ←
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => navigateCalendar('next')}>
                      →
                    </Button>
                  </div>
                </div>
                
                <div className="space-y-2">
                  {viewMode === 'week' && (
                    <div className="grid grid-cols-7 gap-2">
                      {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                        <div key={day} className="text-center text-sm font-medium text-muted-foreground py-2">
                          {day}
                        </div>
                      ))}
                      {generateCalendarDays().map(date => {
                        const dateStr = date.toISOString().split('T')[0]
                        const isSelected = isSameDay(date, selectedDate)
                        const isCurrentDay = isToday(date)
                        
                        return (
                          <Button
                            key={dateStr}
                            variant={isSelected ? 'default' : 'outline'}
                            size="sm"
                            onClick={() => setSelectedDate(date)}
                            className={`h-12 flex flex-col items-center justify-center ${
                              isCurrentDay ? 'ring-2 ring-primary bg-primary/10' : ''
                            }`}
                          >
                            <div className="text-sm font-semibold">{format(date, 'd')}</div>
                          </Button>
                        )
                      })}
                    </div>
                  )}

                  {viewMode === 'month' && (
                    <div className="space-y-2">
                      <div className="grid grid-cols-7 gap-2">
                        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                          <div key={day} className="text-center text-sm font-medium text-muted-foreground py-2">
                            {day}
                          </div>
                        ))}
                      </div>
                      <div className="grid grid-cols-7 gap-2">
                        {generateCalendarDays().map(date => {
                          const dateStr = date.toISOString().split('T')[0]
                          const isSelected = isSameDay(date, selectedDate)
                          const isCurrentDay = isToday(date)
                          const isCurrentMonth = isSameMonth(date, currentDate)
                          
                          return (
                            <Button
                              key={dateStr}
                              variant={isSelected ? 'default' : 'outline'}
                              size="sm"
                              onClick={() => setSelectedDate(date)}
                              className={`h-12 flex flex-col items-center justify-center ${
                                isCurrentDay ? 'ring-2 ring-primary bg-primary/10' : ''
                              } ${!isCurrentMonth ? 'opacity-50' : ''}`}
                            >
                              <div className="text-sm font-semibold">{format(date, 'd')}</div>
                            </Button>
                          )
                        })}
                      </div>
                    </div>
                  )}

                  {viewMode === 'year' && (
                    <div className="grid grid-cols-4 gap-4">
                      {generateCalendarDays().map(month => {
                        const monthStr = format(month, 'yyyy-MM')
                        const isCurrentMonth = isSameMonth(month, currentDate)
                        
                        return (
                          <Button
                            key={monthStr}
                            variant={isCurrentMonth ? 'default' : 'outline'}
                            size="sm"
                            onClick={() => {
                              setCurrentDate(month)
                              setViewMode('month')
                            }}
                            className="h-16 flex flex-col items-center justify-center"
                          >
                            <div className="text-sm font-semibold">{format(month, 'MMM')}</div>
                          </Button>
                        )
                      })}
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Chemo Progress Tracker */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Chemo Progress Tracker
              </CardTitle>
              <CardDescription>
                Track your chemotherapy treatment progress and cycle phases
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleChemoSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="startDate">Start Date</Label>
                    <Input
                      id="startDate"
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="cycleLength">Cycle Length (days)</Label>
                    <Input
                      id="cycleLength"
                      type="number"
                      value={cycleLength}
                      onChange={(e) => setCycleLength(parseInt(e.target.value))}
                      min="1"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="totalCycles">Total Cycles</Label>
                    <Input
                      id="totalCycles"
                      type="number"
                      value={totalCycles}
                      onChange={(e) => setTotalCycles(parseInt(e.target.value))}
                      min="1"
                      required
                    />
                  </div>
                </div>
                
                <Button type="submit" disabled={isSubmittingChemo}>
                  {isSubmittingChemo ? 'Saving...' : 'Start Tracking'}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Treatment Milestones */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5" />
                Treatment Milestones
              </CardTitle>
              <CardDescription>
                Celebrate important milestones in your treatment journey
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-medium">
                    1
                  </div>
                  <span className="font-medium">First Treatment</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-muted text-muted-foreground flex items-center justify-center text-sm font-medium">
                    2
                  </div>
                  <span className="font-medium text-muted-foreground">Halfway Point</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-muted text-muted-foreground flex items-center justify-center text-sm font-medium">
                    3
                  </div>
                  <span className="font-medium text-muted-foreground">Last Treatment</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-muted text-muted-foreground flex items-center justify-center text-sm font-medium">
                    4
                  </div>
                  <span className="font-medium text-muted-foreground">Treatment Complete</span>
                </div>
              </div>
              
              <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg">
                <p className="text-sm text-green-800">
                  <Heart className="inline h-4 w-4 mr-1" />
                  Every milestone is a step closer to recovery. You&apos;re doing amazing! 💪
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}