-- Fix for the infinite redirect loop (RLS policies)
CREATE POLICY "Users can read all profiles" ON profiles FOR SELECT USING (true);
CREATE POLICY "Users can read all enrollments" ON enrollments FOR SELECT USING (true);
