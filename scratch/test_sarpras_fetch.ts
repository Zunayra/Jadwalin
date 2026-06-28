import { createClient } from '@supabase/supabase-js';
import fs from 'fs';

const envFile = fs.readFileSync('.env.local', 'utf8');
const envVars = envFile.split('\n').reduce((acc: any, line: string) => {
  const [key, val] = line.split('=');
  if (key && val) acc[key.trim()] = val.trim();
  return acc;
}, {});

const supabase = createClient(envVars['NEXT_PUBLIC_SUPABASE_URL'], envVars['NEXT_PUBLIC_SUPABASE_ANON_KEY']);

async function test() {
  console.log("Authenticating as sarpras...");
  const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
    email: 'sarpras@unpad.ac.id',
    password: 'password123'
  });
  if (authError) {
    console.error("Auth failed", authError);
    return;
  }
  
  console.log("Logged in:", authData.user.id);
  
  // 1. Fetch old schedule from reschedule_requests
  const { data: reqs, error: reqErr } = await supabase.from('reschedule_requests').select('*');
  console.log("Requests:", reqs);
  
  if (reqs && reqs.length > 0) {
    const old_schedule_id = reqs[0].old_schedule_id;
    console.log("Old Schedule ID:", old_schedule_id);
    
    // 2. Try fetching enrollments
    const { data: enrolls, error: enrErr } = await supabase.from('enrollments').select('*').eq('schedule_instance_id', old_schedule_id);
    console.log("Enrollments fetched by Sarpras:", enrolls, "Error:", enrErr);
  }
}

test();
