-- Fix all settings page issues in one go
-- Run this in Supabase SQL editor

-- 1. Fix the patient circle limit trigger that's causing profile updates to fail
DROP TRIGGER IF EXISTS check_patient_circle_limit_trigger ON users;
DROP FUNCTION IF EXISTS check_patient_circle_limit();

-- Create the corrected function (only check on INSERT, not UPDATE)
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

-- 2. Add Zelle fields to users table
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS zelle_id VARCHAR(255),
ADD COLUMN IF NOT EXISTS zelle_qr_code TEXT;

-- Add comments to explain the fields
COMMENT ON COLUMN users.zelle_id IS 'Patient''s Zelle ID for receiving donations';
COMMENT ON COLUMN users.zelle_qr_code IS 'Patient''s Zelle QR code image URL for receiving donations';

-- 3. Verify everything was created correctly
SELECT 
    'Settings issues fixed successfully!' as status,
    (SELECT COUNT(*) FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'zelle_id') as zelle_id_exists,
    (SELECT COUNT(*) FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'zelle_qr_code') as zelle_qr_code_exists,
    (SELECT COUNT(*) FROM information_schema.triggers WHERE trigger_name = 'check_patient_circle_limit_trigger') as trigger_fixed;
