import { createClient } from '@supabase/supabase-js';
import fs from 'fs';

const envFile = fs.readFileSync('.env.local', 'utf8');
const envVars = envFile.split('\n').reduce((acc: any, line: string) => {
  const [key, val] = line.split('=');
  if (key && val) acc[key.trim()] = val.trim();
  return acc;
}, {});

const supabaseAdmin = createClient(envVars['NEXT_PUBLIC_SUPABASE_URL'], envVars['SUPABASE_SERVICE_ROLE_KEY'] || envVars['NEXT_PUBLIC_SUPABASE_ANON_KEY']);

async function check() {
  const { data: notifs } = await supabaseAdmin.from('notifications').select('*');
  console.log("All notifications in DB:", notifs?.length, notifs);
  
  const { data: reqs } = await supabaseAdmin.from('reschedule_requests').select('*').order('created_at', { ascending: false }).limit(3);
  console.log("Recent requests:", reqs);
}

check();
