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

    console.log('📧 ATTEMPTING TO SEND EMAIL:')
    console.log('To:', body.to)
    console.log('Subject:', body.subject)
    console.log('Content length:', body.content.length)

    // Try to use the Supabase Edge Function first
    try {
      const { data, error } = await supabase.functions.invoke('send-email', {
        body: {
          to: body.to,
          subject: body.subject,
          html: body.content
        }
      })

      if (error) {
        console.error('❌ SendGrid Edge Function Error:', error)
        return NextResponse.json({ 
          ok: false, 
          message: `SendGrid Error: ${error.message}`,
          error: error,
          to: body.to,
          subject: body.subject
        }, { status: 500 })
      }

      console.log('✅ SendGrid Success:', data)
      return NextResponse.json({ 
        ok: true, 
        message: "Email sent successfully via SendGrid",
        data: data,
        to: body.to,
        subject: body.subject
      })

    } catch (edgeFunctionError) {
      console.error('❌ Edge Function Not Available:', edgeFunctionError)
      
      // Fallback: Log the email details
      console.log('📧 EMAIL LOGGED (Edge Function not available):')
      console.log('To:', body.to)
      console.log('Subject:', body.subject)
      console.log('Content length:', body.content.length)
      console.log('---')

      return NextResponse.json({ 
        ok: true, 
        message: "Email logged (Edge Function not available - check Supabase deployment)",
        to: body.to,
        subject: body.subject,
        fallback: true
      })
    }
  } catch (e: unknown) {
    const error = e as Error
    console.error('Email API error:', error)
    return NextResponse.json({ message: error?.message || 'Unexpected error' }, { status: 500 })
  }
}