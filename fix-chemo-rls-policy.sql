-- Fix missing RLS policy for chemo_treatments SELECT
-- This allows circle members to view chemo treatments

-- Add the missing RLS policy for viewing chemo treatments
CREATE POLICY "Circle members can view treatments" ON chemo_treatments
    FOR SELECT USING (
        circle_id IN (
            SELECT circle_id FROM users WHERE id = auth.uid()
        )
    );

-- Verify the policy was created
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual
FROM pg_policies 
WHERE tablename = 'chemo_treatments' 
AND policyname = 'Circle members can view treatments';
