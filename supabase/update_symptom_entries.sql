-- Update symptom_entries table to include all 8 symptoms from the patient dashboard design
-- Add missing columns for the 8 symptoms shown in the UI

ALTER TABLE symptom_entries 
ADD COLUMN IF NOT EXISTS energy SMALLINT CHECK (energy BETWEEN 1 AND 5),
ADD COLUMN IF NOT EXISTS hair_loss SMALLINT CHECK (hair_loss BETWEEN 1 AND 5),
ADD COLUMN IF NOT EXISTS notes TEXT;

-- Update the existing columns to match the UI order
-- The table already has: nausea, fatigue, pain, appetite, sleep, mood
-- We added: energy, hair_loss, notes

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_symptom_entries_patient_date_desc ON symptom_entries(patient_id, entry_date DESC);

-- Update RLS policies to include new columns
-- (The existing policies should work fine as they check circle_id and patient_id)
