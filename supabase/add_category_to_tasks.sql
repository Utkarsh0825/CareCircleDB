-- Add category field to tasks table
ALTER TABLE tasks 
ADD COLUMN category TEXT DEFAULT 'other' CHECK (category IN ('meal', 'delivery', 'laundry', 'ride', 'visit', 'meds', 'other'));

-- Add comment to explain the field
COMMENT ON COLUMN tasks.category IS 'Task category for display and filtering purposes';
