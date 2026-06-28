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
  const { data: user } = await supabaseAdmin.auth.admin.getUserById('5936b2c7-9c83-4eea-9da0-1ed9c2c52a0e'); // Andi id
  const { data: reqError } = await supabaseAdmin
    .from('reschedule_requests')
    .select('*')
    .eq('dosen_id', '5936b2c7-9c83-4eea-9da0-1ed9c2c52a0e')
    .eq('status', 'pending');
  console.log("Pending requests for Andi:", reqError);
}

test();
