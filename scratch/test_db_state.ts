import { createClient } from '@supabase/supabase-js';
import fs from 'fs';

const envFile = fs.readFileSync('.env.local', 'utf8');
const envVars = envFile.split('\n').reduce((acc: any, line: string) => {
  const [key, val] = line.split('=');
  if (key && val) acc[key.trim()] = val.trim();
  return acc;
}, {});

// Using service role key to bypass RLS
const supabase = createClient(envVars['NEXT_PUBLIC_SUPABASE_URL'], envVars['SUPABASE_SERVICE_ROLE_KEY'] || envVars['NEXT_PUBLIC_SUPABASE_ANON_KEY']);

async function checkDb() {
  const { data: schedules } = await supabase.from('schedule_instances').select('*');
  console.log("All Schedule Instances:");
  console.table(schedules.map((s: any) => ({id: s.id, day: s.day, status: s.status, class_group: s.class_group})));

  const { data: enrolls } = await supabase.from('enrollments').select('*');
  console.log("All Enrollments:");
  console.table(enrolls);
  
  const { data: notifs } = await supabase.from('notifications').select('*');
  console.log("All Notifications:");
  console.table(notifs);
}

checkDb();
