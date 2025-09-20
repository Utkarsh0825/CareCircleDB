import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function DELETE(request: NextRequest) {
  try {
    const supabase = await createClient()
    const adminSupabase = createAdminClient()

    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: 'User not authenticated' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const task_id = searchParams.get('task_id')
    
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

    // Only patients can delete tasks
    if (userProfile.role !== 'patient') {
      return NextResponse.json({ error: 'Only patients can delete tasks' }, { status: 403 })
    }

    // Get task details and claims before deletion
    const { data: task, error: taskError } = await adminSupabase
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

    if (taskError || !task) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 })
    }

    // Delete task claims first (due to foreign key constraint)
    const { error: claimsDeleteError } = await adminSupabase
      .from('task_claims')
      .delete()
      .eq('task_id', task_id)

    if (claimsDeleteError) {
      return NextResponse.json({ error: 'Failed to delete task claims' }, { status: 500 })
    }

    // Delete the task
    const { error: deleteError } = await adminSupabase
      .from('tasks')
      .delete()
      .eq('id', task_id)

    if (deleteError) {
      return NextResponse.json({ error: 'Failed to delete task' }, { status: 500 })
    }

    // Send email notifications to all claimed caregivers
    try {
      const claimedCaregivers = task.task_claims || []
      
      if (claimedCaregivers.length > 0) {
        const { data: circleMembers, error: membersError } = await adminSupabase
          .from('users')
          .select('display_name, email, role')
          .eq('circle_id', userProfile.circle_id)
          .eq('is_active', true)

        if (circleMembers && !membersError) {
          const patient = circleMembers.find(member => member.role === 'patient')
          
          // Notify patient about the deletion
          if (patient) {
            const patientEmailContent = `
              <h2>Task Deleted from Your Care Circle</h2>
              <p>Hello ${patient.display_name},</p>
              <p>You have deleted the task: <strong>"${task.title}"</strong></p>
              <p><strong>Date:</strong> ${new Date(task.task_date).toLocaleDateString()}</p>
              ${task.start_time ? `<p><strong>Time:</strong> ${task.start_time}${task.end_time ? ` - ${task.end_time}` : ''}</p>` : ''}
              ${task.location ? `<p><strong>Location:</strong> ${task.location}</p>` : ''}
              <p><strong>This task was claimed by ${claimedCaregivers.length} caregiver(s) who have been notified.</strong></p>
              <p>You can view all remaining tasks in your CareCircle dashboard.</p>
              <p>Best regards,<br>CareCircle Team</p>
            `

            await fetch(`${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/email/send`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                to: patient.email,
                subject: `Task Deleted: ${task.title}`,
                content: patientEmailContent
              })
            })
          }

          // Notify all claimed caregivers
          for (const claim of claimedCaregivers) {
            const caregiver = claim.users
            if (caregiver) {
              const caregiverEmailContent = `
                <h2>Task Deleted - Your Claim Has Been Cancelled</h2>
                <p>Hello ${caregiver.display_name},</p>
                <p>The task you claimed has been deleted by the patient:</p>
                <p><strong>Task:</strong> "${task.title}"</p>
                <p><strong>Date:</strong> ${new Date(task.task_date).toLocaleDateString()}</p>
                ${task.start_time ? `<p><strong>Time:</strong> ${task.start_time}${task.end_time ? ` - ${task.end_time}` : ''}</p>` : ''}
                ${task.location ? `<p><strong>Location:</strong> ${task.location}</p>` : ''}
                <p><strong>Your claim has been automatically cancelled.</strong></p>
                <p>You can view other available tasks in your CareCircle dashboard.</p>
                <p>Best regards,<br>CareCircle Team</p>
              `

              await fetch(`${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/email/send`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  to: caregiver.email,
                  subject: `Task Deleted: ${task.title}`,
                  content: caregiverEmailContent
                })
              })
            }
          }
        }
      }
    } catch (emailError) {
      console.error('Email notification error:', emailError)
      // Don't fail the deletion if email fails
    }

    return NextResponse.json({ 
      success: true, 
      message: 'Task deleted successfully'
    })

  } catch (error) {
    console.error('Error deleting task:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
