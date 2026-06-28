import { createClient } from '@/utils/supabase/server'
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

interface DbScheduleInstance {
  id: string
  day: string
  start_time: string
  end_time: string
  class_group: string
  status: 'active' | 'cancelled' | 'pending'
  courses: { code: string; name: string; sks: number } | null
  rooms: { name: string } | null
}

interface EnrollmentRow {
  schedule_instance_id: string
}

export async function GET() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // 1. Get all schedule instances
  const { data: allSchedules, error: schedError } = await supabase
    .from('schedule_instances')
    .select(`
      id,
      day,
      start_time,
      end_time,
      class_group,
      status,
      courses ( code, name, sks ),
      rooms ( name )
    `)

  if (schedError) {
    return NextResponse.json({ error: schedError.message }, { status: 500 })
  }

  // 2. Get enrolled schedule instance IDs for the current user
  const { data: enrollments, error: enrollError } = await supabase
    .from('enrollments')
    .select('schedule_instance_id')
    .eq('user_id', user.id)

  if (enrollError) {
    return NextResponse.json({ error: enrollError.message }, { status: 500 })
  }

  const enrolledIds = new Set(
    ((enrollments || []) as unknown as EnrollmentRow[]).map((e) => e.schedule_instance_id)
  )

  // 3. Map to include isEnrolled
  const schedule = ((allSchedules || []) as unknown as DbScheduleInstance[]).map((s) => ({
    ...s,
    isEnrolled: enrolledIds.has(s.id)
  }))

  // Sort by day and time (Simple sorting)
  const daysOrder: Record<string, number> = { 'Senin': 1, 'Selasa': 2, 'Rabu': 3, 'Kamis': 4, 'Jumat': 5 }
  schedule.sort((a, b) => {
    if (daysOrder[a.day] !== daysOrder[b.day]) {
      return daysOrder[a.day] - daysOrder[b.day]
    }
    return a.start_time.localeCompare(b.start_time)
  })

  return NextResponse.json({ schedule })
}
