import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const code = searchParams.get('code')
    
    if (!code) {
      return NextResponse.json({ error: 'Invite code required' }, { status: 400 })
    }

    const adminSupabase = createAdminClient()
    const { data: circle, error } = await adminSupabase
      .from('circles')
      .select('*')
      .eq('invite_code', code)
      .single()

    if (error || !circle) {
      return NextResponse.json({ error: 'Circle not found' }, { status: 404 })
    }

    return NextResponse.json({ success: true, circle })
  } catch (error) {
    console.error('Circle lookup error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
