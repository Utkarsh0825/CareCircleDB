-- Test database schema
-- Check if task_claims table exists and has correct structure

-- Check if claim_status enum exists
SELECT enumlabel FROM pg_enum WHERE enumtypid = (
  SELECT oid FROM pg_type WHERE typname = 'claim_status'
);

-- Check if task_claims table exists
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'task_claims' 
ORDER BY ordinal_position;

-- Check if there are any tasks
SELECT id, title, circle_id, created_by FROM tasks LIMIT 5;

-- Check if there are any task_claims
SELECT id, task_id, claimed_by, claimed_at FROM task_claims LIMIT 5;
