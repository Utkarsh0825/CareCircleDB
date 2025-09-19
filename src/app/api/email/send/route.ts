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

    console.log('📧 ATTEMPTING TO SEND EMAIL:')
    console.log('To:', body.to)
    console.log('Subject:', body.subject)
    console.log('Content length:', body.content.length)

    // Check if SendGrid API key is available
    const sendGridApiKey = process.env.SENDGRID_API_KEY
    if (!sendGridApiKey) {
      console.log('❌ SENDGRID_API_KEY not found in environment variables')
      console.log('📧 EMAIL LOGGED (SendGrid not configured):')
      console.log('To:', body.to)
      console.log('Subject:', body.subject)
      console.log('Content length:', body.content.length)
      console.log('---')

      return NextResponse.json({ 
        ok: true, 
        message: "Email logged (SendGrid API key not configured)",
        to: body.to,
        subject: body.subject,
        fallback: true
      })
    }

    // Try to send email directly via SendGrid API
    try {
      const sgRes = await fetch('https://api.sendgrid.com/v3/mail/send', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${sendGridApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          personalizations: [{ to: [{ email: body.to }] }],
          from: { email: 'info@nblkconsulting.com', name: 'CareCircle' },
          subject: body.subject,
          content: [{ type: 'text/html', value: body.content }],
        }),
      })

      if (!sgRes.ok) {
        const errText = await sgRes.text()
        console.error('❌ SendGrid API Error:', sgRes.status, errText)
        return NextResponse.json({ 
          ok: false, 
          message: `SendGrid API Error: ${sgRes.status} - ${errText}`,
          status: sgRes.status,
          error: errText,
          to: body.to,
          subject: body.subject
        }, { status: 500 })
      }

      console.log('✅ SendGrid Success:', sgRes.status)
      return NextResponse.json({ 
        ok: true, 
        message: "Email sent successfully via SendGrid API",
        status: sgRes.status,
        to: body.to,
        subject: body.subject
      })

    } catch (sendGridError) {
      console.error('❌ SendGrid Request Error:', sendGridError)
      
      // Fallback: Log the email details
      console.log('📧 EMAIL LOGGED (SendGrid request failed):')
      console.log('To:', body.to)
      console.log('Subject:', body.subject)
      console.log('Content length:', body.content.length)
      console.log('---')

      return NextResponse.json({ 
        ok: true, 
        message: "Email logged (SendGrid request failed)",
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