import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function POST(request: NextRequest) {
  try {
    console.log('=== CIRCLES/JOIN API CALLED ===')
    
    const { inviteCode } = await request.json()
    console.log('Invite code received:', inviteCode)

    if (!inviteCode) {
      console.log('Error: Invite code is required')
      return NextResponse.json({ error: 'Invite code is required' }, { status: 400 })
    }

    // Validate invite code format - exactly 8 characters: 4 letters + 4 numbers
    if (!inviteCode.match(/^[A-Z]{4}\d{4}$/)) {
      console.log('Error: Invalid invite code format:', inviteCode)
      return NextResponse.json({ error: 'Invalid invite code format' }, { status: 400 })
    }

    // Use admin client to bypass RLS for public invite code checking
    const supabase = createAdminClient()
    console.log('Admin client created')

    // Check if circle exists - this should work without authentication
    console.log('Looking up circle with invite code:', inviteCode)
    const { data: circle, error: circleError } = await supabase
      .from('circles')
      .select('*')
      .eq('invite_code', inviteCode)
      .eq('is_active', true)
      .single()

    console.log('Circle lookup result:', { circle, error: circleError })

    if (circleError || !circle) {
      console.error('Circle lookup error:', circleError)
      return NextResponse.json({ error: 'Invalid invite code' }, { status: 404 })
    }

    console.log('=== CIRCLES/JOIN SUCCESS ===')
    console.log('Found circle:', {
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
    console.error('Error checking invite code:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
