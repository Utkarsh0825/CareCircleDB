import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: userErr } = await supabase.auth.getUser()
    if (userErr || !user) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json().catch(() => ({})) as { task_id?: string }
    if (!body.task_id) {
      return NextResponse.json({ message: "task_id is required" }, { status: 400 })
    }

    // Ensure user belongs to the task's circle and there is an available slot
    const { data: task, error: taskErr } = await supabase
      .from('tasks')
      .select('id, circle_id, max_slots, claimed_slots')
      .eq('id', body.task_id)
      .single()
    if (taskErr || !task) {
      return NextResponse.json({ message: "Task not found" }, { status: 404 })
    }

    // Fetch user's circle
    const { data: profile, error: profErr } = await supabase
      .from('users')
      .select('id, circle_id')
      .eq('id', user.id)
      .single()
    if (profErr || !profile || profile.circle_id !== task.circle_id) {
      return NextResponse.json({ message: "Not allowed for this circle" }, { status: 403 })
    }

    if (task.claimed_slots >= task.max_slots) {
      return NextResponse.json({ message: "All slots are already claimed" }, { status: 409 })
    }

    // First-come-first-served: rely on RLS and a unique insert within a transaction-like flow
    const { error: insertErr } = await supabase
      .from('task_claims')
      .insert({ task_id: task.id, claimed_by: user.id })

    if (insertErr) {
      return NextResponse.json({ message: insertErr.message }, { status: 400 })
    }

    return NextResponse.json({ ok: true })
  } catch (e: unknown) {
    const error = e as Error
    return NextResponse.json({ message: error?.message || 'Unexpected error' }, { status: 500 })
  }
}