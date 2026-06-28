import { createClient } from '@supabase/supabase-js';
import fs from 'fs';

const envFile = fs.readFileSync('.env.local', 'utf8');
const envVars = envFile.split('\n').reduce((acc: any, line: string) => {
  const [key, val] = line.split('=');
  if (key && val) acc[key.trim()] = val.trim();
  return acc;
}, {});

const supabase = createClient(envVars['NEXT_PUBLIC_SUPABASE_URL'], envVars['NEXT_PUBLIC_SUPABASE_ANON_KEY']);

async function testInsert() {
  const { data: authData, error: authErr } = await supabase.auth.signInWithPassword({
    email: 'sarpras@unpad.ac.id',
    password: 'password123'
  });
  if (authErr) {
    console.error("Login failed:", authErr);
    return;
  }
  
  console.log("Logged in as Sarpras:", authData.user.id);
  
  const { data, error } = await supabase.from('notifications').insert({
    user_id: '033f5175-821d-4133-b472-cb124365358b', // Zunaira
    title: 'Test Notification',
    message: 'Testing insert policy.',
    is_read: false
  });
  
  console.log("Insert result:", error || 'Success');
}

testInsert();
