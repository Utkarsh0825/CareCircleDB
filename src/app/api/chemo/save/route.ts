import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function POST(request: NextRequest) {
  try {
    console.log('=== CHEMO/SAVE API CALLED ===')
    
    const supabase = await createClient()
    const adminSupabase = createAdminClient()

    const { data: { user }, error: authError } = await supabase.auth.getUser()
    console.log('Auth user:', { user: user?.id, error: authError })
    
    if (authError || !user) {
      console.log('Error: User not authenticated')
      return NextResponse.json({ error: 'User not authenticated' }, { status: 401 })
    }

    const { treatmentData, isUpdate, treatmentId } = await request.json()
    console.log('Saving chemo treatment:', { treatmentData, isUpdate, treatmentId })

    if (!treatmentData) {
      return NextResponse.json({ error: 'Treatment data is required' }, { status: 400 })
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

    // Add circle_id to treatment data
    const fullTreatmentData = {
      ...treatmentData,
      circle_id: userProfile.circle_id,
      patient_id: user.id
    }

    console.log('Saving chemo treatment with data:', fullTreatmentData)

    let result
    if (isUpdate && treatmentId) {
      // Update existing treatment
      const { data, error } = await adminSupabase
        .from('chemo_treatments')
        .update(fullTreatmentData)
        .eq('id', treatmentId)
        .select()
        .single()
      
      result = { data, error }
    } else {
      // Create new treatment
      const { data, error } = await adminSupabase
        .from('chemo_treatments')
        .insert(fullTreatmentData)
        .select()
        .single()
      
      result = { data, error }
    }

    if (result.error) {
      console.error('Chemo treatment save error:', result.error)
      return NextResponse.json({ error: 'Failed to save chemo treatment', details: result.error.message }, { status: 500 })
    }

    console.log('=== CHEMO TREATMENT SAVED SUCCESSFULLY ===')
    return NextResponse.json({ success: true, treatment: result.data })

  } catch (error) {
    console.error('Error saving chemo treatment:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
