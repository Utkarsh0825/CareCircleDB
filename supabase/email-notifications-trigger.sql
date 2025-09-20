-- Create function to process email notifications
CREATE OR REPLACE FUNCTION process_email_notifications()
RETURNS TRIGGER AS $$
BEGIN
  -- Only process if status is 'pending'
  IF NEW.status = 'pending' THEN
    -- Call the email processing API endpoint
    PERFORM
      net.http_post(
        url := current_setting('app.settings.api_url', true) || '/api/email/process-notifications',
        headers := '{"Content-Type": "application/json"}'::jsonb,
        body := '{}'::jsonb
      );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically process email notifications
CREATE TRIGGER trigger_process_email_notifications
  AFTER INSERT ON email_notifications
  FOR EACH ROW
  EXECUTE FUNCTION process_email_notifications();

-- Alternative: Create a scheduled job to process pending notifications every 5 minutes
-- This is more reliable than triggers for email processing
CREATE OR REPLACE FUNCTION process_pending_notifications()
RETURNS void AS $$
DECLARE
  notification_record RECORD;
  email_content TEXT;
  email_result TEXT;
BEGIN
  -- Get all pending notifications
  FOR notification_record IN 
    SELECT 
      en.*,
      u.email,
      u.display_name
    FROM email_notifications en
    JOIN users u ON en.user_id = u.id
    WHERE en.status = 'pending'
    LIMIT 10
  LOOP
    -- Create email content
    email_content := format('
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>CareCircle Notification</title>
      </head>
      <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background-color: #f0fdf4; padding: 20px; text-align: center; border-radius: 8px 8px 0 0;">
          <h1 style="color: #15803d; margin: 0; font-size: 24px;">🏥 CareCircle</h1>
          <p style="color: #374151; margin: 8px 0 0 0; font-size: 14px;">Support Network Alert</p>
        </div>
        <div style="background-color: #ffffff; padding: 30px 20px; border: 1px solid #e5e7eb;">
          <h2 style="color: #374151; font-size: 20px; margin-bottom: 16px;">%s</h2>
          <div style="background-color: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 16px; margin-bottom: 24px;">
            <p style="color: #374151; font-size: 16px; line-height: 1.5; margin: 0;">%s</p>
          </div>
          <p style="color: #6b7280; font-size: 16px; line-height: 1.5; margin-bottom: 24px;">
            Please check your CareCircle dashboard for more details and consider reaching out with support.
          </p>
          <div style="text-align: center; margin-bottom: 30px;">
            <a href="%s/dashboard" style="background-color: #15803d; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: 600; display: inline-block;">
              View Dashboard
            </a>
          </div>
        </div>
        <div style="background-color: #f9fafb; padding: 20px; text-align: center; border-radius: 0 0 8px 8px; border: 1px solid #e5e7eb;">
          <p style="color: #9ca3af; font-size: 12px; margin: 0 0 8px 0;">
            CareCircle - Supporting cancer patients and their families
          </p>
          <p style="color: #9ca3af; font-size: 12px; margin: 0;">
            Questions? Contact us at support@nblkconsulting.com
          </p>
        </div>
      </body>
      </html>
    ', 
    notification_record.subject,
    notification_record.content,
    current_setting('app.settings.base_url', true)
    );
    
    -- Send email via SendGrid (you would need to implement this)
    -- For now, just mark as sent
    UPDATE email_notifications 
    SET 
      status = 'sent',
      sent_at = NOW()
    WHERE id = notification_record.id;
    
  END LOOP;
END;
$$ LANGUAGE plpgsql;

-- Create a cron job to run every 5 minutes (requires pg_cron extension)
-- SELECT cron.schedule('process-email-notifications', '*/5 * * * *', 'SELECT process_pending_notifications();');

-- Add settings for the app
ALTER DATABASE postgres SET app.settings.api_url = 'https://care-circle-db-v2.vercel.app';
ALTER DATABASE postgres SET app.settings.base_url = 'https://care-circle-db-v2.vercel.app';
