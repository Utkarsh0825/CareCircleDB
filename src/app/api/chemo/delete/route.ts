import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function DELETE(request: NextRequest) {
  try {
    console.log('=== CHEMO/DELETE API CALLED ===')
    
    const supabase = await createClient()
    const adminSupabase = createAdminClient()

    const { data: { user }, error: authError } = await supabase.auth.getUser()
    console.log('Auth user:', { user: user?.id, error: authError })
    
    if (authError || !user) {
      console.log('Error: User not authenticated')
      return NextResponse.json({ error: 'User not authenticated' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const treatmentId = searchParams.get('id')

    if (!treatmentId) {
      return NextResponse.json({ error: 'Treatment ID is required' }, { status: 400 })
    }

    // Verify the user owns this chemo treatment
    const { data: treatment, error: treatmentError } = await adminSupabase
      .from('chemo_treatments')
      .select('*')
      .eq('id', treatmentId)
      .eq('patient_id', user.id)
      .single()

    if (treatmentError || !treatment) {
      console.error('Treatment fetch error:', treatmentError)
      return NextResponse.json({ error: 'Chemo treatment not found' }, { status: 404 })
    }

    // Delete all cycle completions first (cascade should handle this, but being explicit)
    const { error: completionsError } = await adminSupabase
      .from('chemo_cycle_completions')
      .delete()
      .eq('chemo_treatment_id', treatmentId)

    if (completionsError) {
      console.error('Delete cycle completions error:', completionsError)
      // Continue with treatment deletion even if completions deletion fails
    }

    // Delete the chemo treatment
    const { error: deleteError } = await adminSupabase
      .from('chemo_treatments')
      .delete()
      .eq('id', treatmentId)

    if (deleteError) {
      console.error('Delete treatment error:', deleteError)
      return NextResponse.json({ error: 'Failed to delete chemo treatment', details: deleteError.message }, { status: 500 })
    }

    console.log('=== CHEMO TREATMENT DELETED SUCCESSFULLY ===')
    return NextResponse.json({ success: true })

  } catch (error) {
    console.error('Error deleting chemo treatment:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
