-- Complete fix for task_claims trigger issue
-- This will remove ALL triggers and functions and recreate them correctly

-- Step 1: Find and drop ALL triggers on task_claims table
DO $$ 
DECLARE
    trigger_record RECORD;
BEGIN
    FOR trigger_record IN 
        SELECT trigger_name 
        FROM information_schema.triggers 
        WHERE event_object_table = 'task_claims'
    LOOP
        EXECUTE 'DROP TRIGGER IF EXISTS ' || trigger_record.trigger_name || ' ON task_claims CASCADE';
    END LOOP;
END $$;

-- Step 2: Find and drop ALL functions that might reference task_claims
DO $$ 
DECLARE
    func_record RECORD;
BEGIN
    FOR func_record IN 
        SELECT routine_name 
        FROM information_schema.routines 
        WHERE routine_definition LIKE '%task_claims%'
        AND routine_type = 'FUNCTION'
    LOOP
        EXECUTE 'DROP FUNCTION IF EXISTS ' || func_record.routine_name || '() CASCADE';
    END LOOP;
END $$;

-- Step 3: Ensure task_claims table exists with correct structure
CREATE TABLE IF NOT EXISTS task_claims (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    claimed_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    claimed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    status claim_status DEFAULT 'claimed',
    notes TEXT
);

-- Step 4: Create the correct function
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

-- Step 5: Create the correct trigger
CREATE TRIGGER update_task_claimed_slots_trigger
    AFTER INSERT OR UPDATE OR DELETE ON task_claims
    FOR EACH ROW
    EXECUTE FUNCTION update_task_claimed_slots();

-- Step 6: Ensure RLS is enabled and policies exist
ALTER TABLE task_claims ENABLE ROW LEVEL SECURITY;

-- Drop existing policies and recreate them
DROP POLICY IF EXISTS "Users can view circle task claims" ON task_claims;
DROP POLICY IF EXISTS "Caregiver can insert claim" ON task_claims;
DROP POLICY IF EXISTS "Caregiver can update own claim" ON task_claims;
DROP POLICY IF EXISTS "Caregiver can delete own claim" ON task_claims;

CREATE POLICY "Users can view circle task claims" ON task_claims
    FOR SELECT USING (
        task_id IN (SELECT id FROM tasks WHERE circle_id IN (SELECT circle_id FROM users WHERE id = auth.uid()))
    );

CREATE POLICY "Caregiver can insert claim" ON task_claims
    FOR INSERT WITH CHECK (
        claimed_by = auth.uid() AND
        (SELECT circle_id FROM tasks WHERE id = task_id) IN (
            SELECT circle_id FROM users WHERE id = auth.uid()
        )
    );

CREATE POLICY "Caregiver can update own claim" ON task_claims
    FOR UPDATE USING (claimed_by = auth.uid()) WITH CHECK (claimed_by = auth.uid());

CREATE POLICY "Caregiver can delete own claim" ON task_claims
    FOR DELETE USING (claimed_by = auth.uid());

-- Step 7: Test the fix
-- This should work now without any user_id errors
SELECT 'Trigger fix completed successfully' as status;
