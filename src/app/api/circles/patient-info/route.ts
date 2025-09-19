import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function GET(request: NextRequest) {
  try {
    console.log('=== CIRCLES/PATIENT-INFO API CALLED ===')
    
    const supabase = await createClient()
    const adminSupabase = createAdminClient()

    const { data: { user }, error: authError } = await supabase.auth.getUser()
    console.log('Auth user:', { user: user?.id, error: authError })
    
    if (authError || !user) {
      console.log('Error: User not authenticated')
      return NextResponse.json({ error: 'User not authenticated' }, { status: 401 })
    }

    // Get user's circle_id
    const { data: userProfile, error: profileError } = await adminSupabase
      .from('users')
      .select('circle_id')
      .eq('id', user.id)
      .single()

    if (profileError || !userProfile?.circle_id) {
      console.error('Profile fetch error or no circle_id:', profileError)
      return NextResponse.json({ error: 'User not in a circle' }, { status: 404 })
    }

    // Get the patient (creator) of the circle
    const { data: patient, error: patientError } = await adminSupabase
      .from('users')
      .select('display_name, role')
      .eq('circle_id', userProfile.circle_id)
      .eq('role', 'patient')
      .single()

    if (patientError || !patient) {
      console.error('Patient fetch error:', patientError)
      return NextResponse.json({ error: 'Patient not found in circle' }, { status: 404 })
    }

    console.log('Patient info:', patient)
    console.log('=== PATIENT INFO FETCHED SUCCESSFULLY ===')
    return NextResponse.json({ success: true, patient })
  } catch (error) {
    console.error('Error fetching patient info:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
