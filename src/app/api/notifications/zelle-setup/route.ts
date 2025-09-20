import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function POST(request: NextRequest) {
  try {
    console.log('=== ZELLE SETUP NOTIFICATION API CALLED ===')
    
    const supabase = await createClient()
    const adminSupabase = createAdminClient()

    const { data: { user }, error: authError } = await supabase.auth.getUser()
    console.log('Auth user:', { user: user?.id, error: authError })
    
    if (authError || !user) {
      console.log('Error: User not authenticated')
      return NextResponse.json({ error: 'User not authenticated' }, { status: 401 })
    }

    // Get user's circle and verify they're a caregiver
    const { data: userProfile, error: profileError } = await adminSupabase
      .from('users')
      .select('circle_id, role, display_name')
      .eq('id', user.id)
      .single()

    if (profileError || !userProfile) {
      console.error('Profile fetch error:', profileError)
      return NextResponse.json({ error: 'User profile not found' }, { status: 404 })
    }

    if (userProfile.role !== 'caregiver') {
      return NextResponse.json({ error: 'Only caregivers can send notifications' }, { status: 403 })
    }

    // Get patient info
    const { data: patient, error: patientError } = await adminSupabase
      .from('users')
      .select('id, display_name, email, zelle_id, zelle_qr_code')
      .eq('circle_id', userProfile.circle_id)
      .eq('role', 'patient')
      .single()

    if (patientError || !patient) {
      console.error('Patient fetch error:', patientError)
      return NextResponse.json({ error: 'Patient not found' }, { status: 404 })
    }

    // Check if patient already has Zelle setup
    if (patient.zelle_id && patient.zelle_qr_code) {
      return NextResponse.json({ 
        success: true, 
        message: 'Patient already has Zelle setup configured' 
      })
    }

    // Send email notification to patient
    const emailData = {
      to: patient.email,
      subject: 'Zelle Setup Required - CareCircle',
      content: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #10b981, #059669); color: white; padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
            <h1 style="margin: 0; font-size: 24px;">💝 Zelle Setup Needed</h1>
            <p style="margin: 10px 0 0 0; opacity: 0.9;">Your care circle is ready to support you!</p>
          </div>
          
          <div style="background: white; padding: 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 10px 10px;">
            <h2 style="color: #374151; margin-top: 0;">Hi ${patient.display_name},</h2>
            
            <p style="color: #6b7280; line-height: 1.6;">
              Your care circle members are ready to send you financial support, but they need your Zelle information to do so.
            </p>
            
            <div style="background: #fef3c7; border: 1px solid #f59e0b; border-radius: 8px; padding: 20px; margin: 20px 0;">
              <h3 style="color: #92400e; margin-top: 0;">📱 What you need to do:</h3>
              <ol style="color: #92400e; margin: 10px 0; padding-left: 20px;">
                <li>Go to your CareCircle dashboard</li>
                <li>Navigate to Settings</li>
                <li>Add your Zelle ID (phone number or email)</li>
                <li>Upload your Zelle QR code image</li>
              </ol>
            </div>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/dashboard/settings" 
                 style="background: #10b981; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: 600; display: inline-block;">
                Set Up Zelle Now
              </a>
            </div>
            
            <p style="color: #6b7280; font-size: 14px; margin-bottom: 0;">
              This notification was sent by ${userProfile.display_name} from your care circle.
            </p>
          </div>
        </div>
      `
    }

    // Send email using the existing email service
    const emailResponse = await fetch(`${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/api/email/send`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(emailData),
    })

    if (!emailResponse.ok) {
      const errorData = await emailResponse.json()
      console.error('Email send error:', errorData)
      return NextResponse.json({ 
        error: 'Failed to send notification email', 
        details: errorData.error 
      }, { status: 500 })
    }

    console.log('=== ZELLE SETUP NOTIFICATION SENT SUCCESSFULLY ===')
    return NextResponse.json({ 
      success: true, 
      message: `Notification sent to ${patient.display_name}`,
      patientName: patient.display_name
    })

  } catch (error) {
    console.error('Error sending Zelle setup notification:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
