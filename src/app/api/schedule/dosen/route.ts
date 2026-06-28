import { createClient } from '@/utils/supabase/server'
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export async function GET() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // 1. Get confirmed schedules
  const { data: scheduleInstances, error: schedError } = await supabase
    .from('schedule_instances')
    .select(`
      id,
      day,
      start_time,
      end_time,
      class_group,
      status,
      courses ( code, name, sks ),
      rooms ( id, name )
    `)
    .eq('dosen_id', user.id)
    .eq('status', 'active')

  if (schedError) {
    return NextResponse.json({ error: schedError.message }, { status: 500 })
  }

  // 2. Get pending reschedule requests
  const { data: rescheduleRequests, error: reqError } = await supabase
    .from('reschedule_requests')
    .select(`
      id,
      old_schedule_id,
      schedule_instances!old_schedule_id (
        class_group,
        courses ( code, name, sks )
      ),
      proposed_day,
      proposed_start_time,
      proposed_end_time,
      proposed_room_id,
      reason,
      status,
      rooms ( id, name )
    `)
    .eq('dosen_id', user.id)
    .eq('status', 'pending')

  if (reqError) {
    return NextResponse.json({ error: reqError.message }, { status: 500 })
  }

  return NextResponse.json({ 
    schedule: scheduleInstances || [],
    requests: rescheduleRequests || []
  })
}