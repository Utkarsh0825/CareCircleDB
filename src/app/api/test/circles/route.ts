import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function GET(request: NextRequest) {
  try {
    console.log('=== TEST CIRCLES API CALLED ===')
    
    const supabase = createAdminClient()
    
    // Get all circles
    const { data: circles, error } = await supabase
      .from('circles')
      .select('*')
      .order('created_at', { ascending: false })

    console.log('Circles found:', { circles, error })

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ 
      success: true, 
      circles: circles || [],
      count: circles?.length || 0
    })

  } catch (error) {
    console.error('Error fetching circles:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
