-- 1. Grant schema usage and table privileges to Supabase default roles
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;

-- 2. Set default privileges for future tables/sequences
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO anon, authenticated, service_role;

-- 3. Safely recreate RLS policies (dropping first to avoid "already exists" errors)
DROP POLICY IF EXISTS "Users can read all profiles" ON profiles;
CREATE POLICY "Users can read all profiles" ON profiles FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users can read all enrollments" ON enrollments;
CREATE POLICY "Users can read all enrollments" ON enrollments FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow public read access to courses" ON courses;
CREATE POLICY "Allow public read access to courses" ON courses FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow public read access to rooms" ON rooms;
CREATE POLICY "Allow public read access to rooms" ON rooms FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow public read access to schedule_instances" ON schedule_instances;
CREATE POLICY "Allow public read access to schedule_instances" ON schedule_instances FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow read access to reschedule_requests" ON reschedule_requests;
CREATE POLICY "Allow read access to reschedule_requests" ON reschedule_requests FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow read access to notifications" ON notifications;
CREATE POLICY "Allow read access to notifications" ON notifications FOR SELECT USING (true);
