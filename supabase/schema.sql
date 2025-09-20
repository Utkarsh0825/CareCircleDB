-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create custom types
CREATE TYPE user_role AS ENUM ('patient', 'caregiver');
CREATE TYPE task_frequency AS ENUM ('daily', 'weekly', 'monthly', 'once');
CREATE TYPE task_status AS ENUM ('active', 'completed', 'cancelled');
CREATE TYPE claim_status AS ENUM ('claimed', 'completed', 'cancelled');
CREATE TYPE message_type AS ENUM ('text', 'update', 'alert');
CREATE TYPE update_type AS ENUM ('mood', 'chemo', 'general');
CREATE TYPE mood_status AS ENUM ('great', 'good', 'okay', 'tough', 'bad');
CREATE TYPE treatment_status AS ENUM ('active', 'completed', 'paused');
CREATE TYPE notification_type AS ENUM ('bad_day_alert', 'task_claim', 'slot_reopening', 'gift_received');
CREATE TYPE notification_status AS ENUM ('pending', 'sent', 'failed');

-- Create circles table
CREATE TABLE circles (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    invite_code VARCHAR(8) UNIQUE NOT NULL,
    created_by UUID NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    max_members INTEGER DEFAULT 50,
    is_active BOOLEAN DEFAULT true
);

-- Enforce fixed 8-char invite codes
ALTER TABLE circles
  ADD CONSTRAINT invite_code_length CHECK (char_length(invite_code) = 8);

-- Create users table
CREATE TABLE users (
    id UUID PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    display_name VARCHAR(255) NOT NULL,
    avatar_url TEXT,
    role user_role NOT NULL,
    circle_id UUID REFERENCES circles(id) ON DELETE SET NULL,
    joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    is_active BOOLEAN DEFAULT true,
    email_opt_in BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create tasks table
CREATE TABLE tasks (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    circle_id UUID NOT NULL REFERENCES circles(id) ON DELETE CASCADE,
    created_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    task_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    frequency task_frequency DEFAULT 'once',
    location VARCHAR(255),
    max_slots INTEGER DEFAULT 1,
    claimed_slots INTEGER DEFAULT 0,
    status task_status DEFAULT 'active',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create task_claims table
CREATE TABLE task_claims (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    claimed_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    claimed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    status claim_status DEFAULT 'claimed',
    notes TEXT
);

-- Create chat_messages table
CREATE TABLE chat_messages (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    circle_id UUID NOT NULL REFERENCES circles(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    message TEXT NOT NULL,
    message_type message_type DEFAULT 'text',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create patient_updates table
CREATE TABLE patient_updates (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    circle_id UUID NOT NULL REFERENCES circles(id) ON DELETE CASCADE,
    patient_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    update_type update_type NOT NULL,
    mood_status mood_status,
    message TEXT NOT NULL,
    is_alert BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Mood entries table (emoji scale logs, quick taps)
CREATE TABLE mood_entries (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    circle_id UUID NOT NULL REFERENCES circles(id) ON DELETE CASCADE,
    patient_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status mood_status NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Symptom tracker per-day entry
CREATE TABLE symptom_entries (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    circle_id UUID NOT NULL REFERENCES circles(id) ON DELETE CASCADE,
    patient_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    entry_date DATE NOT NULL,
    nausea SMALLINT CHECK (nausea BETWEEN 1 AND 5),
    fatigue SMALLINT CHECK (fatigue BETWEEN 1 AND 5),
    pain SMALLINT CHECK (pain BETWEEN 1 AND 5),
    appetite SMALLINT CHECK (appetite BETWEEN 1 AND 5),
    sleep SMALLINT CHECK (sleep BETWEEN 1 AND 5),
    mood SMALLINT CHECK (mood BETWEEN 1 AND 5),
    energy SMALLINT CHECK (energy BETWEEN 1 AND 5),
    hair_loss SMALLINT CHECK (hair_loss BETWEEN 1 AND 5),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE (patient_id, entry_date)
);

-- Create chemo_treatments table
CREATE TABLE chemo_treatments (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    circle_id UUID NOT NULL REFERENCES circles(id) ON DELETE CASCADE,
    patient_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    start_date DATE NOT NULL,
    cycle_length_days INTEGER DEFAULT 21,
    total_cycles INTEGER NOT NULL,
    current_cycle INTEGER DEFAULT 1,
    treatment_dates JSONB,
    status treatment_status DEFAULT 'active',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create gifts table
CREATE TABLE gifts (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    circle_id UUID NOT NULL REFERENCES circles(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    amount DECIMAL(10,2) NOT NULL,
    message TEXT,
    zelle_qr_code TEXT,
    zelle_id VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create email_notifications table
CREATE TABLE email_notifications (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    notification_type notification_type NOT NULL,
    subject VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    sent_at TIMESTAMP WITH TIME ZONE,
    status notification_status DEFAULT 'pending'
);

-- Create indexes for better performance
CREATE INDEX idx_users_circle_id ON users(circle_id);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_tasks_circle_id ON tasks(circle_id);
CREATE INDEX idx_tasks_date ON tasks(task_date);
CREATE INDEX idx_task_claims_task_id ON task_claims(task_id);
CREATE INDEX idx_chat_messages_circle_id ON chat_messages(circle_id);
CREATE INDEX idx_patient_updates_circle_id ON patient_updates(circle_id);
CREATE INDEX idx_mood_entries_circle_id ON mood_entries(circle_id);
CREATE INDEX idx_symptom_entries_patient_date ON symptom_entries(patient_id, entry_date);
CREATE INDEX idx_chemo_treatments_circle_id ON chemo_treatments(circle_id);
CREATE INDEX idx_gifts_circle_id ON gifts(circle_id);

-- Create functions for updating timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updating timestamps
CREATE TRIGGER update_circles_updated_at BEFORE UPDATE ON circles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_tasks_updated_at BEFORE UPDATE ON tasks
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_chat_messages_updated_at BEFORE UPDATE ON chat_messages
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_patient_updates_updated_at BEFORE UPDATE ON patient_updates
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_chemo_treatments_updated_at BEFORE UPDATE ON chemo_treatments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create function to enforce 50-member limit
CREATE OR REPLACE FUNCTION check_circle_member_limit()
RETURNS TRIGGER AS $$
BEGIN
    IF (SELECT COUNT(*) FROM users WHERE circle_id = NEW.circle_id AND is_active = true) >= 50 THEN
        RAISE EXCEPTION 'Circle has reached maximum member limit of 50';
    END IF;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger to enforce member limit
CREATE TRIGGER check_circle_member_limit_trigger
    BEFORE INSERT ON users
    FOR EACH ROW
    WHEN (NEW.circle_id IS NOT NULL)
    EXECUTE FUNCTION check_circle_member_limit();

-- Create function to prevent multiple circles per patient
CREATE OR REPLACE FUNCTION check_patient_circle_limit()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.role = 'patient' AND NEW.circle_id IS NOT NULL THEN
        IF EXISTS (SELECT 1 FROM users WHERE id != NEW.id AND role = 'patient' AND circle_id IS NOT NULL) THEN
            RAISE EXCEPTION 'A patient can only create one circle';
        END IF;
    END IF;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger to prevent multiple circles per patient
CREATE TRIGGER check_patient_circle_limit_trigger
    BEFORE INSERT OR UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION check_patient_circle_limit();

-- Create function to update claimed_slots when task is claimed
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

-- Create trigger to update claimed_slots
CREATE TRIGGER update_task_claimed_slots_trigger
    AFTER INSERT OR UPDATE OR DELETE ON task_claims
    FOR EACH ROW
    EXECUTE FUNCTION update_task_claimed_slots();

-- Enable Row Level Security (RLS)
ALTER TABLE circles ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE patient_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE chemo_treatments ENABLE ROW LEVEL SECURITY;
ALTER TABLE gifts ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE mood_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE symptom_entries ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
-- Circles: Users can only see circles they belong to
CREATE POLICY "Users can view their own circle" ON circles
    FOR SELECT USING (
        id IN (SELECT circle_id FROM users WHERE id = auth.uid())
    );

-- Users: Users can see other users in their circle
CREATE POLICY "Users can view circle members" ON users
    FOR SELECT USING (
        circle_id IN (SELECT circle_id FROM users WHERE id = auth.uid())
    );

-- Tasks: Users can see tasks in their circle
CREATE POLICY "Users can view circle tasks" ON tasks
    FOR SELECT USING (
        circle_id IN (SELECT circle_id FROM users WHERE id = auth.uid())
    );

-- Task Claims: Users can see claims in their circle
CREATE POLICY "Users can view circle task claims" ON task_claims
    FOR SELECT USING (
        task_id IN (SELECT id FROM tasks WHERE circle_id IN (SELECT circle_id FROM users WHERE id = auth.uid()))
    );

-- Chat Messages: Users can see messages in their circle
CREATE POLICY "Users can view circle messages" ON chat_messages
    FOR SELECT USING (
        circle_id IN (SELECT circle_id FROM users WHERE id = auth.uid())
    );

-- Patient Updates: Users can see updates in their circle
CREATE POLICY "Users can view circle updates" ON patient_updates
    FOR SELECT USING (
        circle_id IN (SELECT circle_id FROM users WHERE id = auth.uid())
    );

-- Mood entries: circle members can read
CREATE POLICY "Users can view circle mood entries" ON mood_entries
    FOR SELECT USING (
        circle_id IN (SELECT circle_id FROM users WHERE id = auth.uid())
    );

-- Symptom entries: circle members can read
CREATE POLICY "Users can view circle symptom entries" ON symptom_entries
    FOR SELECT USING (
        circle_id IN (SELECT circle_id FROM users WHERE id = auth.uid())
    );

-- Chemo Treatments: Users can see treatments in their circle
CREATE POLICY "Users can view circle treatments" ON chemo_treatments
    FOR SELECT USING (
        circle_id IN (SELECT circle_id FROM users WHERE id = auth.uid())
    );

-- Gifts: Users can see gifts in their circle
CREATE POLICY "Users can view circle gifts" ON gifts
    FOR SELECT USING (
        circle_id IN (SELECT circle_id FROM users WHERE id = auth.uid())
    );

-- Email Notifications: Users can only see their own notifications
CREATE POLICY "Users can view own notifications" ON email_notifications
    FOR SELECT USING (user_id = auth.uid());

-- WRITE POLICIES --------------------------------------------------------

-- Circles: only creator can insert/update their circle
CREATE POLICY "Creator can insert circle" ON circles
    FOR INSERT WITH CHECK (created_by = auth.uid());

CREATE POLICY "Creator can update circle" ON circles
    FOR UPDATE USING (created_by = auth.uid()) WITH CHECK (created_by = auth.uid());

-- Users: self-serve profile create/update
CREATE POLICY "User can insert own profile" ON users
    FOR INSERT WITH CHECK (id = auth.uid());

CREATE POLICY "User can update own profile" ON users
    FOR UPDATE USING (id = auth.uid()) WITH CHECK (id = auth.uid());

-- Tasks: patient (circle owner) can create/update/delete tasks
CREATE POLICY "Patient can insert tasks" ON tasks
    FOR INSERT WITH CHECK (
        created_by = auth.uid() AND circle_id IN (
            SELECT circle_id FROM users WHERE id = auth.uid() AND role = 'patient'
        )
    );

CREATE POLICY "Patient can update tasks" ON tasks
    FOR UPDATE USING (created_by = auth.uid()) WITH CHECK (created_by = auth.uid());

CREATE POLICY "Patient can delete tasks" ON tasks
    FOR DELETE USING (created_by = auth.uid());

-- Task claims: caregivers can claim/update their claims in same circle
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

-- Chat: any member can send messages in their circle
CREATE POLICY "Member can insert message" ON chat_messages
    FOR INSERT WITH CHECK (
        sender_id = auth.uid() AND circle_id IN (
            SELECT circle_id FROM users WHERE id = auth.uid()
        )
    );

CREATE POLICY "Sender can update/delete message" ON chat_messages
    FOR UPDATE USING (sender_id = auth.uid()) WITH CHECK (sender_id = auth.uid());

CREATE POLICY "Sender can delete message" ON chat_messages
    FOR DELETE USING (sender_id = auth.uid());

-- Patient updates: only patient can create
CREATE POLICY "Patient can insert updates" ON patient_updates
    FOR INSERT WITH CHECK (
        patient_id = auth.uid() AND circle_id IN (
            SELECT circle_id FROM users WHERE id = auth.uid() AND role = 'patient'
        )
    );

-- Chemo treatments: only patient can insert/update
CREATE POLICY "Patient can insert treatments" ON chemo_treatments
    FOR INSERT WITH CHECK (
        patient_id = auth.uid() AND circle_id IN (
            SELECT circle_id FROM users WHERE id = auth.uid() AND role = 'patient'
        )
    );

CREATE POLICY "Patient can update treatments" ON chemo_treatments
    FOR UPDATE USING (patient_id = auth.uid()) WITH CHECK (patient_id = auth.uid());

CREATE POLICY "Circle members can view treatments" ON chemo_treatments
    FOR SELECT USING (
        circle_id IN (
            SELECT circle_id FROM users WHERE id = auth.uid()
        )
    );

-- Gifts: any member can record a gift pledge for their circle
CREATE POLICY "Member can insert gifts" ON gifts
    FOR INSERT WITH CHECK (
        sender_id = auth.uid() AND circle_id IN (
            SELECT circle_id FROM users WHERE id = auth.uid()
        )
    );

-- Mood entries: only patient can insert
CREATE POLICY "Patient can insert mood entries" ON mood_entries
    FOR INSERT WITH CHECK (
        patient_id = auth.uid() AND circle_id IN (
            SELECT circle_id FROM users WHERE id = auth.uid() AND role = 'patient'
        )
    );

-- Symptom entries: only patient can insert/update their own day entry
CREATE POLICY "Patient can insert symptom entries" ON symptom_entries
    FOR INSERT WITH CHECK (
        patient_id = auth.uid() AND circle_id IN (
            SELECT circle_id FROM users WHERE id = auth.uid() AND role = 'patient'
        )
    );

CREATE POLICY "Patient can update symptom entries" ON symptom_entries
    FOR UPDATE USING (patient_id = auth.uid()) WITH CHECK (patient_id = auth.uid());

-- Email notifications inserts allowed only for service role
CREATE POLICY "Service role can insert notifications" ON email_notifications
    FOR INSERT WITH CHECK (auth.role() = 'service_role');

