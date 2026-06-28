import { createClient } from '@supabase/supabase-js';
import fs from 'fs';

const envFile = fs.readFileSync('.env.local', 'utf8');
const envVars = envFile.split('\n').reduce((acc: any, line: string) => {
  const [key, val] = line.split('=');
  if (key && val) acc[key.trim()] = val.trim();
  return acc;
}, {});

const supabaseAdmin = createClient(envVars['NEXT_PUBLIC_SUPABASE_URL'], envVars['SUPABASE_SERVICE_ROLE_KEY'] || envVars['NEXT_PUBLIC_SUPABASE_ANON_KEY']);

async function getEnrolledClasses() {
  const { data: enrollments } = await supabaseAdmin
    .from('enrollments')
    .select(`
      schedule_instances (
        id, day, start_time, end_time, class_group, status, courses(name)
      )
    `)
    .eq('user_id', '033f5175-821d-4133-b472-cb124365358b');
    
  if (enrollments) {
    const activeClasses = enrollments
      .map((e: any) => e.schedule_instances)
      .filter((s: any) => s.status === 'active');
      
    activeClasses.forEach((c: any) => {
      console.log(`${c.day} ${c.start_time.slice(0,5)}-${c.end_time.slice(0,5)}: ${c.courses?.name || 'Unknown Course'} (Kelas ${c.class_group})`);
    });
  }
}

getEnrolledClasses();
