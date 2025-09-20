import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"

export async function POST(request: Request) {
  try {
    console.log('=== BAD DAY NOTIFICATION API CALLED ===')
    
    const supabase = await createClient()
    const { data: { user }, error: userErr } = await supabase.auth.getUser()
    console.log('Auth user:', { user: user?.id, error: userErr })
    
    if (userErr || !user || !user.id) {
      console.log('Error: User not authenticated')
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json().catch(() => ({})) as { mood?: string }
    console.log('Request body:', body)
    
    if (!body.mood) {
      console.log('Error: No mood provided')
      return NextResponse.json({ message: "mood is required" }, { status: 400 })
    }

    // Get patient's circle and caregivers
    const adminSupabase = createAdminClient()
    const { data: profile } = await adminSupabase
      .from('users')
      .select('circle_id, display_name')
      .eq('id', user.id)
      .single()

    if (!profile?.circle_id) {
      return NextResponse.json({ message: "No circle found" }, { status: 404 })
    }

    const { data: caregivers } = await adminSupabase
      .from('users')
      .select('id, email, display_name')
      .eq('circle_id', profile.circle_id)
      .eq('role', 'caregiver')
      .eq('email_opt_in', true)

    if (!caregivers || caregivers.length === 0) {
      return NextResponse.json({ message: "No caregivers to notify" }, { status: 404 })
    }

    // Send emails immediately to each caregiver
    const emailResults = []
    for (const caregiver of caregivers) {
      try {
        const emailContent = createBadDayEmailHTML(profile.display_name, body.mood)
        
                    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
                    const emailResponse = await fetch(`${baseUrl}/api/email/send`, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        to: caregiver.email,
                        subject: `${profile.display_name} needs extra support today`,
                        content: emailContent
                      })
                    })

        if (emailResponse.ok) {
          emailResults.push({ caregiver: caregiver.display_name, status: 'sent' })
        } else {
          emailResults.push({ caregiver: caregiver.display_name, status: 'failed' })
        }
      } catch (error) {
        console.error('Error sending email to caregiver:', caregiver.email, error)
        emailResults.push({ caregiver: caregiver.display_name, status: 'failed' })
      }
    }

    // Also create database records for tracking
    const notifications = caregivers.map(caregiver => ({
      user_id: caregiver.id,
      notification_type: 'bad_day_alert' as const,
      subject: `${profile.display_name} is having a ${body.mood} day`,
      content: `${profile.display_name} reported feeling ${body.mood} today. Please check in and offer support.`,
      status: 'sent' as const,
      sent_at: new Date().toISOString()
    }))

    const { error } = await adminSupabase
      .from('email_notifications')
      .insert(notifications)

    if (error) {
      console.error('Error saving notification records:', error)
    }

    const sentCount = emailResults.filter(r => r.status === 'sent').length
    const failedCount = emailResults.filter(r => r.status === 'failed').length

    return NextResponse.json({ 
      ok: true, 
      notified: caregivers.length,
      sent: sentCount,
      failed: failedCount,
      results: emailResults
    })
  } catch (e: unknown) {
    const error = e as Error
    return NextResponse.json({ message: error?.message || 'Unexpected error' }, { status: 500 })
  }
}

function createBadDayEmailHTML(patientName: string, mood: string): string {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>CareCircle - Support Alert</title>
    </head>
    <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
      <!-- Header -->
      <div style="background-color: #f0fdf4; padding: 20px; text-align: center; border-radius: 8px 8px 0 0;">
        <h1 style="color: #15803d; margin: 0; font-size: 24px;">🏥 CareCircle</h1>
        <p style="color: #374151; margin: 8px 0 0 0; font-size: 14px;">Support Network Alert</p>
      </div>
      
      <!-- Content -->
      <div style="background-color: #ffffff; padding: 30px 20px; border: 1px solid #e5e7eb;">
        <h2 style="color: #374151; font-size: 20px; margin-bottom: 16px;">
          ${patientName} needs extra support today
        </h2>
        
        <p style="color: #6b7280; font-size: 16px; line-height: 1.5; margin-bottom: 20px;">
          ${patientName} has shared that they're having a ${mood} day and could use some extra support from their care circle.
        </p>
        
        <div style="background-color: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 16px; margin-bottom: 24px;">
          <p style="color: #374151; font-size: 16px; line-height: 1.5; margin: 0;">
            <strong>Mood Status:</strong> ${mood.charAt(0).toUpperCase() + mood.slice(1)}
          </p>
        </div>
        
        <p style="color: #6b7280; font-size: 16px; line-height: 1.5; margin-bottom: 24px;">
          Consider reaching out with a call, text, or offer to help. Even small gestures can make a big difference during difficult times.
        </p>
        
        <!-- Call to Action -->
        <div style="text-align: center; margin-bottom: 30px;">
          <a href="${process.env.NEXT_PUBLIC_APP_URL || 'https://care-circle-db-v2.vercel.app'}/dashboard" 
             style="background-color: #15803d; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: 600; display: inline-block; margin-right: 10px;">
            View Dashboard
          </a>
          <a href="${process.env.NEXT_PUBLIC_APP_URL || 'https://care-circle-db-v2.vercel.app'}/dashboard/calendar" 
             style="background-color: #dc2626; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: 600; display: inline-block;">
            Check Tasks
          </a>
        </div>
        
        <div style="background-color: #f9fafb; border-radius: 8px; padding: 16px; margin-bottom: 24px;">
          <h3 style="color: #374151; font-size: 16px; margin: 0 0 8px 0;">Ways to help:</h3>
          <ul style="color: #6b7280; font-size: 14px; margin: 0; padding-left: 20px;">
            <li>Send a supportive message or call</li>
            <li>Check the calendar for unclaimed tasks</li>
            <li>Offer to bring a meal or run errands</li>
            <li>Simply let them know you're thinking of them</li>
          </ul>
        </div>
      </div>
      
      <!-- Footer -->
      <div style="background-color: #f9fafb; padding: 20px; text-align: center; border-radius: 0 0 8px 8px; border: 1px solid #e5e7eb;">
        <p style="color: #9ca3af; font-size: 12px; margin: 0 0 8px 0;">
          CareCircle - Supporting cancer patients and their families
        </p>
        <p style="color: #9ca3af; font-size: 12px; margin: 0;">
          Questions? Contact us at support@nblkconsulting.com
        </p>
      </div>
    </body>
    </html>
  `
}