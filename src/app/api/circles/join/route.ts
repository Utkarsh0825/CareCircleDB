import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: NextRequest) {
  try {
    const { inviteCode } = await request.json()

    if (!inviteCode) {
      return NextResponse.json({ error: 'Invite code is required' }, { status: 400 })
    }

    // Validate invite code format - exactly 8 characters: 4 letters + 4 numbers
    if (!inviteCode.match(/^[A-Z]{4}\d{4}$/)) {
      return NextResponse.json({ error: 'Invalid invite code format' }, { status: 400 })
    }

    const supabase = createClient()

    // Check if circle exists
    const { data: circle, error: circleError } = await supabase
      .from('circles')
      .select('*')
      .eq('invite_code', inviteCode)
      .eq('is_active', true)
      .single()

    if (circleError || !circle) {
      return NextResponse.json({ error: 'Invalid invite code' }, { status: 404 })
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
    console.error('Error checking invite code:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
