import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function GET(request: NextRequest) {
  try {
    console.log('=== USERS/PROFILE API CALLED ===')
    
    const supabase = await createClient()
    const adminSupabase = createAdminClient()

    const { data: { user }, error: authError } = await supabase.auth.getUser()
    console.log('Auth user:', { user: user?.id, error: authError })
    
    if (authError || !user) {
      console.log('Error: User not authenticated')
      return NextResponse.json({ error: 'User not authenticated' }, { status: 401 })
    }

    // Get user profile using admin client
    console.log('Fetching profile for user:', user.id)
    const { data: userProfile, error: profileError } = await adminSupabase
      .from('users')
      .select('*')
      .eq('id', user.id)
      .single()

    console.log('Profile fetch result:', { userProfile, error: profileError })

    if (profileError) {
      console.error('Profile fetch error:', profileError)
      return NextResponse.json({ error: 'Failed to fetch user profile' }, { status: 500 })
    }

    console.log('=== PROFILE FETCHED SUCCESSFULLY ===')
    return NextResponse.json({ success: true, user: userProfile })
  } catch (error) {
    console.error('Error fetching user profile:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}