import { createClient } from '@/utils/supabase/server'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await request.json()
  const { old_schedule_id, proposed_day, proposed_start_time, proposed_end_time, proposed_room_id, reason } = body

  if (!old_schedule_id || !proposed_day || !proposed_start_time || !proposed_end_time) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
  }

  // Verify that the schedule belongs to the current dosen
  const { data: scheduleInstance, error: schedError } = await supabase
    .from('schedule_instances')
    .select('id')
    .eq('id', old_schedule_id)
    .eq('dosen_id', user.id)
    .single()

  if (schedError || !scheduleInstance) {
    return NextResponse.json({ error: 'Schedule not found or you do not have permission' }, { status: 403 })
  }

  // Verify that there is no existing pending request for this schedule
  const { data: existingRequest } = await supabase
    .from('reschedule_requests')
    .select('id')
    .eq('old_schedule_id', old_schedule_id)
    .eq('status', 'pending')
    .single()

  if (existingRequest) {
    return NextResponse.json({ error: 'You already have a pending request for this schedule' }, { status: 400 })
  }

  // Insert the reschedule request
  const { data, error } = await supabase
    .from('reschedule_requests')
    .insert({
      old_schedule_id,
      dosen_id: user.id,
      proposed_day,
      proposed_start_time,
      proposed_end_time,
      proposed_room_id: proposed_room_id || null,
      reason: reason || null,
      status: 'pending'
    })
    .select()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ request: data[0] }, { status: 201 })
}
