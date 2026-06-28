import { createClient } from '@/utils/supabase/server'
import { NextResponse } from 'next/server'

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const requestId = params.id

  if (!requestId) {
    return NextResponse.json({ error: 'Request ID is required' }, { status: 400 })
  }

  // Verify that the request belongs to the current dosen
  const { data: rescheduleRequest, error: getError } = await supabase
    .from('reschedule_requests')
    .select('id, status')
    .eq('id', requestId)
    .eq('dosen_id', user.id)
    .single()

  if (getError || !rescheduleRequest) {
    return NextResponse.json({ error: 'Reschedule request not found or you do not have permission' }, { status: 403 })
  }

  if (rescheduleRequest.status !== 'pending') {
    return NextResponse.json({ error: 'Only pending requests can be cancelled' }, { status: 400 })
  }

  // Update status to cancelled
  const { error: updateError } = await supabase
    .from('reschedule_requests')
    .update({ status: 'cancelled' })
    .eq('id', requestId)

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 })
  }

  return NextResponse.json({ success: true }, { status: 200 })
}
