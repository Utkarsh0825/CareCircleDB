-- Enhance chemo management with cycle completion tracking
-- Run this in Supabase SQL editor

-- 1. Add completed_cycles field to chemo_treatments table
ALTER TABLE chemo_treatments 
ADD COLUMN IF NOT EXISTS completed_cycles INTEGER DEFAULT 0;

-- 2. Create chemo_cycle_completions table for detailed tracking
CREATE TABLE IF NOT EXISTS chemo_cycle_completions (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    chemo_treatment_id UUID NOT NULL REFERENCES chemo_treatments(id) ON DELETE CASCADE,
    cycle_number INTEGER NOT NULL,
    completed_date DATE NOT NULL,
    notes TEXT,
    side_effects TEXT,
    energy_level SMALLINT CHECK (energy_level BETWEEN 1 AND 5),
    overall_feeling SMALLINT CHECK (overall_feeling BETWEEN 1 AND 5),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(chemo_treatment_id, cycle_number)
);

-- 3. Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_chemo_cycle_completions_treatment_id ON chemo_cycle_completions(chemo_treatment_id);
CREATE INDEX IF NOT EXISTS idx_chemo_cycle_completions_cycle ON chemo_cycle_completions(cycle_number);

-- 4. Enable RLS on the new table
ALTER TABLE chemo_cycle_completions ENABLE ROW LEVEL SECURITY;

-- 5. Create RLS policies for chemo_cycle_completions
CREATE POLICY "Circle members can view cycle completions" ON chemo_cycle_completions
    FOR SELECT USING (
        chemo_treatment_id IN (
            SELECT id FROM chemo_treatments 
            WHERE circle_id IN (
                SELECT circle_id FROM users WHERE id = auth.uid()
            )
        )
    );

CREATE POLICY "Patient can insert cycle completions" ON chemo_cycle_completions
    FOR INSERT WITH CHECK (
        chemo_treatment_id IN (
            SELECT id FROM chemo_treatments 
            WHERE patient_id = auth.uid() AND circle_id IN (
                SELECT circle_id FROM users WHERE id = auth.uid() AND role = 'patient'
            )
        )
    );

CREATE POLICY "Patient can update cycle completions" ON chemo_cycle_completions
    FOR UPDATE USING (
        chemo_treatment_id IN (
            SELECT id FROM chemo_treatments 
            WHERE patient_id = auth.uid()
        )
    ) WITH CHECK (
        chemo_treatment_id IN (
            SELECT id FROM chemo_treatments 
            WHERE patient_id = auth.uid()
        )
    );

CREATE POLICY "Patient can delete cycle completions" ON chemo_cycle_completions
    FOR DELETE USING (
        chemo_treatment_id IN (
            SELECT id FROM chemo_treatments 
            WHERE patient_id = auth.uid()
        )
    );

-- 6. Add delete policy for chemo_treatments
CREATE POLICY "Patient can delete treatments" ON chemo_treatments
    FOR DELETE USING (patient_id = auth.uid());

-- 7. Create function to update completed_cycles count
CREATE OR REPLACE FUNCTION update_completed_cycles_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE chemo_treatments 
        SET completed_cycles = (
            SELECT COUNT(*) FROM chemo_cycle_completions 
            WHERE chemo_treatment_id = NEW.chemo_treatment_id
        )
        WHERE id = NEW.chemo_treatment_id;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE chemo_treatments 
        SET completed_cycles = (
            SELECT COUNT(*) FROM chemo_cycle_completions 
            WHERE chemo_treatment_id = OLD.chemo_treatment_id
        )
        WHERE id = OLD.chemo_treatment_id;
    END IF;
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- 8. Create trigger to update completed_cycles count
DROP TRIGGER IF EXISTS update_completed_cycles_trigger ON chemo_cycle_completions;
CREATE TRIGGER update_completed_cycles_trigger
    AFTER INSERT OR DELETE ON chemo_cycle_completions
    FOR EACH ROW
    EXECUTE FUNCTION update_completed_cycles_count();

-- 9. Verify the setup
SELECT 
    'Enhanced chemo management setup completed!' as status,
    (SELECT COUNT(*) FROM information_schema.tables WHERE table_name = 'chemo_cycle_completions') as cycle_completions_table_exists,
    (SELECT COUNT(*) FROM information_schema.columns WHERE table_name = 'chemo_treatments' AND column_name = 'completed_cycles') as completed_cycles_column_exists;
