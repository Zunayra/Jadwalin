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
  const { data: enrolls } = await supabaseAdmin.from('enrollments').select('*').eq('user_id', '033f5175-821d-4133-b472-cb124365358b');
  console.log("Zunaira Enrollments:", enrolls?.length);
  const { data: notifs } = await supabaseAdmin.from('notifications').select('*');
  console.log("Notifs:", notifs);
}

test();
