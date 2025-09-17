-- Sample data for testing Care Circle application

-- Insert sample circle
INSERT INTO circles (id, name, invite_code, created_by, max_members) VALUES
('550e8400-e29b-41d4-a716-446655440000', 'Care Circle', 'CARE-1234', '550e8400-e29b-41d4-a716-446655440001', 50);

-- Insert sample users (patient and caregivers)
INSERT INTO users (id, email, display_name, role, circle_id, joined_at) VALUES
-- Patient (Sarah Johnson)
('550e8400-e29b-41d4-a716-446655440001', 'sarah@example.com', 'Sarah Johnson', 'patient', '550e8400-e29b-41d4-a716-446655440000', '2025-09-01 10:00:00+00'),
-- Caregivers
('550e8400-e29b-41d4-a716-446655440002', 'linda@example.com', 'Linda Johnson', 'caregiver', '550e8400-e29b-41d4-a716-446655440000', '2025-09-01 11:00:00+00'),
('550e8400-e29b-41d4-a716-446655440003', 'emma@example.com', 'Emma Wilson', 'caregiver', '550e8400-e29b-41d4-a716-446655440000', '2025-09-01 12:00:00+00'),
('550e8400-e29b-41d4-a716-446655440004', 'michael@example.com', 'Michael Chen', 'caregiver', '550e8400-e29b-41d4-a716-446655440000', '2025-09-01 13:00:00+00'),
('550e8400-e29b-41d4-a716-446655440005', 'utkarsh@example.com', 'Utkarsh Yadav', 'caregiver', '550e8400-e29b-41d4-a716-446655440000', '2025-09-01 14:00:00+00');

-- Insert sample tasks
INSERT INTO tasks (id, circle_id, created_by, title, description, task_date, start_time, end_time, frequency, location, max_slots) VALUES
-- Daily tasks for September 16, 2025
('660e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440001', 'Take morning medication', 'Take prescribed medication with breakfast', '2025-09-16', '08:00:00', '08:30:00', 'daily', 'Home', 1),
('660e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440001', 'Dog walk', 'Walk Buddy for 20-30 minutes around the neighborhood', '2025-09-16', '07:00:00', '07:30:00', 'daily', 'Neighborhood', 1),
('660e8400-e29b-41d4-a716-446655440003', '550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440001', 'Evening medication', 'Take evening medication with dinner', '2025-09-16', '18:30:00', '19:00:00', 'daily', 'Home', 1),
('660e8400-e29b-41d4-a716-446655440004', '550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440001', 'Grocery shopping', 'Pick up weekly groceries and essentials', '2025-09-16', '14:00:00', '15:30:00', 'weekly', 'Local Market', 2),
-- Tasks for other days
('660e8400-e29b-41d4-a716-446655440005', '550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440001', 'Doctor appointment', 'Transportation to oncology appointment', '2025-09-18', '10:00:00', '12:00:00', 'once', 'City Hospital', 1),
('660e8400-e29b-41d4-a716-446655440006', '550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440001', 'Meal preparation', 'Prepare healthy meals for the week', '2025-09-20', '16:00:00', '18:00:00', 'weekly', 'Home', 1);

-- Insert sample task claims
INSERT INTO task_claims (id, task_id, claimed_by, claimed_at, status) VALUES
('770e8400-e29b-41d4-a716-446655440001', '660e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440002', '2025-09-15 20:00:00+00', 'claimed'),
('770e8400-e29b-41d4-a716-446655440002', '660e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440003', '2025-09-15 20:30:00+00', 'claimed'),
('770e8400-e29b-41d4-a716-446655440003', '660e8400-e29b-41d4-a716-446655440003', '550e8400-e29b-41d4-a716-446655440004', '2025-09-15 21:00:00+00', 'claimed');

-- Insert sample chat messages
INSERT INTO chat_messages (id, circle_id, sender_id, message, message_type, created_at) VALUES
('880e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440002', 'Hi Sarah! How are you feeling today? 💕', 'text', '2025-09-07 12:02:00+00'),
('880e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440001', 'Hi Linda! Feeling a bit tired but doing okay. Thanks for checking in! 😊', 'text', '2025-09-07 13:02:00+00'),
('880e8400-e29b-41d4-a716-446655440003', '550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440003', 'Sending lots of love and positive vibes your way! ❤️', 'text', '2025-09-07 13:32:00+00'),
('880e8400-e29b-41d4-a716-446655440004', '550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440001', 'Feeling a bit tired today but managing okay. Thank you everyone for your support.', 'update', '2025-09-07 14:02:00+00');

-- Insert sample patient updates
INSERT INTO patient_updates (id, circle_id, patient_id, update_type, mood_status, message, is_alert, created_at) VALUES
('990e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440001', 'mood', 'okay', 'Feeling a bit tired today but managing okay. Thank you everyone for your support.', false, '2025-09-07 14:02:00+00'),
('990e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440001', 'chemo', 'good', 'Completed my second cycle today. Side effects are manageable so far.', false, '2025-09-05 16:30:00+00'),
('990e8400-e29b-41d4-a716-446655440003', '550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440001', 'mood', 'tough', 'Having a really difficult day today. The fatigue is overwhelming.', true, '2025-09-03 11:15:00+00');

-- Insert sample chemo treatment
INSERT INTO chemo_treatments (id, circle_id, patient_id, start_date, cycle_length_days, total_cycles, current_cycle, treatment_dates, status) VALUES
('aa0e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440001', '2025-09-01', 21, 6, 2, 
'["2025-09-01", "2025-09-22", "2025-10-13", "2025-11-03", "2025-11-24", "2025-12-15"]'::jsonb, 'active');

-- Insert sample gifts
INSERT INTO gifts (id, circle_id, sender_id, amount, message, zelle_qr_code, zelle_id, created_at) VALUES
('bb0e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440002', 50.00, 'Sending love and support! 💕', 'zelle_qr_sarah_johnson', 'sarah.johnson@zelle.com', '2025-09-06 15:30:00+00'),
('bb0e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440003', 25.00, 'Hope this helps with anything you need!', 'zelle_qr_sarah_johnson', 'sarah.johnson@zelle.com', '2025-09-05 10:15:00+00');

-- Insert sample email notifications
INSERT INTO email_notifications (id, user_id, notification_type, subject, content, status, sent_at) VALUES
('cc0e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440002', 'bad_day_alert', 'Sarah needs extra support today', 'Sarah is having a tough day and could use extra support from the circle.', 'sent', '2025-09-03 11:20:00+00'),
('cc0e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440003', 'task_claim', 'Task claim confirmation', 'You have successfully claimed the "Dog walk" task for September 16th.', 'sent', '2025-09-15 20:35:00+00'),
('cc0e8400-e29b-41d4-a716-446655440003', '550e8400-e29b-41d4-a716-446655440004', 'gift_received', 'Gift received notification', 'You received a gift of $25.00 from Emma Wilson with the message: "Hope this helps with anything you need!"', 'sent', '2025-09-05 10:20:00+00');
