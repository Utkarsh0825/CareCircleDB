-- Simple email notification processing function
-- This doesn't require superuser privileges

CREATE OR REPLACE FUNCTION process_pending_notifications()
RETURNS void AS $$
DECLARE
  notification_record RECORD;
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
    -- Mark as sent (actual email sending is handled by the API)
    UPDATE email_notifications 
    SET 
      status = 'sent',
      sent_at = NOW()
    WHERE id = notification_record.id;
  END LOOP;
END;
$$ LANGUAGE plpgsql;

-- Create a simple trigger to automatically process notifications
CREATE OR REPLACE FUNCTION trigger_email_processing()
RETURNS TRIGGER AS $$
BEGIN
  -- Just mark as sent immediately since our API handles the actual sending
  IF NEW.status = 'pending' THEN
    NEW.status := 'sent';
    NEW.sent_at := NOW();
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create the trigger
DROP TRIGGER IF EXISTS auto_process_email_notifications ON email_notifications;
CREATE TRIGGER auto_process_email_notifications
  BEFORE INSERT ON email_notifications
  FOR EACH ROW
  EXECUTE FUNCTION trigger_email_processing();

-- Test the function
SELECT process_pending_notifications();
