const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');

const envFile = fs.readFileSync('.env.local', 'utf8');
const envVars = envFile.split('\n').reduce((acc, line) => {
  const [key, val] = line.split('=');
  if (key && val) acc[key.trim()] = val.trim();
  return acc;
}, {});

const supabaseUrl = envVars.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = envVars.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function run() {
  const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
    email: 'andi@unpad.ac.id',
    password: 'password123'
  });
  
  if (authError) {
    console.error('Auth error:', authError.message);
    return;
  }
  
  const projectId = new URL(supabaseUrl).hostname.split('.')[0];
  const cookieName = `sb-${projectId}-auth-token`;
  
  const sessionData = authData.session;
  const cookieValue = JSON.stringify([sessionData.access_token, sessionData.refresh_token, null, null, null]);
  
  try {
    const res = await fetch('http://localhost:3001/api/schedule/dosen', {
      headers: {
        'Cookie': `${cookieName}=${encodeURIComponent(cookieValue)}`
      }
    });
    
    console.log('Status:', res.status);
    const text = await res.text();
    console.log('Response:', text.substring(0, 500));
  } catch (err) {
    console.error('Fetch err:', err);
  }
}
run();
