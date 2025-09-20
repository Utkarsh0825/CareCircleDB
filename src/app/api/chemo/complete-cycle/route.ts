import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function POST(request: NextRequest) {
  try {
    console.log('=== CHEMO/COMPLETE-CYCLE API CALLED ===')
    
    const supabase = await createClient()
    const adminSupabase = createAdminClient()

    const { data: { user }, error: authError } = await supabase.auth.getUser()
    console.log('Auth user:', { user: user?.id, error: authError })
    
    if (authError || !user) {
      console.log('Error: User not authenticated')
      return NextResponse.json({ error: 'User not authenticated' }, { status: 401 })
    }

    const { chemoTreatmentId, cycleNumber, notes, sideEffects, energyLevel, overallFeeling } = await request.json()
    console.log('Completing cycle:', { chemoTreatmentId, cycleNumber, notes, sideEffects, energyLevel, overallFeeling })

    if (!chemoTreatmentId || !cycleNumber) {
      return NextResponse.json({ error: 'Chemo treatment ID and cycle number are required' }, { status: 400 })
    }

    // Verify the user owns this chemo treatment
    const { data: treatment, error: treatmentError } = await adminSupabase
      .from('chemo_treatments')
      .select('*')
      .eq('id', chemoTreatmentId)
      .eq('patient_id', user.id)
      .single()

    if (treatmentError || !treatment) {
      console.error('Treatment fetch error:', treatmentError)
      return NextResponse.json({ error: 'Chemo treatment not found' }, { status: 404 })
    }

    // Insert cycle completion
    const { data: completion, error: completionError } = await adminSupabase
      .from('chemo_cycle_completions')
      .insert({
        chemo_treatment_id: chemoTreatmentId,
        cycle_number: cycleNumber,
        completed_date: new Date().toISOString().split('T')[0],
        notes: notes || null,
        side_effects: sideEffects || null,
        energy_level: energyLevel || null,
        overall_feeling: overallFeeling || null
      })
      .select()
      .single()

    if (completionError) {
      console.error('Cycle completion error:', completionError)
      return NextResponse.json({ error: 'Failed to complete cycle', details: completionError.message }, { status: 500 })
    }

    // Update current_cycle if this was the current cycle
    if (cycleNumber === treatment.current_cycle) {
      const { error: updateError } = await adminSupabase
        .from('chemo_treatments')
        .update({ 
          current_cycle: Math.min(cycleNumber + 1, treatment.total_cycles),
          status: cycleNumber >= treatment.total_cycles ? 'completed' : 'active'
        })
        .eq('id', chemoTreatmentId)

      if (updateError) {
        console.error('Update current cycle error:', updateError)
        // Don't fail the request, just log the error
      }
    }

    console.log('=== CYCLE COMPLETED SUCCESSFULLY ===')
    return NextResponse.json({ success: true, completion })

  } catch (error) {
    console.error('Error completing cycle:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
