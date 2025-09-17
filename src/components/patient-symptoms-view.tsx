"use client"

import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { 
  TrendingUp, 
  Calendar,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  Info
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { format, formatDistanceToNow, parseISO } from 'date-fns'

// Symptom configuration
const SYMPTOMS = [
  { key: 'nausea' as const, label: 'Nausea', icon: '🤢' },
  { key: 'fatigue' as const, label: 'Fatigue', icon: '😴' },
  { key: 'pain' as const, label: 'Pain', icon: '😣' },
  { key: 'appetite' as const, label: 'Appetite', icon: '🍽️' },
  { key: 'sleep' as const, label: 'Sleep', icon: '😴' },
  { key: 'mood' as const, label: 'Mood', icon: '😊' },
  { key: 'energy' as const, label: 'Energy', icon: '⚡' },
  { key: 'hair_loss' as const, label: 'Hair Loss', icon: '💇' }
]

const RATING_LABELS = [
  'Very Mild/Very Good', 
  'Mild/Good',
  'Moderate/Fair',
  'Severe/Poor',
  'Very Severe/Very Poor'
]

interface SymptomEntry {
  id: string
  entry_date: string
  nausea: number | null
  sleep: number | null
  fatigue: number | null
  mood: number | null
  pain: number | null
  energy: number | null
  appetite: number | null
  hair_loss: number | null
  notes: string | null
}

interface PatientSymptomsViewProps {
  circleId: string
  patientUserId: string
  patientName: string
}

export function PatientSymptomsView({ circleId, patientUserId, patientName }: PatientSymptomsViewProps) {
  const [symptoms, setSymptoms] = useState<SymptomEntry[]>([])
  const [expanded, setExpanded] = useState(false)
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    const fetchSymptoms = async () => {
      setLoading(true)
      try {
        const { data: entries } = await supabase
          .from('symptom_entries')
          .select('*')
          .eq('circle_id', circleId)
          .eq('patient_id', patientUserId)
          .order('entry_date', { ascending: false })
          .limit(10)

        setSymptoms(entries || [])
      } catch (error) {
        console.error('Error fetching symptoms:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchSymptoms()
  }, [circleId, patientUserId, supabase])

  const getSymptomColor = (value: number) => {
    if (value === 1) return 'bg-green-100 text-green-700'
    if (value <= 2) return 'bg-green-100 text-green-700'
    if (value <= 3) return 'bg-yellow-100 text-yellow-700'
    if (value <= 4) return 'bg-orange-100 text-orange-700'
    return 'bg-red-100 text-red-700'
  }

  const getOverallSeverity = (entry: SymptomEntry) => {
    const values = [
      entry.nausea || 1,
      entry.fatigue || 1,
      entry.pain || 1,
      entry.appetite || 1,
      entry.sleep || 1,
      entry.mood || 1,
      entry.energy || 1,
      entry.hair_loss || 1
    ]
    const average = values.reduce((sum, val) => sum + val, 0) / values.length
    const max = Math.max(...values)
    
    if (max >= 5) return { level: 'high', label: 'High', color: 'bg-red-100 text-red-700' }
    if (max >= 4 || average >= 3.5) return { level: 'moderate', label: 'Moderate', color: 'bg-yellow-100 text-yellow-700' }
    if (average >= 2) return { level: 'mild', label: 'Mild', color: 'bg-green-100 text-green-700' }
    return { level: 'minimal', label: 'Minimal', color: 'bg-green-100 text-green-700' }
  }

  const getWorseningSymptoms = (entries: SymptomEntry[]) => {
    if (entries.length < 2) return []
    
    const latest = entries[0]
    const previous = entries[1]
    const worsening: Array<{
      increase: number
      current: number
      key: string
      label: string
      icon: string
    }> = []

    SYMPTOMS.forEach(symptom => {
      const latestValue = latest[symptom.key] || 1
      const previousValue = previous[symptom.key] || 1
      if (latestValue > previousValue && latestValue >= 3) {
        worsening.push({
          ...symptom,
          increase: latestValue - previousValue,
          current: latestValue
        })
      }
    })

    return worsening
  }

  if (loading) {
    return (
      <Card className="border-border/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            {patientName}&apos;s Symptoms
          </CardTitle>
          <CardDescription>
            Loading symptom data...
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading...</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (symptoms.length === 0) {
    return (
      <Card className="border-border/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            {patientName}&apos;s Symptoms
          </CardTitle>
          <CardDescription>
            Track {patientName}&apos;s daily symptoms and well-being
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <TrendingUp className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">No symptom entries yet</h3>
            <p className="text-muted-foreground">
              {patientName} hasn&apos;t logged any symptoms yet. Encourage them to start tracking!
            </p>
          </div>
        </CardContent>
      </Card>
    )
  }

  const displayedSymptoms = expanded ? symptoms : symptoms.slice(0, 3)
  const worseningSymptoms = getWorseningSymptoms(symptoms)

  return (
    <Card className="border-border/50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5" />
          {patientName}&apos;s Symptoms
        </CardTitle>
        <CardDescription>
          Track {patientName}&apos;s daily symptoms and well-being
        </CardDescription>
      </CardHeader>
      <CardContent>
        {/* Worsening Symptoms Alert */}
        {worseningSymptoms.length > 0 && (
          <div className="mb-4 p-3 bg-orange-50 border border-orange-200 rounded-lg">
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 text-orange-600 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-medium text-orange-900 text-sm">Symptoms to Watch</p>
                <p className="text-orange-700 text-sm">
                  {worseningSymptoms.map(s => `${s.label} (+${s.increase})`).join(', ')} have worsened recently.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Recent Entries */}
        <div className="space-y-3">
          {displayedSymptoms.map((entry, index) => (
            <div key={entry.id} className="border rounded-lg p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium">
                    {format(parseISO(entry.entry_date), 'EEEE, MMM d')}
                  </span>
                  {index === 0 && (
                    <Badge variant="outline" className="text-xs">Latest</Badge>
                  )}
                </div>
                <Badge className={getOverallSeverity(entry).color}>
                  {getOverallSeverity(entry).label}
                </Badge>
              </div>

              {/* Symptoms Grid */}
              <div className="grid grid-cols-4 gap-2 mb-3">
                {SYMPTOMS.map(symptom => {
                  const value = entry[symptom.key] || 1
                  return (
                    <div key={symptom.key} className="text-center">
                      <div className="text-lg mb-1">{symptom.icon}</div>
                      <div className="text-xs font-medium mb-1">{symptom.label}</div>
                      <Badge 
                        variant="outline" 
                        className={`${getSymptomColor(value)} text-xs px-1 py-0`}
                      >
                        {value}
                      </Badge>
                    </div>
                  )
                })}
              </div>

              {/* Notes */}
              {entry.notes && (
                <div className="bg-muted/30 rounded p-2">
                  <div className="text-xs text-muted-foreground mb-1">Notes:</div>
                  <div className="text-sm">{entry.notes}</div>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Show More/Less Button */}
        {symptoms.length > 3 && (
          <div className="mt-4 text-center">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setExpanded(!expanded)}
              className="flex items-center gap-2"
            >
              {expanded ? (
                <>
                  <ChevronUp className="h-4 w-4" />
                  Show Less
                </>
              ) : (
                <>
                  <ChevronDown className="h-4 w-4" />
                  Show More ({symptoms.length - 3} more)
                </>
              )}
            </Button>
          </div>
        )}

        {/* Info Box */}
        <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
          <div className="flex items-start gap-2">
            <Info className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
            <div className="text-sm">
              <p className="font-medium text-blue-900">How to Help</p>
              <p className="text-blue-700">
                Check in with {patientName} regularly, especially when symptoms are moderate to high. 
                Offer practical support like meal preparation, transportation, or emotional support.
              </p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
