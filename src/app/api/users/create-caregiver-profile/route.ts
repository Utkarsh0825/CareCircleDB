import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function POST(request: NextRequest) {
  try {
    console.log('=== CREATE CAREGIVER PROFILE API CALLED ===')
    
    const supabase = createClient()
    const adminSupabase = createAdminClient()

    const { data: { user }, error: authError } = await supabase.auth.getUser()
    console.log('Auth user:', { user: user?.id, error: authError })
    
    if (authError || !user) {
      console.log('Error: User not authenticated')
      return NextResponse.json({ error: 'User not authenticated' }, { status: 401 })
    }

    const { userId, email, displayName, role, circleId } = await request.json()
    console.log('Request data:', { userId, email, displayName, role, circleId })

    if (!userId || !email || !displayName || !role || !circleId) {
      console.log('Error: Missing required fields')
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Verify the user ID matches
    if (user.id !== userId) {
      return NextResponse.json({ error: 'User ID mismatch' }, { status: 400 })
    }

    // Check if circle exists using admin client
    const { data: circle, error: circleError } = await adminSupabase
      .from('circles')
      .select('id, name, member_count')
      .eq('id', circleId)
      .eq('is_active', true)
      .single()

    if (circleError || !circle) {
      console.error('Circle lookup error:', circleError)
      return NextResponse.json({ error: 'Invalid circle' }, { status: 404 })
    }

    // Check if user already has a profile
    const { data: existingProfile, error: profileCheckError } = await adminSupabase
      .from('users')
      .select('id')
      .eq('id', userId)
      .single()

    if (profileCheckError && profileCheckError.code !== 'PGRST116') {
      console.error('Profile check error:', profileCheckError)
      return NextResponse.json({ error: 'Failed to check existing profile' }, { status: 500 })
    }

    if (existingProfile) {
      return NextResponse.json({ error: 'User profile already exists' }, { status: 409 })
    }

    // Create user profile using admin client
    console.log('Creating user profile with data:', {
      id: userId,
      email: email,
      display_name: displayName,
      role: role,
      circle_id: circleId,
      email_opt_in: true,
      is_active: true,
    })
    
    const { error: insertError } = await adminSupabase
      .from('users')
      .insert({
        id: userId,
        email: email,
        display_name: displayName,
        role: role,
        circle_id: circleId,
        email_opt_in: true,
        is_active: true,
      })

    console.log('Profile creation result:', { error: insertError })

    if (insertError) {
      console.error('Profile creation error:', insertError)
      return NextResponse.json({ error: 'Failed to create user profile', details: insertError.message }, { status: 500 })
    }

    // Update circle member count using admin client
    const { error: updateError } = await adminSupabase
      .from('circles')
      .update({ 
        member_count: (circle.member_count || 0) + 1,
        updated_at: new Date().toISOString()
      })
      .eq('id', circleId)

    if (updateError) {
      console.error('Circle update error:', updateError)
      // Don't fail the request, just log the error
    }

    console.log('=== CAREGIVER PROFILE CREATED SUCCESSFULLY ===')
    console.log('Profile data:', {
      id: userId,
      email: email,
      display_name: displayName,
      role: role,
      circle_id: circleId
    })
    
    return NextResponse.json({ 
      success: true, 
      message: 'Caregiver profile created successfully',
      user: {
        id: userId,
        email: email,
        display_name: displayName,
        role: role,
        circle_id: circleId
      }
    })

  } catch (error) {
    console.error('Error creating caregiver profile:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}