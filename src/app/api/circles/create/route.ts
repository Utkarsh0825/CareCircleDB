import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { generateInviteCode } from '@/lib/utils'

export async function POST(request: NextRequest) {
  try {
    const { circleName } = await request.json()

    if (!circleName?.trim()) {
      return NextResponse.json({ error: 'Circle name is required' }, { status: 400 })
    }

    const supabase = createClient()

    // Get the current user
    const { data: { user }, error: userError } = await supabase.auth.getUser()
    if (userError || !user) {
      return NextResponse.json({ error: 'User not authenticated' }, { status: 401 })
    }

    // Check if user already has a circle
    const { data: existingUser } = await supabase
      .from('users')
      .select('circle_id, role')
      .eq('id', user.id)
      .single()

    if (existingUser?.circle_id) {
      return NextResponse.json({ error: 'User already has a circle' }, { status: 400 })
    }

    const inviteCode = generateInviteCode()
    
    // Create circle
    const { data: circle, error: circleError } = await supabase
      .from('circles')
      .insert({
        name: circleName.trim(),
        invite_code: inviteCode,
        created_by: user.id
      })
      .select()
      .single()

    if (circleError) {
      console.error('Circle creation error:', circleError)
      return NextResponse.json({ error: 'Failed to create circle' }, { status: 500 })
    }

    // Update user to be patient and assign to circle
    const { error: userUpdateError } = await supabase
      .from('users')
      .update({
        role: 'patient',
        circle_id: circle.id
      })
      .eq('id', user.id)

    if (userUpdateError) {
      console.error('User update error:', userUpdateError)
      // Try to clean up the circle if user update fails
      await supabase.from('circles').delete().eq('id', circle.id)
      return NextResponse.json({ error: 'Failed to update user role' }, { status: 500 })
    }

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
