import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const adminSupabase = createAdminClient()

    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json({ error: 'User not authenticated' }, { status: 401 })
    }

    const body = await request.json()
    const { title, category, details, task_date, start_time, end_time, location, max_slots } = body

    if (!title || !task_date) {
      return NextResponse.json({ error: 'Title and date are required' }, { status: 400 })
    }

    // Get user's circle_id using admin client
    const { data: userProfile, error: profileError } = await adminSupabase
      .from('users')
      .select('circle_id, role')
      .eq('id', user.id)
      .single()

    if (profileError) {
      return NextResponse.json({ error: 'Failed to fetch user profile' }, { status: 500 })
    }

    if (!userProfile?.circle_id) {
      return NextResponse.json({ error: 'User not in a circle' }, { status: 404 })
    }

    // Only patients can create tasks
    if (userProfile.role !== 'patient') {
      return NextResponse.json({ error: 'Only patients can create tasks' }, { status: 403 })
    }

    // Create task using admin client
    const taskData = {
      circle_id: userProfile.circle_id,
      created_by: user.id,
      title: title.trim(),
      category: category || 'other',
      description: details?.trim() || null,
      task_date: task_date,
      start_time: start_time?.trim() || null,
      end_time: end_time?.trim() || null,
      location: location?.trim() || null,
      max_slots: max_slots || 1,
      claimed_slots: 0,
      status: 'active'
    }

    const { data: newTask, error: createError } = await adminSupabase
      .from('tasks')
      .insert(taskData)
      .select()
      .single()

    if (createError) {
      return NextResponse.json({ error: 'Failed to create task', details: createError.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, task: newTask })

  } catch (error) {
    console.error('Error creating task:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
