import { NextResponse } from "next/server"

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({})) as { 
      to: string
      subject: string
      content: string
    }

    if (!body.to || !body.subject || !body.content) {
      return NextResponse.json({ message: "to, subject, and content are required" }, { status: 400 })
    }

    // For now, just log the email details and return success
    // This allows the notification system to work while we set up proper email
    console.log('📧 EMAIL WOULD BE SENT:')
    console.log('To:', body.to)
    console.log('Subject:', body.subject)
    console.log('Content length:', body.content.length)
    console.log('---')

    // TODO: Implement actual email sending (SendGrid, Resend, etc.)
    // For now, simulate successful email sending
    return NextResponse.json({ 
      ok: true, 
      message: "Email logged (not actually sent - email service not configured)",
      to: body.to,
      subject: body.subject
    })
  } catch (e: unknown) {
    const error = e as Error
    console.error('Email API error:', error)
    return NextResponse.json({ message: error?.message || 'Unexpected error' }, { status: 500 })
  }
}