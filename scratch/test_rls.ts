import { createClient } from '@supabase/supabase-js';
import fs from 'fs';

const envFile = fs.readFileSync('.env.local', 'utf8');
const envVars = envFile.split('\n').reduce((acc: any, line: string) => {
  const [key, val] = line.split('=');
  if (key && val) acc[key.trim()] = val.trim();
  return acc;
}, {});

const supabaseAdmin = createClient(envVars['NEXT_PUBLIC_SUPABASE_URL'], envVars['SUPABASE_SERVICE_ROLE_KEY'] || envVars['NEXT_PUBLIC_SUPABASE_ANON_KEY']);

async function test() {
  const { data: allEnrolls, error: err1 } = await supabaseAdmin.from('enrollments').select('*, schedule_instances(day, class_group, status)');
  console.log("Enrollments:", JSON.stringify(allEnrolls, null, 2));
}

test();
