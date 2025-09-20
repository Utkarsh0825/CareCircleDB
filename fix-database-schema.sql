-- Comprehensive database schema fix
-- This script ensures all required tables, types, and triggers are properly created

-- First, ensure all required types exist
DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('patient', 'caregiver');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE task_frequency AS ENUM ('daily', 'weekly', 'monthly', 'once');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE task_status AS ENUM ('active', 'completed', 'cancelled');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE claim_status AS ENUM ('claimed', 'completed', 'cancelled');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE message_type AS ENUM ('text', 'update', 'alert');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE update_type AS ENUM ('mood', 'chemo', 'general');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE mood_status AS ENUM ('great', 'good', 'okay', 'tough', 'bad');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE treatment_status AS ENUM ('active', 'completed', 'paused');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE notification_type AS ENUM ('bad_day_alert', 'task_claim', 'slot_reopening', 'gift_received');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Ensure task_claims table exists with correct structure
CREATE TABLE IF NOT EXISTS task_claims (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    claimed_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    claimed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    status claim_status DEFAULT 'claimed',
    notes TEXT
);

-- Drop and recreate the update_task_claimed_slots function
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

-- Ensure RLS is enabled on task_claims
ALTER TABLE task_claims ENABLE ROW LEVEL SECURITY;

-- Ensure RLS policies exist for task_claims
DROP POLICY IF EXISTS "Users can view circle task claims" ON task_claims;
CREATE POLICY "Users can view circle task claims" ON task_claims
    FOR SELECT USING (
        task_id IN (SELECT id FROM tasks WHERE circle_id IN (SELECT circle_id FROM users WHERE id = auth.uid()))
    );

DROP POLICY IF EXISTS "Caregiver can insert claim" ON task_claims;
CREATE POLICY "Caregiver can insert claim" ON task_claims
    FOR INSERT WITH CHECK (
        claimed_by = auth.uid() AND
        (SELECT circle_id FROM tasks WHERE id = task_id) IN (
            SELECT circle_id FROM users WHERE id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Caregiver can update own claim" ON task_claims;
CREATE POLICY "Caregiver can update own claim" ON task_claims
    FOR UPDATE USING (claimed_by = auth.uid()) WITH CHECK (claimed_by = auth.uid());

DROP POLICY IF EXISTS "Caregiver can delete own claim" ON task_claims;
CREATE POLICY "Caregiver can delete own claim" ON task_claims
    FOR DELETE USING (claimed_by = auth.uid());

-- Test the fix by checking if we can insert a test record
-- (This will be rolled back)
BEGIN;
    -- This should work now
    INSERT INTO task_claims (task_id, claimed_by) 
    VALUES ('00000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-000000000000');
ROLLBACK;

-- Show the final table structure
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'task_claims' 
ORDER BY ordinal_position;
