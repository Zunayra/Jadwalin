import { createClient } from '@/utils/supabase/server'
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export async function GET() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // Check role
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'sarpras') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  // Fetch pending requests with joins
  const { data: requests, error } = await supabase
    .from('reschedule_requests')
    .select(`
      id,
      proposed_day,
      proposed_start_time,
      proposed_end_time,
      reason,
      status,
      created_at,
      profiles!dosen_id ( full_name ),
      schedule_instances!old_schedule_id (
        id,
        day,
        start_time,
        end_time,
        class_group,
        courses ( name ),
        rooms ( name )
      ),
      rooms!proposed_room_id ( name )
    `)
    .eq('status', 'pending')
    .order('created_at', { ascending: true })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  // Flatten the response for the frontend
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const formattedRequests = requests?.map((req: any) => ({
    id: req.id,
    dosen_name: req.profiles?.full_name || 'Unknown Dosen',
    course_name: req.schedule_instances?.courses?.name || 'Unknown Course',
    class_group: req.schedule_instances?.class_group || '-',
    old_day: req.schedule_instances?.day,
    old_start: req.schedule_instances?.start_time,
    old_end: req.schedule_instances?.end_time,
    old_room: req.schedule_instances?.rooms?.name || 'TBD',
    proposed_day: req.proposed_day,
    proposed_start: req.proposed_start_time,
    proposed_end: req.proposed_end_time,
    proposed_room: req.rooms?.name || req.schedule_instances?.rooms?.name || 'TBD',
    reason: req.reason,
    status: req.status,
    created_at: req.created_at
  }))

  return NextResponse.json({ requests: formattedRequests || [] })
}
