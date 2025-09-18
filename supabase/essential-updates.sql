-- =====================================================
-- ESSENTIAL UPDATES FOR EXISTING DATABASE
-- Run only these updates if your database is already set up
-- =====================================================

-- 1. Add missing Zelle fields to users table (if not already added)
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS zelle_id TEXT,
ADD COLUMN IF NOT EXISTS zelle_qr_code_url TEXT;

-- 2. Add category field to tasks table (if not already added)
ALTER TABLE tasks 
ADD COLUMN IF NOT EXISTS category TEXT DEFAULT 'other' CHECK (category IN ('meal', 'delivery', 'laundry', 'ride', 'visit', 'meds', 'other'));

-- 3. Add missing symptom fields (if not already added)
ALTER TABLE symptom_entries 
ADD COLUMN IF NOT EXISTS energy SMALLINT CHECK (energy BETWEEN 1 AND 5),
ADD COLUMN IF NOT EXISTS hair_loss SMALLINT CHECK (hair_loss BETWEEN 1 AND 5),
ADD COLUMN IF NOT EXISTS notes TEXT;

-- 4. Ensure duration_hours field exists in tasks table
ALTER TABLE tasks 
ADD COLUMN IF NOT EXISTS duration_hours DECIMAL(3,1);

-- 5. Create avatars storage bucket (if not already created)
INSERT INTO storage.buckets (id, name, public) 
VALUES ('avatars', 'avatars', true)
ON CONFLICT (id) DO NOTHING;

-- 6. Add storage policies for avatars (if not already added)
DO $$
BEGIN
    -- Only create policies if they don't exist
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'objects' 
        AND policyname = 'Avatar images are publicly accessible'
    ) THEN
        CREATE POLICY "Avatar images are publicly accessible" ON storage.objects
        FOR SELECT USING (bucket_id = 'avatars');
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'objects' 
        AND policyname = 'Users can upload their own avatar'
    ) THEN
        CREATE POLICY "Users can upload their own avatar" ON storage.objects
        FOR INSERT WITH CHECK (
          bucket_id = 'avatars' 
          AND auth.uid()::text = (storage.foldername(name))[1]
        );
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'objects' 
        AND policyname = 'Users can update their own avatar'
    ) THEN
        CREATE POLICY "Users can update their own avatar" ON storage.objects
        FOR UPDATE USING (
          bucket_id = 'avatars' 
          AND auth.uid()::text = (storage.foldername(name))[1]
        );
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'objects' 
        AND policyname = 'Users can delete their own avatar'
    ) THEN
        CREATE POLICY "Users can delete their own avatar" ON storage.objects
        FOR DELETE USING (
          bucket_id = 'avatars' 
          AND auth.uid()::text = (storage.foldername(name))[1]
        );
    END IF;
END $$;

-- 7. Ensure all required RLS policies exist for users table
DO $$
BEGIN
    -- User can insert own profile policy
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'users' 
        AND policyname = 'User can insert own profile'
    ) THEN
        CREATE POLICY "User can insert own profile" ON users
        FOR INSERT WITH CHECK (id = auth.uid());
    END IF;

    -- User can update own profile policy
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'users' 
        AND policyname = 'User can update own profile'
    ) THEN
        CREATE POLICY "User can update own profile" ON users
        FOR UPDATE USING (id = auth.uid()) WITH CHECK (id = auth.uid());
    END IF;
END $$;

-- 8. Ensure circles table has proper RLS policies
DO $$
BEGIN
    -- Creator can insert circle policy
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'circles' 
        AND policyname = 'Creator can insert circle'
    ) THEN
        CREATE POLICY "Creator can insert circle" ON circles
        FOR INSERT WITH CHECK (created_by = auth.uid());
    END IF;

    -- Users can view their own circle policy
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'circles' 
        AND policyname = 'Users can view their own circle'
    ) THEN
        CREATE POLICY "Users can view their own circle" ON circles
        FOR SELECT USING (
            id IN (SELECT circle_id FROM users WHERE id = auth.uid())
        );
    END IF;
END $$;

-- 9. Add comments for clarity
COMMENT ON COLUMN users.zelle_id IS 'Patient Zelle ID for receiving donations';
COMMENT ON COLUMN users.zelle_qr_code_url IS 'URL to patient Zelle QR code image stored in Supabase Storage';
COMMENT ON COLUMN tasks.category IS 'Task category for display and filtering purposes';

-- 10. Verify essential tables exist
SELECT 
    'Essential updates completed!' as status,
    (SELECT COUNT(*) FROM information_schema.tables WHERE table_name = 'users') as users_table_exists,
    (SELECT COUNT(*) FROM information_schema.tables WHERE table_name = 'circles') as circles_table_exists,
    (SELECT COUNT(*) FROM information_schema.tables WHERE table_name = 'tasks') as tasks_table_exists;
