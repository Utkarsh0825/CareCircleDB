-- Add Zelle fields to users table for patients
-- Run this in Supabase SQL editor

-- Add Zelle fields to users table
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS zelle_id VARCHAR(255),
ADD COLUMN IF NOT EXISTS zelle_qr_code TEXT;

-- Add comment to explain the fields
COMMENT ON COLUMN users.zelle_id IS 'Patient''s Zelle ID for receiving donations';
COMMENT ON COLUMN users.zelle_qr_code IS 'Patient''s Zelle QR code image URL for receiving donations';

-- Verify the fields were added
SELECT 
    column_name, 
    data_type, 
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'users' 
AND column_name IN ('zelle_id', 'zelle_qr_code');

-- Show success message
SELECT 'Zelle fields added successfully to users table!' as status;
