import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { generateInviteCode } from '@/lib/utils'

export async function POST(request: NextRequest) {
  try {
    console.log('=== CIRCLES/CREATE API CALLED ===')
    
    const { circleName, userData } = await request.json()
    console.log('Request data:', { circleName, userData })

    if (!circleName?.trim()) {
      console.log('Error: Circle name is required')
      return NextResponse.json({ error: 'Circle name is required' }, { status: 400 })
    }

    if (!userData) {
      console.log('Error: User data is required')
      return NextResponse.json({ error: 'User data is required' }, { status: 400 })
    }

                const supabase = await createClient()
                const adminSupabase = createAdminClient()
    console.log('Supabase clients created')

    // Get the current user
    const { data: { user }, error: userError } = await supabase.auth.getUser()
    console.log('Auth user:', { user: user?.id, error: userError })
    
    if (userError || !user) {
      console.log('Error: User not authenticated')
      return NextResponse.json({ error: 'User not authenticated' }, { status: 401 })
    }

    // Verify the user ID matches
    if (user.id !== userData.userId) {
      console.log('Error: User ID mismatch', { authId: user.id, requestId: userData.userId })
      return NextResponse.json({ error: 'User ID mismatch' }, { status: 400 })
    }

    const inviteCode = generateInviteCode()
    console.log('Generated invite code:', inviteCode)
    
    // Create circle using admin client to bypass RLS
    console.log('Creating circle with data:', { 
      name: circleName.trim(), 
      invite_code: inviteCode, 
      created_by: user.id 
    })
    
    const { data: circle, error: circleError } = await adminSupabase
      .from('circles')
      .insert({
        name: circleName.trim(),
        invite_code: inviteCode,
        created_by: user.id
      })
      .select()
      .single()

    console.log('Circle creation result:', { circle, error: circleError })

    if (circleError) {
      console.error('Circle creation error:', circleError)
      console.error('Circle creation data:', { name: circleName.trim(), invite_code: inviteCode, created_by: user.id })
      return NextResponse.json({ error: 'Failed to create circle', details: circleError.message }, { status: 500 })
    }

    // Create user profile with circle_id using admin client
    console.log('Creating user profile with data:', {
      id: userData.userId,
      email: userData.email,
      display_name: userData.displayName,
      role: userData.role,
      circle_id: circle.id,
      email_opt_in: true,
      is_active: true,
    })
    
    const { error: profileError } = await adminSupabase
      .from('users')
      .insert({
        id: userData.userId,
        email: userData.email,
        display_name: userData.displayName,
        role: userData.role,
        circle_id: circle.id,
        email_opt_in: true,
        is_active: true,
      })

    console.log('Profile creation result:', { error: profileError })

    if (profileError) {
      console.error('Profile creation error:', profileError)
      console.error('Profile creation data:', { 
        userId: userData.userId, 
        email: userData.email, 
        displayName: userData.displayName, 
        role: userData.role, 
        circleId: circle.id 
      })
      // Try to clean up the circle if profile creation fails
      await adminSupabase.from('circles').delete().eq('id', circle.id)
      return NextResponse.json({ error: 'Failed to create user profile', details: profileError.message }, { status: 500 })
    }

    console.log('=== CIRCLES/CREATE SUCCESS ===')
    console.log('Created circle:', {
      id: circle.id,
      name: circle.name,
      invite_code: circle.invite_code
    })
    
    return NextResponse.json({ 
      success: true, 
      circle: {
        id: circle.id,
        name: circle.name,
        invite_code: circle.invite_code
      }
    })

  } catch (error) {
    console.error('Error creating circle:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
