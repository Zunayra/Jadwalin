'use client'

import { useState } from 'react'
import useSWR from 'swr'

const fetcher = (url: string) => fetch(url).then((res) => res.json())

type RequestDetail = {
  id: string
  dosen_name: string
  course_name: string
  class_group: string
  old_day: string
  old_start: string
  old_end: string
  old_room: string
  proposed_day: string
  proposed_start: string
  proposed_end: string
  proposed_room: string
  reason: string
  status: string
  created_at: string
}

import { createClient } from '@/utils/supabase/client'

type Profile = {
  full_name: string
  npm_nip: string
  role: string
}

export default function SarprasDashboard({ initialProfile }: { initialProfile: Profile }) {
  const { data, error, mutate } = useSWR('/api/sarpras/requests', fetcher)
  const [processingId, setProcessingId] = useState<string | null>(null)
  const [toastMsg, setToastMsg] = useState<{ type: 'success' | 'error', text: string } | null>(null)
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false)

  const logout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    window.location.href = '/login'
  }

  const isLoading = !data && !error
  const requests: RequestDetail[] = data?.requests || []

  const showToast = (type: 'success' | 'error', text: string) => {
    setToastMsg({ type, text })
    setTimeout(() => setToastMsg(null), 3000)
  }

  const handleAction = async (id: string, action: 'approve' | 'reject') => {
    if (!confirm(`Are you sure you want to ${action.toUpperCase()} this request?`)) return

    setProcessingId(id)
    try {
      const res = await fetch(`/api/sarpras/requests/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action })
      })
      
      const result = await res.json()
      if (!res.ok) throw new Error(result.error || `Failed to ${action}`)
      
      showToast('success', `Request successfully ${action}d!`)
      mutate() // Refresh data
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      showToast('error', err.message)
    } finally {
      setProcessingId(null)
    }
  }

  return (
    <div className="flex flex-col min-h-screen bg-gray-50 font-sans">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-[1440px] w-full mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-red-600 flex items-center justify-center text-white font-bold text-lg">
              J
            </div>
            <span className="text-xl font-bold text-gray-900 tracking-tight">Jadwalin<span className="text-red-600">.</span></span>
            <span className="ml-4 px-2.5 py-0.5 rounded-full bg-red-100 text-red-700 text-xs font-semibold tracking-wide">
              Sarpras Panel
            </span>
          </div>
          
          <div className="relative">
            <button 
              onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
              className="flex items-center gap-3 hover:bg-slate-50 p-1.5 rounded-lg transition-all"
            >
              <div className="text-right hidden md:block leading-none">
                <p className="text-sm font-bold text-slate-800">{initialProfile.full_name || 'Admin Sarpras'}</p>
                <p className="text-[10px] font-medium text-slate-500 mt-1">NIP. {initialProfile.npm_nip || '-'}</p>
              </div>
              <div className="w-9 h-9 rounded-full bg-red-600 flex items-center justify-center text-white font-extrabold text-sm shadow-sm border border-red-400/30">
                {initialProfile.full_name ? initialProfile.full_name.charAt(0) : 'A'}
              </div>
              <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7"></path>
              </svg>
            </button>
            
            {profileDropdownOpen && (
              <div className="absolute right-0 mt-2 w-48 bg-white border border-slate-200 rounded-xl shadow-xl z-50 py-1.5 animate-in fade-in slide-in-from-top-2 duration-200">
                <div className="px-4 py-2 border-b border-slate-100">
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest">Role</p>
                  <p className="text-xs font-bold text-red-600 capitalize">{initialProfile.role || 'Sarpras'}</p>
                </div>
                <button onClick={logout} className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-red-50 hover:text-red-600 font-bold transition-all">
                  Sign Out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1440px] w-full mx-auto p-6 md:p-8 animate-in fade-in duration-500">
      {/* Toast Notification */}
      {toastMsg && (
        <div className={`fixed top-20 right-8 px-6 py-3 rounded-lg shadow-lg z-50 animate-in slide-in-from-top-2 text-sm font-semibold text-white ${
          toastMsg.type === 'success' ? 'bg-green-600' : 'bg-red-600'
        }`}>
          {toastMsg.text}
        </div>
      )}

      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Pending Reschedule Requests</h1>
          <p className="text-gray-500 text-sm mt-1">Review and approve scheduling changes submitted by Dosen.</p>
        </div>
        <div className="px-4 py-2 bg-white border border-gray-200 rounded-lg shadow-sm text-sm font-medium text-gray-700 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
          {requests.length} Pending
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600"></div>
        </div>
      ) : error ? (
        <div className="bg-red-50 text-red-600 p-6 rounded-xl border border-red-100 text-center">
          Failed to load requests. Please refresh the page.
        </div>
      ) : requests.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-2xl p-12 text-center flex flex-col items-center justify-center shadow-sm">
          <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mb-4">
            <svg className="w-8 h-8 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-1">All Caught Up!</h3>
          <p className="text-gray-500 text-sm max-w-sm">There are no pending reschedule requests at the moment. Enjoy your day!</p>
        </div>
      ) : (
        <div className="grid gap-6">
          {requests.map((req) => (
            <div key={req.id} className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row gap-6 hover:shadow-md transition-shadow">
              
              {/* Left Column: Context */}
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                    {req.dosen_name.charAt(0)}
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">{req.dosen_name}</h3>
                    <p className="text-xs text-gray-500">Requested a schedule change</p>
                  </div>
                  <span className="ml-auto text-xs text-gray-400">
                    {new Date(req.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                
                <div className="mb-4">
                  <h4 className="text-lg font-bold text-gray-900">{req.course_name} <span className="text-gray-500 font-medium text-base">(Kelas {req.class_group})</span></h4>
                </div>

                <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
                  <p className="text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wider">Reason for change</p>
                  <p className="text-sm text-gray-700 italic">&quot;{req.reason || 'No reason provided.'}&quot;</p>
                </div>
              </div>

              {/* Middle Column: Comparison */}
              <div className="flex-1 flex flex-col md:flex-row gap-4 items-center">
                {/* Old Schedule */}
                <div className="flex-1 w-full bg-red-50/50 border border-red-100 rounded-xl p-4">
                  <p className="text-xs font-semibold text-red-600 mb-2 uppercase tracking-wider flex items-center gap-1">
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                    Current Schedule
                  </p>
                  <p className="font-medium text-gray-900">{req.old_day}</p>
                  <p className="text-gray-600 text-sm">{req.old_start.slice(0,5)} - {req.old_end.slice(0,5)}</p>
                  <p className="text-gray-500 text-sm mt-1">{req.old_room}</p>
                </div>

                {/* Arrow */}
                <div className="text-gray-300 hidden md:block">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3"></path></svg>
                </div>

                {/* Proposed Schedule */}
                <div className="flex-1 w-full bg-green-50/50 border border-green-100 rounded-xl p-4">
                  <p className="text-xs font-semibold text-green-600 mb-2 uppercase tracking-wider flex items-center gap-1">
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                    Proposed Schedule
                  </p>
                  <p className="font-medium text-gray-900">{req.proposed_day}</p>
                  <p className="text-gray-600 text-sm">{req.proposed_start.slice(0,5)} - {req.proposed_end.slice(0,5)}</p>
                  <p className="text-gray-500 text-sm mt-1">{req.proposed_room || req.old_room}</p>
                </div>
              </div>

              {/* Right Column: Actions */}
              <div className="md:w-40 flex flex-col justify-center gap-3 border-t md:border-t-0 md:border-l border-gray-100 pt-4 md:pt-0 md:pl-6">
                <button
                  onClick={() => handleAction(req.id, 'approve')}
                  disabled={processingId !== null}
                  className="w-full py-2.5 px-4 bg-green-600 hover:bg-green-700 text-white font-medium text-sm rounded-lg shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {processingId === req.id ? (
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
                      Approve
                    </>
                  )}
                </button>
                <button
                  onClick={() => handleAction(req.id, 'reject')}
                  disabled={processingId !== null}
                  className="w-full py-2.5 px-4 bg-white border border-red-200 hover:bg-red-50 text-red-600 font-medium text-sm rounded-lg shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {processingId === req.id && false ? null : ( // Keeping layout simple
                    <>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                      Reject
                    </>
                  )}
                </button>
              </div>

            </div>
          ))}
        </div>
      )}
    </main>
    </div>
  )
}
