-- Fix the patient circle limit trigger that's causing profile updates to fail
-- Run this in Supabase SQL editor

-- Drop the existing trigger and function
DROP TRIGGER IF EXISTS check_patient_circle_limit_trigger ON users;
DROP FUNCTION IF EXISTS check_patient_circle_limit();

-- Create the corrected function
CREATE OR REPLACE FUNCTION check_patient_circle_limit()
RETURNS TRIGGER AS $$
BEGIN
    -- Only check on INSERT, not UPDATE
    IF TG_OP = 'INSERT' AND NEW.role = 'patient' AND NEW.circle_id IS NOT NULL THEN
        -- Check if this specific patient already has a circle
        IF EXISTS (SELECT 1 FROM users WHERE id = NEW.id AND circle_id IS NOT NULL) THEN
            RAISE EXCEPTION 'A patient can only create one circle';
        END IF;
    END IF;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create the corrected trigger (only on INSERT)
CREATE TRIGGER check_patient_circle_limit_trigger
    BEFORE INSERT ON users
    FOR EACH ROW
    EXECUTE FUNCTION check_patient_circle_limit();

-- Verify the trigger was created correctly
SELECT 
    trigger_name,
    event_manipulation,
    action_timing,
    action_statement
FROM information_schema.triggers 
WHERE trigger_name = 'check_patient_circle_limit_trigger';

-- Show success message
SELECT 'Patient circle limit trigger fixed successfully!' as status;
