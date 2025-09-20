import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function POST(request: NextRequest) {
  try {
    console.log('=== SYMPTOMS/SAVE API CALLED ===')
    
    const supabase = await createClient()
    const adminSupabase = createAdminClient()

    const { data: { user }, error: authError } = await supabase.auth.getUser()
    console.log('Auth user:', { user: user?.id, error: authError })
    
    if (authError || !user) {
      console.log('Error: User not authenticated')
      return NextResponse.json({ error: 'User not authenticated' }, { status: 401 })
    }

    const { symptoms, notes } = await request.json()
    console.log('Saving symptoms:', { symptoms, notes })

    if (!symptoms) {
      return NextResponse.json({ error: 'Symptoms data is required' }, { status: 400 })
    }

    // Get user's circle_id using admin client
    const { data: userProfile, error: profileError } = await adminSupabase
      .from('users')
      .select('circle_id, role')
      .eq('id', user.id)
      .single()

    if (profileError) {
      console.error('Profile fetch error:', profileError)
      return NextResponse.json({ error: 'Failed to fetch user profile' }, { status: 500 })
    }

    if (!userProfile?.circle_id) {
      return NextResponse.json({ error: 'User not in a circle' }, { status: 404 })
    }

    // Prepare entry data
    const today = new Date().toISOString().split('T')[0]
    const entryData = {
      patient_id: user.id,
      circle_id: userProfile.circle_id,
      entry_date: today,
      notes: notes?.trim() || null,
      ...symptoms
    }

    console.log('Saving symptom entry:', entryData)

    // Save symptom entry using admin client
    const { error: saveError } = await adminSupabase
      .from('symptom_entries')
      .upsert(entryData, { 
        onConflict: 'patient_id,entry_date',
        ignoreDuplicates: false 
      })

    if (saveError) {
      console.error('Symptom save error:', saveError)
      return NextResponse.json({ error: 'Failed to save symptoms', details: saveError.message }, { status: 500 })
    }

    console.log('=== SYMPTOMS SAVED SUCCESSFULLY ===')
    return NextResponse.json({ success: true, message: 'Symptoms saved successfully' })

  } catch (error) {
    console.error('Error saving symptoms:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
