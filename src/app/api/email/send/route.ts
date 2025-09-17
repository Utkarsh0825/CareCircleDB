import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const body = await request.json().catch(() => ({})) as { 
      to: string
      subject: string
      content: string
    }

    if (!body.to || !body.subject || !body.content) {
      return NextResponse.json({ message: "to, subject, and content are required" }, { status: 400 })
    }

    // Invoke our SendGrid-powered edge function
    const { error } = await supabase.functions.invoke('send-email', {
      body: {
        to: body.to,
        subject: body.subject,
        html: body.content
      }
    })

    if (error) {
      return NextResponse.json({ message: error.message }, { status: 400 })
    }

    return NextResponse.json({ ok: true })
  } catch (e: unknown) {
    const error = e as Error
    return NextResponse.json({ message: error?.message || 'Unexpected error' }, { status: 500 })
  }
}