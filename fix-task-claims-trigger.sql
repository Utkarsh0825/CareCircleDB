-- Fix task_claims trigger issue
-- The error suggests there's a trigger trying to access user_id instead of claimed_by

-- First, let's check what triggers exist on task_claims table
SELECT 
    trigger_name,
    event_manipulation,
    action_statement,
    action_timing
FROM information_schema.triggers 
WHERE event_object_table = 'task_claims';

-- Check if there are any functions that might be causing the issue
SELECT 
    routine_name,
    routine_definition
FROM information_schema.routines 
WHERE routine_definition LIKE '%user_id%' 
AND routine_definition LIKE '%task_claims%';

-- Drop and recreate the update_task_claimed_slots function to ensure it's correct
DROP FUNCTION IF EXISTS update_task_claimed_slots() CASCADE;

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
DROP TRIGGER IF EXISTS update_task_claimed_slots_trigger ON task_claims;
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
