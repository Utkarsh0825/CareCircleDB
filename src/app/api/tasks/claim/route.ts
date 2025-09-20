import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function POST(request: NextRequest) {
  try {
    console.log('=== TASK CLAIM API CALLED ===')
    
    const supabase = await createClient()
    const adminSupabase = createAdminClient()

    const { data: { user }, error: authError } = await supabase.auth.getUser()
    console.log('Auth user:', { user: user?.id, error: authError })
    
    if (authError || !user) {
      console.log('Error: User not authenticated')
      return NextResponse.json({ error: 'User not authenticated' }, { status: 401 })
    }

    const { task_id } = await request.json()
    console.log('Task ID received:', task_id)
    
    if (!task_id) {
      return NextResponse.json({ error: 'Task ID is required' }, { status: 400 })
    }

    // Get user profile
    const { data: userProfile, error: profileError } = await adminSupabase
      .from('users')
      .select('circle_id, role, display_name')
      .eq('id', user.id)
      .single()

    console.log('User profile fetch result:', { userProfile, error: profileError })

    if (profileError || !userProfile?.circle_id) {
      console.log('Error: User not in a circle')
      return NextResponse.json({ error: 'User not in a circle' }, { status: 404 })
    }

    // Only caregivers can claim tasks
    if (userProfile.role !== 'caregiver') {
      console.log('Error: Only caregivers can claim tasks, user role:', userProfile.role)
      return NextResponse.json({ error: 'Only caregivers can claim tasks' }, { status: 403 })
    }

    // Get task details
    const { data: task, error: taskError } = await adminSupabase
      .from('tasks')
      .select(`
        *,
        created_by_user:users!tasks_created_by_fkey(display_name, email)
      `)
      .eq('id', task_id)
      .eq('circle_id', userProfile.circle_id)
      .single()

    console.log('Task fetch result:', { task, error: taskError })

    if (taskError || !task) {
      console.log('Error: Task not found')
      return NextResponse.json({ error: 'Task not found' }, { status: 404 })
    }

    // Check if task is already fully claimed
    if (task.claimed_slots >= task.max_slots) {
      console.log('Error: Task is already fully claimed')
      return NextResponse.json({ error: 'Task is already fully claimed' }, { status: 400 })
    }

    // Check if user has already claimed this task
    const { data: existingClaim, error: claimCheckError } = await adminSupabase
      .from('task_claims')
      .select('id')
      .eq('task_id', task_id)
      .eq('claimed_by', user.id)
      .single()

    console.log('Existing claim check result:', { existingClaim, error: claimCheckError })

    if (existingClaim) {
      console.log('Error: User has already claimed this task')
      return NextResponse.json({ error: 'You have already claimed this task' }, { status: 400 })
    }

    // Create task claim
    console.log('Creating task claim with data:', { task_id, claimed_by: user.id })
    const { data: newClaim, error: claimError } = await adminSupabase
      .from('task_claims')
      .insert({
        task_id,
        claimed_by: user.id,
        claimed_at: new Date().toISOString()
      })
      .select()
      .single()

    console.log('Task claim creation result:', { newClaim, error: claimError })

    if (claimError) {
      console.error('Task claim error details:', claimError)
      return NextResponse.json({ error: 'Failed to claim task', details: claimError.message }, { status: 500 })
    }

    // Update task claimed_slots
    console.log('Updating task claimed_slots from', task.claimed_slots, 'to', task.claimed_slots + 1)
    const { error: updateError } = await adminSupabase
      .from('tasks')
      .update({ 
        claimed_slots: task.claimed_slots + 1,
        updated_at: new Date().toISOString()
      })
      .eq('id', task_id)

    console.log('Task update result:', { updateError })

    if (updateError) {
      console.error('Task update error:', updateError)
      return NextResponse.json({ error: 'Failed to update task slots' }, { status: 500 })
    }

    // Send email notifications
    try {
      // Get all circle members for notifications
      const { data: circleMembers, error: membersError } = await adminSupabase
        .from('users')
        .select('display_name, email, role')
        .eq('circle_id', userProfile.circle_id)
        .eq('is_active', true)

      if (circleMembers && !membersError) {
        const patient = circleMembers.find(member => member.role === 'patient')
        const otherCaregivers = circleMembers.filter(member => 
          member.role === 'caregiver' && member.email !== user.email
        )

        // Notify patient
        if (patient) {
          const patientEmailContent = `
            <h2>Task Claimed in Your Care Circle</h2>
            <p>Hello ${patient.display_name},</p>
            <p><strong>${userProfile.display_name}</strong> has claimed the task: <strong>"${task.title}"</strong></p>
            <p><strong>Date:</strong> ${new Date(task.task_date).toLocaleDateString()}</p>
            ${task.start_time ? `<p><strong>Time:</strong> ${task.start_time}${task.end_time ? ` - ${task.end_time}` : ''}</p>` : ''}
            ${task.location ? `<p><strong>Location:</strong> ${task.location}</p>` : ''}
            <p>You can view all task details in your CareCircle dashboard.</p>
            <p>Best regards,<br>CareCircle Team</p>
          `

          await fetch(`${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/email/send`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              to: patient.email,
              subject: `Task Claimed: ${task.title}`,
              content: patientEmailContent
            })
          })
        }

        // Notify other caregivers
        for (const caregiver of otherCaregivers) {
          const caregiverEmailContent = `
            <h2>Task Claimed in Care Circle</h2>
            <p>Hello ${caregiver.display_name},</p>
            <p><strong>${userProfile.display_name}</strong> has claimed the task: <strong>"${task.title}"</strong></p>
            <p><strong>Date:</strong> ${new Date(task.task_date).toLocaleDateString()}</p>
            ${task.start_time ? `<p><strong>Time:</strong> ${task.start_time}${task.end_time ? ` - ${task.end_time}` : ''}</p>` : ''}
            ${task.location ? `<p><strong>Location:</strong> ${task.location}</p>` : ''}
            <p>You can view all task details in your CareCircle dashboard.</p>
            <p>Best regards,<br>CareCircle Team</p>
          `

          await fetch(`${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/email/send`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              to: caregiver.email,
              subject: `Task Claimed: ${task.title}`,
              content: caregiverEmailContent
            })
          })
        }
      }
    } catch (emailError) {
      console.error('Email notification error:', emailError)
      // Don't fail the claim if email fails
    }

    return NextResponse.json({ 
      success: true, 
      message: 'Task claimed successfully',
      claim: newClaim
    })

  } catch (error) {
    console.error('Error claiming task:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}