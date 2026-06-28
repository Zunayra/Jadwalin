import { createClient } from '@/utils/supabase/server'
import { NextResponse } from 'next/server'

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // Verify Sarpras role
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'sarpras') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const requestId = params.id
  const body = await request.json()
  const { action } = body // 'approve' or 'reject'

  if (action !== 'approve' && action !== 'reject') {
    return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
  }

  // 1. Fetch the request details
  const { data: reqData, error: reqError } = await supabase
    .from('reschedule_requests')
    .select(`
      *,
      schedule_instances!old_schedule_id (*)
    `)
    .eq('id', requestId)
    .single()

  if (reqError || !reqData) {
    return NextResponse.json({ error: 'Request not found' }, { status: 404 })
  }

  if (reqData.status !== 'pending') {
    return NextResponse.json({ error: 'Request is no longer pending' }, { status: 400 })
  }

  if (action === 'reject') {
    const { error: rejectError } = await supabase
      .from('reschedule_requests')
      .update({ status: 'rejected' })
      .eq('id', requestId)
      
    if (rejectError) throw rejectError
    return NextResponse.json({ success: true, message: 'Request rejected' })
  }

  // --- APPROVE LOGIC ---
  
  const oldSchedule = reqData.schedule_instances

  // 1.5. Validate Room Collision
  const proposedRoomId = reqData.proposed_room_id || oldSchedule.room_id
  
  const { count } = await supabase
    .from('schedule_instances')
    .select('*', { count: 'exact', head: true })
    .eq('room_id', proposedRoomId)
    .eq('day', reqData.proposed_day)
    .eq('status', 'active')
    .neq('id', reqData.old_schedule_id) // Exclude the old schedule itself
    .lt('start_time', reqData.proposed_end_time)
    .gt('end_time', reqData.proposed_start_time)

  if (count && count > 0) {
    return NextResponse.json({ error: 'Ruangan sudah terpakai di waktu tersebut' }, { status: 409 })
  }

  // 2. Update old schedule status to 'cancelled'
  const { error: cancelOldError } = await supabase
    .from('schedule_instances')
    .update({ status: 'cancelled' })
    .eq('id', reqData.old_schedule_id)
    
  if (cancelOldError) return NextResponse.json({ error: cancelOldError.message }, { status: 500 })

  // 3. Insert new schedule instance
  const { data: newSchedule, error: insertError } = await supabase
    .from('schedule_instances')
    .insert({
      dosen_id: oldSchedule.dosen_id,
      course_id: oldSchedule.course_id,
      room_id: reqData.proposed_room_id || oldSchedule.room_id,
      day: reqData.proposed_day,
      start_time: reqData.proposed_start_time,
      end_time: reqData.proposed_end_time,
      class_group: oldSchedule.class_group,
      status: 'active'
    })
    .select()
    .single()

  if (insertError) {
    // Note: In a robust production system, this would be inside a Postgres transaction (RPC).
    // For this prototype, we handle sequential queries.
    return NextResponse.json({ error: insertError.message }, { status: 500 })
  }

  // 4. Migrate enrollments from old schedule to new schedule
  const { data: enrollments } = await supabase
    .from('enrollments')
    .select('user_id')
    .eq('schedule_instance_id', reqData.old_schedule_id)

  if (enrollments && enrollments.length > 0) {
    // Update enrollments to point to the new schedule_instance
    await supabase
      .from('enrollments')
      .update({ schedule_instance_id: newSchedule.id })
      .eq('schedule_instance_id', reqData.old_schedule_id)

    // 5. Insert notifications for all enrolled students
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const notifications = enrollments.map((e: any) => ({
      user_id: e.user_id,
      title: 'Jadwal Kelas Dipindahkan',
      message: `Kelas ${oldSchedule.class_group} telah dipindahkan dari ${oldSchedule.day} ${oldSchedule.start_time.slice(0,5)} ke ${reqData.proposed_day} ${reqData.proposed_start_time.slice(0,5)}.`,
      is_read: false
    }))
    
    await supabase.from('notifications').insert(notifications)
  }

  // 6. Update request status to 'approved'
  const { error: finalizeError } = await supabase
    .from('reschedule_requests')
    .update({ status: 'approved' })
    .eq('id', requestId)

  if (finalizeError) return NextResponse.json({ error: finalizeError.message }, { status: 500 })

  return NextResponse.json({ success: true, message: 'Request approved and scheduled updated' })
}
