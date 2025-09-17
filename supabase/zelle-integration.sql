-- Add Zelle fields to users table
ALTER TABLE users 
ADD COLUMN zelle_id TEXT,
ADD COLUMN zelle_qr_code_url TEXT;

-- Add comment to explain the fields
COMMENT ON COLUMN users.zelle_id IS 'Patient Zelle ID for receiving donations';
COMMENT ON COLUMN users.zelle_qr_code_url IS 'URL to patient Zelle QR code image stored in Supabase Storage';
