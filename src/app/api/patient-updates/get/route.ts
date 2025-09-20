import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const adminSupabase = createAdminClient()

    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: 'User not authenticated' }, { status: 401 })
    }

    const { content, type, mood } = await request.json()

    if (!content || !type) {
      return NextResponse.json({ error: 'Content and type are required' }, { status: 400 })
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

    // Create patient update using admin client
    const { data: update, error: insertError } = await adminSupabase
      .from('patient_updates')
      .insert({
        circle_id: userProfile.circle_id,
        author_id: user.id,
        content: content.trim(),
        type: type,
        mood: mood || null,
        created_at: new Date().toISOString()
      })
      .select()
      .single()

    if (insertError) {
      console.error('Patient update creation error:', insertError)
      return NextResponse.json({ error: 'Failed to create patient update', details: insertError.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, update })

  } catch (error) {
    console.error('Error creating patient update:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  try {
    console.log('=== PATIENT UPDATES/GET API CALLED ===')
    
    const supabase = await createClient()
    const adminSupabase = createAdminClient()

    const { data: { user }, error: authError } = await supabase.auth.getUser()
    console.log('Auth user:', { user: user?.id, error: authError })
    
    if (authError || !user) {
      console.log('Error: User not authenticated')
      return NextResponse.json({ error: 'User not authenticated' }, { status: 401 })
    }

    // Get user's circle_id using admin client
    const { data: userProfile, error: profileError } = await adminSupabase
      .from('users')
      .select('circle_id, role')
      .eq('id', user.id)
      .single()

    console.log('Profile fetch result:', { userProfile, error: profileError })

    if (profileError) {
      console.error('Profile fetch error:', profileError)
      return NextResponse.json({ error: 'Failed to fetch user profile' }, { status: 500 })
    }

    if (!userProfile?.circle_id) {
      return NextResponse.json({ error: 'User not in a circle' }, { status: 404 })
    }

    // Get patient updates using admin client
    console.log('Fetching patient updates for circle:', userProfile.circle_id)
    const { data: updates, error: updatesError } = await adminSupabase
      .from('patient_updates')
      .select(`
        id,
        message,
        mood_status,
        created_at,
        patient:users!patient_updates_patient_id_fkey(
          display_name,
          avatar_url
        )
      `)
      .eq('circle_id', userProfile.circle_id)
      .order('created_at', { ascending: false })
      .limit(1)

    console.log('Updates fetch result:', { updates, error: updatesError })

    if (updatesError) {
      console.error('Updates fetch error:', updatesError)
      return NextResponse.json({ error: 'Failed to fetch patient updates', details: updatesError.message }, { status: 500 })
    }

    console.log('=== PATIENT UPDATES FETCHED SUCCESSFULLY ===')
    return NextResponse.json({ success: true, updates: updates || [] })

  } catch (error) {
    console.error('Error fetching patient updates:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}