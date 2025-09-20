-- Complete fix for task_claims trigger issue
-- This will completely remove and recreate all triggers and functions

-- First, let's see what triggers exist
SELECT 
    trigger_name,
    event_manipulation,
    action_statement,
    action_timing
FROM information_schema.triggers 
WHERE event_object_table = 'task_claims';

-- Drop ALL triggers on task_claims table
DROP TRIGGER IF EXISTS update_task_claimed_slots_trigger ON task_claims;

-- Drop the function completely
DROP FUNCTION IF EXISTS update_task_claimed_slots() CASCADE;

-- Check if there are any other functions that might reference user_id
SELECT 
    routine_name,
    routine_definition
FROM information_schema.routines 
WHERE routine_definition LIKE '%user_id%' 
AND routine_definition LIKE '%task_claims%';

-- Recreate the function with correct column references
CREATE OR REPLACE FUNCTION update_task_claimed_slots()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE tasks SET claimed_slots = claimed_slots + 1 WHERE id = NEW.task_id;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE tasks SET claimed_slots = claimed_slots - 1 WHERE id = OLD.task_id;
    ELSIF TG_OP = 'UPDATE' THEN
        IF OLD.status != 'claimed' AND NEW.status = 'claimed' THEN
            UPDATE tasks SET claimed_slots = claimed_slots + 1 WHERE id = NEW.task_id;
        ELSIF OLD.status = 'claimed' AND NEW.status != 'claimed' THEN
            UPDATE tasks SET claimed_slots = claimed_slots - 1 WHERE id = NEW.task_id;
        END IF;
    END IF;
    RETURN COALESCE(NEW, OLD);
END;
$$ language 'plpgsql';

-- Recreate the trigger
CREATE TRIGGER update_task_claimed_slots_trigger
    AFTER INSERT OR UPDATE OR DELETE ON task_claims
    FOR EACH ROW
    EXECUTE FUNCTION update_task_claimed_slots();

-- Also check if there are any other triggers that might be interfering
-- Let's also ensure the task_claims table has the correct structure
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'task_claims' 
ORDER BY ordinal_position;

-- Test the fix by trying to insert a real task claim
-- First, let's see if there are any tasks we can use for testing
SELECT id, title, circle_id FROM tasks LIMIT 3;

-- If there are tasks, we can test with a real task_id
-- (This will be rolled back)
BEGIN;
    -- Get a real task_id for testing
    SELECT id INTO TEMP TABLE temp_task_id FROM tasks LIMIT 1;
    SELECT id INTO TEMP TABLE temp_user_id FROM users WHERE role = 'caregiver' LIMIT 1;
    
    -- Test insert with real IDs
    INSERT INTO task_claims (task_id, claimed_by) 
    SELECT t.id, u.id FROM temp_task_id t, temp_user_id u;
    
    -- Clean up temp tables
    DROP TABLE temp_task_id;
    DROP TABLE temp_user_id;
ROLLBACK;

-- Show final trigger status
SELECT 
    trigger_name,
    event_manipulation,
    action_statement,
    action_timing
FROM information_schema.triggers 
WHERE event_object_table = 'task_claims';
