import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { generateInviteCode } from '@/lib/utils'

export async function POST(request: NextRequest) {
  try {
    const { circleName } = await request.json()

    if (!circleName?.trim()) {
      return NextResponse.json({ error: 'Circle name is required' }, { status: 400 })
    }

    // Use admin client to bypass RLS
    const supabase = createAdminClient()
    const inviteCode = generateInviteCode()
    
    // Create circle
    const { data: circle, error: circleError } = await supabase
      .from('circles')
      .insert({
        name: circleName.trim(),
        invite_code: inviteCode,
        created_by: '00000000-0000-0000-0000-000000000000' // Dummy UUID for testing
      })
      .select()
      .single()

    if (circleError) {
      console.error('Circle creation error:', circleError)
      return NextResponse.json({ error: 'Failed to create circle', details: circleError.message }, { status: 500 })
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
    console.error('Error creating test circle:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
