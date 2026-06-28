import { createClient } from '@supabase/supabase-js';
import fs from 'fs';

const envFile = fs.readFileSync('.env.local', 'utf8');
const envVars = envFile.split('\n').reduce((acc: any, line: string) => {
  const [key, val] = line.split('=');
  if (key && val) acc[key.trim()] = val.trim();
  return acc;
}, {});

const supabaseAdmin = createClient(envVars['NEXT_PUBLIC_SUPABASE_URL'], envVars['SUPABASE_SERVICE_ROLE_KEY'] || envVars['NEXT_PUBLIC_SUPABASE_ANON_KEY']);

async function fixData() {
  const user_id = '033f5175-821d-4133-b472-cb124365358b'; // Zunaira's ID
  
  // Get all active schedule instances
  const { data: schedules } = await supabaseAdmin.from('schedule_instances').select('id').eq('status', 'active');
  
  if (schedules) {
    for (const schedule of schedules) {
      // Check if already enrolled
      const { data: existing } = await supabaseAdmin.from('enrollments')
        .select('id')
        .eq('user_id', user_id)
        .eq('schedule_instance_id', schedule.id)
        .single();
        
      if (!existing) {
        const { error } = await supabaseAdmin.from('enrollments').insert({
          user_id,
          schedule_instance_id: schedule.id
        });
        if (error) {
          console.log(`Failed to enroll into ${schedule.id}:`, error);
        } else {
          console.log(`Enrolled Zunaira into ${schedule.id}`);
        }
      }
    }
  }
}

fixData();
