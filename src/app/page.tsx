import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'

export default async function Home() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (profile?.role === 'mahasiswa') redirect('/mahasiswa')
  if (profile?.role === 'dosen') redirect('/dosen')
  if (profile?.role === 'sarpras') redirect('/sarpras')

  // Fallback instead of infinite loop:
  return (
    <div className="p-8 max-w-2xl mx-auto mt-20 bg-red-50 border border-red-200 rounded-xl text-red-800">
      <h1 className="text-2xl font-bold mb-4">Configuration Error</h1>
      <p className="mb-2">You are logged in successfully (User ID: <strong>{user.id}</strong>), but we couldn&apos;t find your role in the <code>profiles</code> table.</p>
      <p className="mb-4">This usually means the seed script wasn&apos;t run with this exact User ID.</p>
      <div className="bg-black text-green-400 p-4 rounded text-sm font-mono overflow-x-auto">
        {JSON.stringify({ profile, error }, null, 2)}
      </div>
      <form action="/login" method="GET" className="mt-6">
        <button className="bg-red-600 text-white px-4 py-2 rounded">Go Back to Login</button>
      </form>
    </div>
  )
}
