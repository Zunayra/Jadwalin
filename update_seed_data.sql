-- 1. Rename existing rooms to match screenshot
UPDATE rooms SET name = 'Lambda 107' WHERE id = 'e0000000-0000-0000-0000-000000000213';
UPDATE rooms SET name = 'Delta 1.03' WHERE id = 'e0000000-0000-0000-0000-000000000214';
UPDATE rooms SET name = 'Lambda 201' WHERE id = 'e0000000-0000-0000-0000-000000000302';
UPDATE rooms SET name = 'Delta 1.04' WHERE id = 'e0000000-0000-0000-0000-000000000308';
UPDATE rooms SET name = 'Epsilon 308' WHERE id = 'e0000000-0000-0000-0000-000000000301';
UPDATE rooms SET name = 'Labkom 1' WHERE id = 'e0000000-0000-0000-0000-000000000313';
UPDATE rooms SET name = 'Lambda 207' WHERE id = 'e0000000-0000-0000-0000-000000000311';
UPDATE rooms SET name = 'Epsilon 309' WHERE id = 'e0000000-0000-0000-0000-000000000309';

-- Insert Epsilon 310 if it doesn't exist
INSERT INTO rooms (id, name, capacity) VALUES 
('e0000000-0000-0000-0000-000000000310', 'Epsilon 310', 40)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name;

-- 2. Rename course to match screenshot
UPDATE courses SET name = 'Pengambilan Keputusan dan Pemecahan Masalah' WHERE code = 'B10E.3106';

-- 3. Set Teknologi Finansial A to 'cancelled' so it shows up in Red
UPDATE schedule_instances SET status = 'cancelled' WHERE id = 'f0000000-0000-0000-0000-000000000001';

-- 4. Seed other schedule instances (Groups A, B, C)
-- Using the Dosen UUID found in profiles
DO $$
DECLARE
  v_dosen_id UUID;
BEGIN
  -- Fetch the dosen't id dynamically
  SELECT id INTO v_dosen_id FROM profiles WHERE role = 'dosen' LIMIT 1;
  
  IF v_dosen_id IS NOT NULL THEN
    -- Teknologi Finansial C
    INSERT INTO schedule_instances (id, course_id, room_id, dosen_id, day, start_time, end_time, class_group, status) VALUES
    ('f0000000-0000-0000-0000-000000000101', 'c0000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000214', v_dosen_id, 'Senin', '07:30', '10:00', 'C', 'active')
    ON CONFLICT (id) DO NOTHING;

    -- Pengambilan Keputusan dan Pemecahan Masalah B
    INSERT INTO schedule_instances (id, course_id, room_id, dosen_id, day, start_time, end_time, class_group, status) VALUES
    ('f0000000-0000-0000-0000-000000000102', 'c0000000-0000-0000-0000-000000000006', 'e0000000-0000-0000-0000-000000000302', v_dosen_id, 'Senin', '07:30', '10:00', 'B', 'active')
    ON CONFLICT (id) DO NOTHING;

    -- Pengembangan Web A
    INSERT INTO schedule_instances (id, course_id, room_id, dosen_id, day, start_time, end_time, class_group, status) VALUES
    ('f0000000-0000-0000-0000-000000000103', 'c0000000-0000-0000-0000-000000000002', 'e0000000-0000-0000-0000-000000000302', v_dosen_id, 'Senin', '13:30', '16:00', 'A', 'active')
    ON CONFLICT (id) DO NOTHING;

    -- Pengembangan Web C
    INSERT INTO schedule_instances (id, course_id, room_id, dosen_id, day, start_time, end_time, class_group, status) VALUES
    ('f0000000-0000-0000-0000-000000000104', 'c0000000-0000-0000-0000-000000000002', 'e0000000-0000-0000-0000-000000000308', v_dosen_id, 'Senin', '13:30', '16:00', 'C', 'active')
    ON CONFLICT (id) DO NOTHING;

    -- Mengelola Organisasi Digital B
    INSERT INTO schedule_instances (id, course_id, room_id, dosen_id, day, start_time, end_time, class_group, status) VALUES
    ('f0000000-0000-0000-0000-000000000105', 'c0000000-0000-0000-0000-000000000003', 'e0000000-0000-0000-0000-000000000302', v_dosen_id, 'Selasa', '10:30', '13:00', 'B', 'active')
    ON CONFLICT (id) DO NOTHING;

    -- Mengelola Organisasi Digital C
    INSERT INTO schedule_instances (id, course_id, room_id, dosen_id, day, start_time, end_time, class_group, status) VALUES
    ('f0000000-0000-0000-0000-000000000106', 'c0000000-0000-0000-0000-000000000003', 'e0000000-0000-0000-0000-000000000214', v_dosen_id, 'Selasa', '10:30', '13:00', 'C', 'active')
    ON CONFLICT (id) DO NOTHING;

    -- Penilaian Bisnis C
    INSERT INTO schedule_instances (id, course_id, room_id, dosen_id, day, start_time, end_time, class_group, status) VALUES
    ('f0000000-0000-0000-0000-000000000107', 'c0000000-0000-0000-0000-000000000004', 'e0000000-0000-0000-0000-000000000308', v_dosen_id, 'Selasa', '13:30', '16:00', 'C', 'active')
    ON CONFLICT (id) DO NOTHING;

    -- Manajemen Media Sosial C
    INSERT INTO schedule_instances (id, course_id, room_id, dosen_id, day, start_time, end_time, class_group, status) VALUES
    ('f0000000-0000-0000-0000-000000000108', 'c0000000-0000-0000-0000-000000000005', 'e0000000-0000-0000-0000-000000000310', v_dosen_id, 'Rabu', '10:30', '13:00', 'C', 'active')
    ON CONFLICT (id) DO NOTHING;

    -- Pengambilan Keputusan dan Pemecahan Masalah C
    INSERT INTO schedule_instances (id, course_id, room_id, dosen_id, day, start_time, end_time, class_group, status) VALUES
    ('f0000000-0000-0000-0000-000000000109', 'c0000000-0000-0000-0000-000000000006', 'e0000000-0000-0000-0000-000000000309', v_dosen_id, 'Rabu', '13:30', '16:00', 'C', 'active')
    ON CONFLICT (id) DO NOTHING;

    -- Analitik Bisnis A
    INSERT INTO schedule_instances (id, course_id, room_id, dosen_id, day, start_time, end_time, class_group, status) VALUES
    ('f0000000-0000-0000-0000-000000000110', 'c0000000-0000-0000-0000-000000000007', 'e0000000-0000-0000-0000-000000000213', v_dosen_id, 'Kamis', '13:30', '16:00', 'A', 'active')
    ON CONFLICT (id) DO NOTHING;

    -- Analitik Bisnis C
    INSERT INTO schedule_instances (id, course_id, room_id, dosen_id, day, start_time, end_time, class_group, status) VALUES
    ('f0000000-0000-0000-0000-000000000111', 'c0000000-0000-0000-0000-000000000007', 'e0000000-0000-0000-0000-000000000214', v_dosen_id, 'Kamis', '13:30', '16:00', 'C', 'active')
    ON CONFLICT (id) DO NOTHING;

    -- Desain Antar Muka B
    INSERT INTO schedule_instances (id, course_id, room_id, dosen_id, day, start_time, end_time, class_group, status) VALUES
    ('f0000000-0000-0000-0000-000000000112', 'c0000000-0000-0000-0000-000000000008', 'e0000000-0000-0000-0000-000000000301', v_dosen_id, 'Jumat', '09:40', '11:40', 'B', 'active')
    ON CONFLICT (id) DO NOTHING;
  END IF;
END $$;
