import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import SarprasDashboard from '@/components/SarprasDashboard'

export default async function SarprasPage() {
  const supabase = createClient()

  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  if (!profile || profile.role !== 'sarpras') {
    redirect('/')
  }

  return (
    <SarprasDashboard initialProfile={profile} />
  )
}
