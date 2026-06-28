import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import DosenSchedule from '@/components/DosenSchedule'

export default async function DosenDashboard() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, npm_nip, email, role')
    .eq('id', user.id)
    .single()

  return (
    <div className="min-h-screen bg-[#F9FAFB] font-sans selection:bg-[#F4A21C] selection:text-white">
      <DosenSchedule initialProfile={profile || { full_name: 'Unknown', npm_nip: 'Unknown' }} />
    </div>
  )
}
