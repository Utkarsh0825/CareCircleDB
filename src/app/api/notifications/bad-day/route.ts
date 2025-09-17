import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"

export async function POST(request: Request) {
  try {
    const supabase = createClient()
    const { data: { user }, error: userErr } = await supabase.auth.getUser()
    if (userErr || !user || !user.id) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json().catch(() => ({})) as { mood?: string }
    if (!body.mood) {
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

    // Create email notifications for each caregiver using admin client
    const notifications = caregivers.map(caregiver => ({
      user_id: caregiver.id,
      notification_type: 'bad_day_alert' as const,
      subject: `${profile.display_name} is having a ${body.mood} day`,
      content: `${profile.display_name} reported feeling ${body.mood} today. Please check in and offer support.`,
      status: 'pending' as const
    }))

    const { error } = await adminSupabase
      .from('email_notifications')
      .insert(notifications)

    if (error) {
      return NextResponse.json({ message: error.message }, { status: 400 })
    }

    return NextResponse.json({ ok: true, notified: caregivers.length })
  } catch (e: unknown) {
    const error = e as Error
    return NextResponse.json({ message: error?.message || 'Unexpected error' }, { status: 500 })
  }
}