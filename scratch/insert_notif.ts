import { createClient } from '@supabase/supabase-js';
import fs from 'fs';

const envFile = fs.readFileSync('.env.local', 'utf8');
const envVars = envFile.split('\n').reduce((acc: any, line: string) => {
  const [key, val] = line.split('=');
  if (key && val) acc[key.trim()] = val.trim();
  return acc;
}, {});

const supabaseAdmin = createClient(envVars['NEXT_PUBLIC_SUPABASE_URL'], envVars['SUPABASE_SERVICE_ROLE_KEY'] || envVars['NEXT_PUBLIC_SUPABASE_ANON_KEY']);

async function insertNotif() {
  const { data, error } = await supabaseAdmin.from('notifications').insert({
    user_id: '033f5175-821d-4133-b472-cb124365358b', // Zunaira
    title: 'Jadwal Kelas Dipindahkan',
    message: 'Kelas C Penilaian Bisnis telah dipindahkan dari Kamis 08:30 ke Jumat 13:30.',
    is_read: false
  });
  console.log("Inserted dummy notif", error || 'Success');
}

insertNotif();
