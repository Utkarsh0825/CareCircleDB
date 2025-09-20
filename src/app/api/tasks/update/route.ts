import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function PUT(request: NextRequest) {
  try {
    const supabase = await createClient()
    const adminSupabase = createAdminClient()

    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: 'User not authenticated' }, { status: 401 })
    }

    const { task_id, title, category, description, task_date, start_time, end_time, location, max_slots } = await request.json()
    
    if (!task_id) {
      return NextResponse.json({ error: 'Task ID is required' }, { status: 400 })
    }

    // Get user profile
    const { data: userProfile, error: profileError } = await adminSupabase
      .from('users')
      .select('circle_id, role, display_name')
      .eq('id', user.id)
      .single()

    if (profileError || !userProfile?.circle_id) {
      return NextResponse.json({ error: 'User not in a circle' }, { status: 404 })
    }

    // Only patients can update tasks
    if (userProfile.role !== 'patient') {
      return NextResponse.json({ error: 'Only patients can update tasks' }, { status: 403 })
    }

    // Get current task details and claims
    const { data: currentTask, error: taskError } = await adminSupabase
      .from('tasks')
      .select(`
        *,
        task_claims(
          id,
          claimed_by,
          claimed_at,
          users!task_claims_claimed_by_fkey(display_name, email)
        )
      `)
      .eq('id', task_id)
      .eq('circle_id', userProfile.circle_id)
      .single()

    if (taskError || !currentTask) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 })
    }

    // Check if max_slots is being reduced below current claims
    const newMaxSlots = max_slots || currentTask.max_slots
    if (newMaxSlots < currentTask.claimed_slots) {
      return NextResponse.json({ 
        error: `Cannot reduce slots below ${currentTask.claimed_slots} (currently claimed)` 
      }, { status: 400 })
    }

    // Update task
    const updateData = {
      title: title?.trim() || currentTask.title,
      category: category || currentTask.category,
      description: description?.trim() || currentTask.description,
      task_date: task_date || currentTask.task_date,
      start_time: start_time?.trim() || currentTask.start_time,
      end_time: end_time?.trim() || currentTask.end_time,
      location: location?.trim() || currentTask.location,
      max_slots: newMaxSlots,
      updated_at: new Date().toISOString()
    }

    const { data: updatedTask, error: updateError } = await adminSupabase
      .from('tasks')
      .update(updateData)
      .eq('id', task_id)
      .select()
      .single()

    if (updateError) {
      return NextResponse.json({ error: 'Failed to update task' }, { status: 500 })
    }

    // Send email notifications to all claimed caregivers
    try {
      const claimedCaregivers = currentTask.task_claims || []
      
      if (claimedCaregivers.length > 0) {
        const { data: circleMembers, error: membersError } = await adminSupabase
          .from('users')
          .select('display_name, email, role')
          .eq('circle_id', userProfile.circle_id)
          .eq('is_active', true)

        if (circleMembers && !membersError) {
          const patient = circleMembers.find(member => member.role === 'patient')
          
          // Notify patient about the update
          if (patient) {
            const patientEmailContent = `
              <h2>Task Updated in Your Care Circle</h2>
              <p>Hello ${patient.display_name},</p>
              <p>You have updated the task: <strong>"${updatedTask.title}"</strong></p>
              <p><strong>Date:</strong> ${new Date(updatedTask.task_date).toLocaleDateString()}</p>
              ${updatedTask.start_time ? `<p><strong>Time:</strong> ${updatedTask.start_time}${updatedTask.end_time ? ` - ${updatedTask.end_time}` : ''}</p>` : ''}
              ${updatedTask.location ? `<p><strong>Location:</strong> ${updatedTask.location}</p>` : ''}
              <p><strong>Claimed by:</strong> ${claimedCaregivers.length} caregiver(s)</p>
              <p>You can view all task details in your CareCircle dashboard.</p>
              <p>Best regards,<br>CareCircle Team</p>
            `

            await fetch(`${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/email/send`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                to: patient.email,
                subject: `Task Updated: ${updatedTask.title}`,
                content: patientEmailContent
              })
            })
          }

          // Notify all claimed caregivers
          for (const claim of claimedCaregivers) {
            const caregiver = claim.users
            if (caregiver) {
              const caregiverEmailContent = `
                <h2>Task Updated - You Have Claimed This Task</h2>
                <p>Hello ${caregiver.display_name},</p>
                <p>The task you claimed has been updated by the patient:</p>
                <p><strong>Task:</strong> "${updatedTask.title}"</p>
                <p><strong>Date:</strong> ${new Date(updatedTask.task_date).toLocaleDateString()}</p>
                ${updatedTask.start_time ? `<p><strong>Time:</strong> ${updatedTask.start_time}${updatedTask.end_time ? ` - ${updatedTask.end_time}` : ''}</p>` : ''}
                ${updatedTask.location ? `<p><strong>Location:</strong> ${updatedTask.location}</p>` : ''}
                <p><strong>Your claim is still valid.</strong></p>
                <p>You can view all task details in your CareCircle dashboard.</p>
                <p>Best regards,<br>CareCircle Team</p>
              `

              await fetch(`${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/email/send`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  to: caregiver.email,
                  subject: `Task Updated: ${updatedTask.title}`,
                  content: caregiverEmailContent
                })
              })
            }
          }
        }
      }
    } catch (emailError) {
      console.error('Email notification error:', emailError)
      // Don't fail the update if email fails
    }

    return NextResponse.json({ 
      success: true, 
      message: 'Task updated successfully',
      task: updatedTask
    })

  } catch (error) {
    console.error('Error updating task:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
