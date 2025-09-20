-- Setup script for task notifications and reminders
-- Run this in your Supabase SQL Editor

-- First, let's check and fix the email_notifications table structure
DO $$
BEGIN
    -- Check if email_notifications table exists, if not create it
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'email_notifications') THEN
        CREATE TABLE email_notifications (
            id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
            circle_id UUID NOT NULL REFERENCES circles(id) ON DELETE CASCADE,
            recipient_email TEXT NOT NULL,
            subject TEXT NOT NULL,
            content TEXT NOT NULL,
            status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'sent', 'failed')),
            created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
            sent_at TIMESTAMP WITH TIME ZONE,
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );
    ELSE
        -- Add missing columns if they don't exist
        ALTER TABLE email_notifications 
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS sent_at TIMESTAMP WITH TIME ZONE,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
    END IF;
END $$;

-- 1. Create a function to send task reminders (runs daily)
CREATE OR REPLACE FUNCTION send_task_reminders()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    task_record RECORD;
    patient_record RECORD;
    caregiver_record RECORD;
    claim_record RECORD;
    email_content TEXT;
    base_url TEXT := COALESCE(current_setting('app.settings.api_url', true), 'http://localhost:3000');
BEGIN
    -- Get tasks due tomorrow
    FOR task_record IN 
        SELECT t.*, u.display_name as patient_name, u.email as patient_email
        FROM tasks t
        JOIN users u ON t.created_by = u.id
        WHERE t.task_date = CURRENT_DATE + INTERVAL '1 day'
        AND t.status = 'active'
    LOOP
        -- Send reminder to patient
        email_content := format('
            <h2>Task Reminder - Tomorrow</h2>
            <p>Hello %s,</p>
            <p>This is a reminder that you have a task scheduled for tomorrow:</p>
            <p><strong>Task:</strong> "%s"</p>
            <p><strong>Date:</strong> %s</p>
            %s
            %s
            <p>You can view all task details in your CareCircle dashboard.</p>
            <p>Best regards,<br>CareCircle Team</p>
        ',
        task_record.patient_name,
        task_record.title,
        to_char(task_record.task_date, 'Day, Month DD, YYYY'),
        CASE WHEN task_record.start_time IS NOT NULL 
             THEN format('<p><strong>Time:</strong> %s%s</p>', 
                        task_record.start_time, 
                        CASE WHEN task_record.end_time IS NOT NULL 
                             THEN format(' - %s', task_record.end_time) 
                             ELSE '' END)
             ELSE '' END,
        CASE WHEN task_record.location IS NOT NULL 
             THEN format('<p><strong>Location:</strong> %s</p>', task_record.location)
             ELSE '' END
        );

        -- Insert email notification for patient
        INSERT INTO email_notifications (circle_id, recipient_email, subject, content, status)
        VALUES (
            task_record.circle_id,
            task_record.patient_email,
            format('Task Reminder: %s - Tomorrow', task_record.title),
            email_content,
            'pending'
        );

        -- Send reminders to claimed caregivers
        FOR claim_record IN
            SELECT tc.*, u.display_name, u.email
            FROM task_claims tc
            JOIN users u ON tc.user_id = u.id
            WHERE tc.task_id = task_record.id
        LOOP
            email_content := format('
                <h2>Task Reminder - Tomorrow</h2>
                <p>Hello %s,</p>
                <p>This is a reminder that you have claimed a task scheduled for tomorrow:</p>
                <p><strong>Task:</strong> "%s"</p>
                <p><strong>Date:</strong> %s</p>
                %s
                %s
                <p><strong>Patient:</strong> %s</p>
                <p>Please make sure you are prepared for this task.</p>
                <p>You can view all task details in your CareCircle dashboard.</p>
                <p>Best regards,<br>CareCircle Team</p>
            ',
            claim_record.display_name,
            task_record.title,
            to_char(task_record.task_date, 'Day, Month DD, YYYY'),
            CASE WHEN task_record.start_time IS NOT NULL 
                 THEN format('<p><strong>Time:</strong> %s%s</p>', 
                            task_record.start_time, 
                            CASE WHEN task_record.end_time IS NOT NULL 
                                 THEN format(' - %s', task_record.end_time) 
                                 ELSE '' END)
                 ELSE '' END,
            CASE WHEN task_record.location IS NOT NULL 
                 THEN format('<p><strong>Location:</strong> %s</p>', task_record.location)
                 ELSE '' END,
            task_record.patient_name
            );

            -- Insert email notification for caregiver
            INSERT INTO email_notifications (circle_id, recipient_email, subject, content, status)
            VALUES (
                task_record.circle_id,
                claim_record.email,
                format('Task Reminder: %s - Tomorrow', task_record.title),
                email_content,
                'pending'
            );
        END LOOP;

        -- Send reminders to unclaimed caregivers
        FOR caregiver_record IN
            SELECT u.display_name, u.email
            FROM users u
            WHERE u.circle_id = task_record.circle_id
            AND u.role = 'caregiver'
            AND u.is_active = true
            AND u.id NOT IN (
                SELECT tc.user_id 
                FROM task_claims tc 
                WHERE tc.task_id = task_record.id
            )
        LOOP
            email_content := format('
                <h2>Task Reminder - Available Tomorrow</h2>
                <p>Hello %s,</p>
                <p>This is a reminder that there is a task available for tomorrow that you have not claimed yet:</p>
                <p><strong>Task:</strong> "%s"</p>
                <p><strong>Date:</strong> %s</p>
                %s
                %s
                <p><strong>Patient:</strong> %s</p>
                <p><strong>Available slots:</strong> %s of %s</p>
                <p>You can claim this task in your CareCircle dashboard.</p>
                <p>Best regards,<br>CareCircle Team</p>
            ',
            caregiver_record.display_name,
            task_record.title,
            to_char(task_record.task_date, 'Day, Month DD, YYYY'),
            CASE WHEN task_record.start_time IS NOT NULL 
                 THEN format('<p><strong>Time:</strong> %s%s</p>', 
                            task_record.start_time, 
                            CASE WHEN task_record.end_time IS NOT NULL 
                                 THEN format(' - %s', task_record.end_time) 
                                 ELSE '' END)
                 ELSE '' END,
            CASE WHEN task_record.location IS NOT NULL 
                 THEN format('<p><strong>Location:</strong> %s</p>', task_record.location)
                 ELSE '' END,
            task_record.patient_name,
            task_record.max_slots - COALESCE((SELECT COUNT(*) FROM task_claims WHERE task_id = task_record.id), 0),
            task_record.max_slots
            );

            -- Insert email notification for unclaimed caregiver
            INSERT INTO email_notifications (circle_id, recipient_email, subject, content, status)
            VALUES (
                task_record.circle_id,
                caregiver_record.email,
                format('Available Task: %s - Tomorrow', task_record.title),
                email_content,
                'pending'
            );
        END LOOP;
    END LOOP;
END;
$$;

-- 2. Create a function to process pending email notifications
CREATE OR REPLACE FUNCTION process_email_notifications()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    notification_record RECORD;
    base_url TEXT := COALESCE(current_setting('app.settings.api_url', true), 'http://localhost:3000');
BEGIN
    -- Process pending email notifications
    FOR notification_record IN
        SELECT * FROM email_notifications 
        WHERE status = 'pending' 
        ORDER BY created_at ASC
        LIMIT 50
    LOOP
        -- Update status to processing
        UPDATE email_notifications 
        SET status = 'processing', updated_at = NOW()
        WHERE id = notification_record.id;

        -- Here you would typically call your email service
        -- For now, we'll just mark as sent
        UPDATE email_notifications 
        SET status = 'sent', sent_at = NOW(), updated_at = NOW()
        WHERE id = notification_record.id;
    END LOOP;
END;
$$;

-- 3. Create a function to send task claim notifications
CREATE OR REPLACE FUNCTION notify_task_claimed()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    task_record RECORD;
    patient_record RECORD;
    caregiver_record RECORD;
    other_caregivers RECORD;
    email_content TEXT;
BEGIN
    -- Get task details
    SELECT t.*, u.display_name as patient_name, u.email as patient_email
    INTO task_record
    FROM tasks t
    JOIN users u ON t.created_by = u.id
    WHERE t.id = NEW.task_id;

    -- Get caregiver details
    SELECT u.display_name, u.email
    INTO caregiver_record
    FROM users u
    WHERE u.id = NEW.user_id;

    -- Notify patient
    email_content := format('
        <h2>Task Claimed in Your Care Circle</h2>
        <p>Hello %s,</p>
        <p><strong>%s</strong> has claimed the task: <strong>"%s"</strong></p>
        <p><strong>Date:</strong> %s</p>
        %s
        %s
        <p>You can view all task details in your CareCircle dashboard.</p>
        <p>Best regards,<br>CareCircle Team</p>
    ',
    task_record.patient_name,
    caregiver_record.display_name,
    task_record.title,
    to_char(task_record.task_date, 'Day, Month DD, YYYY'),
    CASE WHEN task_record.start_time IS NOT NULL 
         THEN format('<p><strong>Time:</strong> %s%s</p>', 
                    task_record.start_time, 
                    CASE WHEN task_record.end_time IS NOT NULL 
                         THEN format(' - %s', task_record.end_time) 
                         ELSE '' END)
         ELSE '' END,
    CASE WHEN task_record.location IS NOT NULL 
         THEN format('<p><strong>Location:</strong> %s</p>', task_record.location)
         ELSE '' END
    );

    INSERT INTO email_notifications (circle_id, recipient_email, subject, content, status)
    VALUES (
        task_record.circle_id,
        task_record.patient_email,
        format('Task Claimed: %s', task_record.title),
        email_content,
        'pending'
    );

    -- Notify other caregivers
    FOR other_caregivers IN
        SELECT u.display_name, u.email
        FROM users u
        WHERE u.circle_id = task_record.circle_id
        AND u.role = 'caregiver'
        AND u.is_active = true
        AND u.id != NEW.user_id
    LOOP
        email_content := format('
            <h2>Task Claimed in Care Circle</h2>
            <p>Hello %s,</p>
            <p><strong>%s</strong> has claimed the task: <strong>"%s"</strong></p>
            <p><strong>Date:</strong> %s</p>
            %s
            %s
            <p>You can view all task details in your CareCircle dashboard.</p>
            <p>Best regards,<br>CareCircle Team</p>
        ',
        other_caregivers.display_name,
        caregiver_record.display_name,
        task_record.title,
        to_char(task_record.task_date, 'Day, Month DD, YYYY'),
        CASE WHEN task_record.start_time IS NOT NULL 
             THEN format('<p><strong>Time:</strong> %s%s</p>', 
                        task_record.start_time, 
                        CASE WHEN task_record.end_time IS NOT NULL 
                             THEN format(' - %s', task_record.end_time) 
                             ELSE '' END)
             ELSE '' END,
        CASE WHEN task_record.location IS NOT NULL 
             THEN format('<p><strong>Location:</strong> %s</p>', task_record.location)
             ELSE '' END
        );

        INSERT INTO email_notifications (circle_id, recipient_email, subject, content, status)
        VALUES (
            task_record.circle_id,
            other_caregivers.email,
            format('Task Claimed: %s', task_record.title),
            email_content,
            'pending'
        );
    END LOOP;

    RETURN NEW;
END;
$$;

-- 4. Create trigger for task claims
DROP TRIGGER IF EXISTS task_claimed_notification ON task_claims;
CREATE TRIGGER task_claimed_notification
    AFTER INSERT ON task_claims
    FOR EACH ROW
    EXECUTE FUNCTION notify_task_claimed();

-- 5. Create a function to send task update notifications
CREATE OR REPLACE FUNCTION notify_task_updated()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    patient_record RECORD;
    claim_record RECORD;
    email_content TEXT;
BEGIN
    -- Get patient details
    SELECT u.display_name, u.email
    INTO patient_record
    FROM users u
    WHERE u.id = NEW.created_by;

    -- Notify patient about the update
    email_content := format('
        <h2>Task Updated in Your Care Circle</h2>
        <p>Hello %s,</p>
        <p>You have updated the task: <strong>"%s"</strong></p>
        <p><strong>Date:</strong> %s</p>
        %s
        %s
        <p>You can view all task details in your CareCircle dashboard.</p>
        <p>Best regards,<br>CareCircle Team</p>
    ',
    patient_record.display_name,
    NEW.title,
    to_char(NEW.task_date, 'Day, Month DD, YYYY'),
    CASE WHEN NEW.start_time IS NOT NULL 
         THEN format('<p><strong>Time:</strong> %s%s</p>', 
                    NEW.start_time, 
                    CASE WHEN NEW.end_time IS NOT NULL 
                         THEN format(' - %s', NEW.end_time) 
                         ELSE '' END)
         ELSE '' END,
    CASE WHEN NEW.location IS NOT NULL 
         THEN format('<p><strong>Location:</strong> %s</p>', NEW.location)
         ELSE '' END
    );

    INSERT INTO email_notifications (circle_id, recipient_email, subject, content, status)
    VALUES (
        NEW.circle_id,
        patient_record.email,
        format('Task Updated: %s', NEW.title),
        email_content,
        'pending'
    );

    -- Notify all claimed caregivers
    FOR claim_record IN
        SELECT tc.*, u.display_name, u.email
        FROM task_claims tc
        JOIN users u ON tc.user_id = u.id
        WHERE tc.task_id = NEW.id
    LOOP
        email_content := format('
            <h2>Task Updated - You Have Claimed This Task</h2>
            <p>Hello %s,</p>
            <p>The task you claimed has been updated by the patient:</p>
            <p><strong>Task:</strong> "%s"</p>
            <p><strong>Date:</strong> %s</p>
            %s
            %s
            <p><strong>Your claim is still valid.</strong></p>
            <p>You can view all task details in your CareCircle dashboard.</p>
            <p>Best regards,<br>CareCircle Team</p>
        ',
        claim_record.display_name,
        NEW.title,
        to_char(NEW.task_date, 'Day, Month DD, YYYY'),
        CASE WHEN NEW.start_time IS NOT NULL 
             THEN format('<p><strong>Time:</strong> %s%s</p>', 
                        NEW.start_time, 
                        CASE WHEN NEW.end_time IS NOT NULL 
                             THEN format(' - %s', NEW.end_time) 
                             ELSE '' END)
             ELSE '' END,
        CASE WHEN NEW.location IS NOT NULL 
             THEN format('<p><strong>Location:</strong> %s</p>', NEW.location)
             ELSE '' END
        );

        INSERT INTO email_notifications (circle_id, recipient_email, subject, content, status)
        VALUES (
            NEW.circle_id,
            claim_record.email,
            format('Task Updated: %s', NEW.title),
            email_content,
            'pending'
        );
    END LOOP;

    RETURN NEW;
END;
$$;

-- 6. Create trigger for task updates
DROP TRIGGER IF EXISTS task_updated_notification ON tasks;
CREATE TRIGGER task_updated_notification
    AFTER UPDATE ON tasks
    FOR EACH ROW
    WHEN (OLD.title IS DISTINCT FROM NEW.title OR 
          OLD.task_date IS DISTINCT FROM NEW.task_date OR
          OLD.start_time IS DISTINCT FROM NEW.start_time OR
          OLD.end_time IS DISTINCT FROM NEW.end_time OR
          OLD.location IS DISTINCT FROM NEW.location OR
          OLD.description IS DISTINCT FROM NEW.description)
    EXECUTE FUNCTION notify_task_updated();

-- 7. Create a function to send task deletion notifications
CREATE OR REPLACE FUNCTION notify_task_deleted()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    patient_record RECORD;
    claim_record RECORD;
    email_content TEXT;
BEGIN
    -- Get patient details
    SELECT u.display_name, u.email
    INTO patient_record
    FROM users u
    WHERE u.id = OLD.created_by;

    -- Notify patient about the deletion
    email_content := format('
        <h2>Task Deleted from Your Care Circle</h2>
        <p>Hello %s,</p>
        <p>You have deleted the task: <strong>"%s"</strong></p>
        <p><strong>Date:</strong> %s</p>
        %s
        %s
        <p><strong>This task was claimed by caregivers who have been notified.</strong></p>
        <p>You can view all remaining tasks in your CareCircle dashboard.</p>
        <p>Best regards,<br>CareCircle Team</p>
    ',
    patient_record.display_name,
    OLD.title,
    to_char(OLD.task_date, 'Day, Month DD, YYYY'),
    CASE WHEN OLD.start_time IS NOT NULL 
         THEN format('<p><strong>Time:</strong> %s%s</p>', 
                    OLD.start_time, 
                    CASE WHEN OLD.end_time IS NOT NULL 
                         THEN format(' - %s', OLD.end_time) 
                         ELSE '' END)
         ELSE '' END,
    CASE WHEN OLD.location IS NOT NULL 
         THEN format('<p><strong>Location:</strong> %s</p>', OLD.location)
         ELSE '' END
    );

    INSERT INTO email_notifications (circle_id, recipient_email, subject, content, status)
    VALUES (
        OLD.circle_id,
        patient_record.email,
        format('Task Deleted: %s', OLD.title),
        email_content,
        'pending'
    );

    -- Notify all claimed caregivers
    FOR claim_record IN
        SELECT tc.*, u.display_name, u.email
        FROM task_claims tc
        JOIN users u ON tc.user_id = u.id
        WHERE tc.task_id = OLD.id
    LOOP
        email_content := format('
            <h2>Task Deleted - Your Claim Has Been Cancelled</h2>
            <p>Hello %s,</p>
            <p>The task you claimed has been deleted by the patient:</p>
            <p><strong>Task:</strong> "%s"</p>
            <p><strong>Date:</strong> %s</p>
            %s
            %s
            <p><strong>Your claim has been automatically cancelled.</strong></p>
            <p>You can view other available tasks in your CareCircle dashboard.</p>
            <p>Best regards,<br>CareCircle Team</p>
        ',
        claim_record.display_name,
        OLD.title,
        to_char(OLD.task_date, 'Day, Month DD, YYYY'),
        CASE WHEN OLD.start_time IS NOT NULL 
             THEN format('<p><strong>Time:</strong> %s%s</p>', 
                        OLD.start_time, 
                        CASE WHEN OLD.end_time IS NOT NULL 
                             THEN format(' - %s', OLD.end_time) 
                             ELSE '' END)
         ELSE '' END,
        CASE WHEN OLD.location IS NOT NULL 
             THEN format('<p><strong>Location:</strong> %s</p>', OLD.location)
             ELSE '' END
        );

        INSERT INTO email_notifications (circle_id, recipient_email, subject, content, status)
        VALUES (
            OLD.circle_id,
            claim_record.email,
            format('Task Deleted: %s', OLD.title),
            email_content,
            'pending'
        );
    END LOOP;

    RETURN OLD;
END;
$$;

-- 8. Create trigger for task deletions
DROP TRIGGER IF EXISTS task_deleted_notification ON tasks;
CREATE TRIGGER task_deleted_notification
    AFTER DELETE ON tasks
    FOR EACH ROW
    EXECUTE FUNCTION notify_task_deleted();

-- 9. Grant necessary permissions
GRANT EXECUTE ON FUNCTION send_task_reminders() TO authenticated;
GRANT EXECUTE ON FUNCTION process_email_notifications() TO authenticated;

-- 10. Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_tasks_date_status ON tasks(task_date, status);
CREATE INDEX IF NOT EXISTS idx_email_notifications_status ON email_notifications(status, created_at);
CREATE INDEX IF NOT EXISTS idx_task_claims_task_id ON task_claims(task_id);

-- 11. Add comments for clarity
COMMENT ON FUNCTION send_task_reminders() IS 'Sends daily task reminders for tasks due tomorrow';
COMMENT ON FUNCTION process_email_notifications() IS 'Processes pending email notifications';
COMMENT ON FUNCTION notify_task_claimed() IS 'Sends notifications when a task is claimed';
COMMENT ON FUNCTION notify_task_updated() IS 'Sends notifications when a task is updated';
COMMENT ON FUNCTION notify_task_deleted() IS 'Sends notifications when a task is deleted';

-- 12. Verify the setup
SELECT 
    'Task notification setup completed successfully!' as status,
    (SELECT COUNT(*) FROM information_schema.tables WHERE table_name = 'email_notifications') as email_notifications_table_exists,
    (SELECT COUNT(*) FROM information_schema.routines WHERE routine_name = 'send_task_reminders') as reminder_function_exists,
    (SELECT COUNT(*) FROM information_schema.routines WHERE routine_name = 'notify_task_claimed') as claim_notification_function_exists;
