'use client'

import useSWR from 'swr'
import { useState, useMemo } from 'react'
import { logout } from '@/app/login/actions'

const fetcher = (url: string) => fetch(url).then((res) => res.json())

interface Course {
  code: string
  name: string
  sks: number
}

interface Room {
  id: string
  name: string
  capacity?: number
}

interface ScheduleInstance {
  id: string
  day: string
  start_time: string
  end_time: string
  class_group: string
  status: 'active' | 'cancelled' | 'pending'
  courses: Course | null
  rooms: Room | null
  // Layout offsets
  top?: number
  height?: number
  width?: string
  left?: string
  isPendingRequest?: boolean
  requestId?: string
}

interface RescheduleRequest {
  id: string
  old_schedule_id: string
  proposed_day: string
  proposed_start_time: string
  proposed_end_time: string
  reason: string | null
  status: string
  rooms: Room | null
  schedule_instances: {
    class_group: string
    courses: Course
  } | null
}

interface Profile {
  full_name: string
  npm_nip: string
  email?: string
  role?: string
}

const indonesianDays = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']
const indonesianDaysShort = ['MIN', 'SEN', 'SEL', 'RAB', 'KAM', 'JUM', 'SAB']
const indonesianMonths = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
const indonesianMonthsShort = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']

function formatDateDaily(date: Date): string {
  const dayName = indonesianDays[date.getDay()]
  const dayNum = date.getDate()
  const monthName = indonesianMonths[date.getMonth()]
  const year = date.getFullYear()
  return `${dayName}, ${dayNum} ${monthName} ${year}`
}

function getStartOfWeek(date: Date): Date {
  const d = new Date(date)
  const day = d.getDay()
  const diff = d.getDate() - day
  return new Date(d.setDate(diff))
}

function formatWeekRange(date: Date): string {
  const start = getStartOfWeek(date)
  const end = new Date(start)
  end.setDate(start.getDate() + 6)
  const startDay = start.getDate()
  const startMonth = indonesianMonthsShort[start.getMonth()]
  const endDay = end.getDate()
  const endMonth = indonesianMonthsShort[end.getMonth()]
  if (start.getMonth() === end.getMonth()) {
    return `${startDay}-${endDay} ${startMonth}`
  } else {
    return `${startDay} ${startMonth} - ${endDay} ${endMonth}`
  }
}

function parseTimeToMinutes(timeStr: string): number {
  if (!timeStr) return 0
  const parts = timeStr.split(':')
  const hours = parseInt(parts[0], 10) || 0
  const minutes = parseInt(parts[1], 10) || 0
  return hours * 60 + minutes
}

const GRID_START_MINUTES = 7 * 60 
const HOUR_HEIGHT = 64 

export default function DosenSchedule({ initialProfile }: { initialProfile: Profile }) {
  const { data, mutate } = useSWR('/api/schedule/dosen', fetcher)
  const { data: roomsData } = useSWR('/api/rooms', fetcher)
  
  const [viewMode, setViewMode] = useState<'Daily' | 'Weekly'>('Weekly')
  const [currentDate, setCurrentDate] = useState<Date>(() => new Date('2026-05-27'))
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false)
  
  // Modal states
  const [isRescheduleModalOpen, setIsRescheduleModalOpen] = useState(false)
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false)
  const [selectedSchedule, setSelectedSchedule] = useState<ScheduleInstance | null>(null)
  
  // Form states
  const [proposedDay, setProposedDay] = useState('Senin')
  const [proposedStartTime, setProposedStartTime] = useState('08:00')
  const [proposedEndTime, setProposedEndTime] = useState('10:00')
  const [proposedRoomId, setProposedRoomId] = useState('')
  const [reason, setReason] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  const handlePrev = () => {
    setCurrentDate((prev) => {
      const next = new Date(prev)
      if (viewMode === 'Daily') {
        next.setDate(prev.getDate() - 1)
      } else {
        next.setDate(prev.getDate() - 7)
      }
      return next
    })
  }
  const handleNext = () => {
    setCurrentDate((prev) => {
      const next = new Date(prev)
      if (viewMode === 'Daily') {
        next.setDate(prev.getDate() + 1)
      } else {
        next.setDate(prev.getDate() + 7)
      }
      return next
    })
  }
  const handleGoToToday = () => setCurrentDate(new Date('2026-05-27'))

  const weekDates = useMemo(() => {
    const start = getStartOfWeek(currentDate)
    const dates = []
    for (let i = 0; i < 7; i++) {
      const d = new Date(start)
      d.setDate(d.getDate() + i)
      dates.push(d)
    }
    return dates
  }, [currentDate])

  const combinedSchedule = useMemo(() => {
    if (!data) return []
    const active: ScheduleInstance[] = data.schedule || []
    const requests: RescheduleRequest[] = data.requests || []
    
    // Map requests into visual blocks
    const pendingBlocks: ScheduleInstance[] = requests.map(req => ({
      id: req.old_schedule_id, 
      requestId: req.id,
      day: req.proposed_day,
      start_time: req.proposed_start_time,
      end_time: req.proposed_end_time,
      class_group: req.schedule_instances?.class_group || '',
      status: 'pending',
      courses: req.schedule_instances?.courses || null,
      rooms: req.rooms || { id: '', name: 'TBD' },
      isPendingRequest: true
    }))

    return [...active, ...pendingBlocks]
  }, [data])

  const dailyClasses = useMemo(() => {
    const targetDay = indonesianDays[currentDate.getDay()]
    return combinedSchedule
      .filter(item => item.day === targetDay)
      .sort((a, b) => parseTimeToMinutes(a.start_time) - parseTimeToMinutes(b.start_time))
  }, [combinedSchedule, currentDate])

  const weeklyGridData = useMemo(() => {
    const layoutMap: Record<string, ScheduleInstance[]> = {
      'Senin': [], 'Selasa': [], 'Rabu': [], 'Kamis': [], 'Jumat': []
    }

    combinedSchedule.forEach((item) => {
      if (layoutMap[item.day]) layoutMap[item.day].push(item)
    })

    Object.keys(layoutMap).forEach((dayName) => {
      const dayClasses = layoutMap[dayName]
      if (dayClasses.length === 0) return

      const sorted = dayClasses
        .map((cls) => ({
          ...cls,
          startM: parseTimeToMinutes(cls.start_time),
          endM: parseTimeToMinutes(cls.end_time),
        }))
        .sort((a, b) => a.startM - b.startM || a.endM - b.endM)

      const groups: (typeof sorted)[] = []
      let currentGroup: typeof sorted = []
      let maxEnd = 0

      sorted.forEach((item) => {
        if (currentGroup.length === 0 || item.startM < maxEnd) {
          currentGroup.push(item)
          maxEnd = Math.max(maxEnd, item.endM)
        } else {
          groups.push(currentGroup)
          currentGroup = [item]
          maxEnd = item.endM
        }
      })
      if (currentGroup.length > 0) groups.push(currentGroup)

      const laidOut: ScheduleInstance[] = []
      groups.forEach((group) => {
        const columns: (typeof sorted)[] = []
        group.forEach((item) => {
          let placed = false
          for (let i = 0; i < columns.length; i++) {
            const lastInCol = columns[i][columns[i].length - 1]
            if (item.startM >= lastInCol.endM) {
              columns[i].push(item)
              placed = true
              break
            }
          }
          if (!placed) columns.push([item])
        })

        const numCols = columns.length
        columns.forEach((colEvents, colIndex) => {
          colEvents.forEach((item) => {
            const top = ((item.startM - GRID_START_MINUTES) / 60) * HOUR_HEIGHT
            const height = ((item.endM - item.startM) / 60) * HOUR_HEIGHT
            const width = `${100 / numCols}%`
            const left = `${colIndex * (100 / numCols)}%`
            laidOut.push({ ...item, top, height, width, left } as ScheduleInstance)
          })
        })
      })
      layoutMap[dayName] = laidOut
    })
    return layoutMap
  }, [combinedSchedule])

  const openRescheduleModal = (cls: ScheduleInstance) => {
    setSelectedSchedule(cls)
    setProposedDay(cls.day)
    setProposedStartTime(cls.start_time.slice(0, 5))
    setProposedEndTime(cls.end_time.slice(0, 5))
    setProposedRoomId(cls.rooms?.id || '')
    setReason('')
    setErrorMsg('')
    setIsRescheduleModalOpen(true)
  }

  const openCancelModal = (cls: ScheduleInstance) => {
    setSelectedSchedule(cls)
    setErrorMsg('')
    setIsCancelModalOpen(true)
  }

  const handleSubmitReschedule = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setErrorMsg('')

    try {
      const res = await fetch('/api/reschedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          old_schedule_id: selectedSchedule?.id,
          proposed_day: proposedDay,
          proposed_start_time: proposedStartTime + ':00',
          proposed_end_time: proposedEndTime + ':00',
          proposed_room_id: proposedRoomId || null,
          reason
        })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to submit')
      
      setIsRescheduleModalOpen(false)
      mutate() // refresh
    } catch (err: unknown) {
      if (err instanceof Error) setErrorMsg(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleCancelRequest = async () => {
    if (!selectedSchedule?.requestId) return
    setSubmitting(true)
    setErrorMsg('')

    try {
      const res = await fetch(`/api/reschedule/${selectedSchedule.requestId}`, {
        method: 'DELETE'
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to cancel')
      
      setIsCancelModalOpen(false)
      mutate() // refresh
    } catch (err: unknown) {
      if (err instanceof Error) setErrorMsg(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex flex-col font-sans select-none">
      
      {/* 1. Header (Top Navigation) */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-sm">
        <div className="max-w-[1440px] mx-auto px-6 h-16 flex items-center justify-between">
          
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-[#F4A21C] rounded-xl flex items-center justify-center text-white font-extrabold shadow-sm">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
              </svg>
            </div>
            <span className="font-black text-xl text-slate-800 tracking-tight">Jadwal<span className="text-blue-600">in</span></span>
          </div>

          {/* Date Selector & Arrow Navigators (Center Header) */}
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-3">
              <button 
                onClick={handlePrev}
                className="w-8 h-8 flex items-center justify-center bg-white border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 active:bg-slate-100 transition-all shadow-sm"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 19l-7-7 7-7"></path>
                </svg>
              </button>
              
              <span className="text-sm font-bold text-slate-800 tracking-tight min-w-[120px] text-center">
                {viewMode === 'Daily' ? formatDateDaily(currentDate) : formatWeekRange(currentDate)}
              </span>
              
              <button 
                onClick={handleNext}
                className="w-8 h-8 flex items-center justify-center bg-white border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 active:bg-slate-100 transition-all shadow-sm"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 5l7 7-7 7"></path>
                </svg>
              </button>
            </div>

            {/* Mode Selectors */}
            <div className="bg-slate-100/80 p-1 rounded-xl flex gap-0.5 border border-slate-200/50">
              <button
                onClick={() => setViewMode('Daily')}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all duration-200 flex items-center gap-1.5 ${
                  viewMode === 'Daily' 
                    ? 'bg-white text-slate-800 shadow-sm border border-slate-100' 
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
                </svg>
                Hari Ini
              </button>
              <button
                onClick={() => setViewMode('Weekly')}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all duration-200 flex items-center gap-1.5 ${
                  viewMode === 'Weekly' 
                    ? 'bg-white text-slate-800 shadow-sm border border-slate-100' 
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v4a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v4a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v4a2 2 0 01-2 2H6a2 2 0 01-2-2v-4zM14 16a2 2 0 012-2h2a2 2 0 012 2v4a2 2 0 01-2 2h-2a2 2 0 01-2-2v-4z"></path>
                </svg>
                Mingguan
              </button>
            </div>

            {/* Quick Home Date Link */}
            <button 
              onClick={handleGoToToday}
              className="text-xs font-bold text-[#F4A21C] hover:underline"
            >
              Kembali ke Anchor (27 Mei)
            </button>
          </div>

          {/* User Profile Card (Right Header) */}
          <div className="relative">
            <button 
              onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
              className="flex items-center gap-3 hover:bg-slate-50 p-1.5 rounded-lg transition-all"
            >
              {/* Initial Badge */}
              <div className="w-9 h-9 rounded-full bg-[#F4A21C] flex items-center justify-center text-white font-extrabold text-sm shadow-sm border border-orange-400/30">
                {initialProfile.full_name.charAt(0)}
              </div>
              <div className="text-left hidden md:block leading-none">
                <p className="text-sm font-bold text-slate-800">{initialProfile.full_name}</p>
                <p className="text-[10px] font-medium text-slate-500 mt-1">Dosen • {initialProfile.npm_nip}</p>
              </div>
              <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7"></path>
              </svg>
            </button>
            
            {profileDropdownOpen && (
              <div className="absolute right-0 mt-2 w-48 bg-white border border-slate-200 rounded-xl shadow-xl z-50 py-1.5 animate-in fade-in slide-in-from-top-2 duration-200">
                <div className="px-4 py-2 border-b border-slate-100">
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest">Role</p>
                  <p className="text-xs font-bold text-[#F4A21C] capitalize">{initialProfile.role || 'Dosen'}</p>
                </div>
                <button onClick={() => logout()} className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-red-50 hover:text-[#DF1923] font-bold transition-all">
                  Sign Out
                </button>
              </div>
            )}
          </div>

        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto p-6 md:p-8 animate-in fade-in duration-500 flex flex-col">

        {/* VIEW MODE 1: DAILY VIEW */}
        {viewMode === 'Daily' && (
          <div className="max-w-3xl mx-auto">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-slate-200 pb-5 mb-8 gap-4">
              <div>
                <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">{formatDateDaily(currentDate)}</h1>
                <p className="text-sm font-semibold text-slate-500 mt-1">{dailyClasses.length} kelas dijadwalkan</p>
              </div>
            </div>

            {dailyClasses.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-16 text-center shadow-sm">
                <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl">☕</div>
                <h3 className="text-lg font-bold text-slate-800">Tidak ada jadwal hari ini</h3>
              </div>
            ) : (
              <div className="relative pl-8 border-l-2 border-slate-200 space-y-6 ml-4">
                {dailyClasses.map((cls) => (
                  <div key={cls.id} className="relative">
                    <div className={`absolute -left-[39px] top-1/2 -translate-y-1/2 w-4.5 h-4.5 rounded-full border-4 border-white shadow-sm ${
                      cls.isPendingRequest ? 'bg-[#F4A21C]' : 'bg-emerald-500'
                    }`}></div>

                    <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all duration-300 flex justify-between items-center">
                      <div>
                        <div className="flex items-center gap-2 mb-3">
                          {cls.isPendingRequest ? (
                            <span className="text-[10px] uppercase tracking-wider font-extrabold text-amber-600 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-100 flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#F4A21C]"></span> Menunggu Persetujuan
                            </span>
                          ) : (
                            <span className="text-[10px] uppercase tracking-wider font-extrabold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-100 flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Confirmed
                            </span>
                          )}
                          <span className="text-[10px] uppercase tracking-wider font-extrabold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
                            Kelas {cls.class_group}
                          </span>
                        </div>

                        <h2 className="text-xl font-bold text-slate-800 leading-tight mb-3">
                          {cls.courses?.name}
                        </h2>

                        <div className="flex items-center gap-5 text-xs font-semibold text-slate-500">
                          <span className="flex items-center gap-1.5">
                            <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                            {cls.start_time.substring(0, 5)} - {cls.end_time.substring(0, 5)}
                          </span>
                          <span className="flex items-center gap-1.5">
                            <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.243-4.243a8 8 0 1111.314 0z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
                            {cls.rooms?.name || 'TBD'}
                          </span>
                        </div>
                      </div>
                      
                      <div className="flex flex-col gap-2">
                        {cls.isPendingRequest ? (
                          <button
                            onClick={() => openCancelModal(cls)}
                            className="px-4 py-2 bg-red-50 text-red-600 rounded-lg text-sm font-bold hover:bg-red-100 transition-colors"
                          >
                            Batal Proposal
                          </button>
                        ) : (
                          <button
                            onClick={() => openRescheduleModal(cls)}
                            className="px-4 py-2 bg-blue-50 text-blue-600 rounded-lg text-sm font-bold hover:bg-blue-100 transition-colors"
                          >
                            Reschedule
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* VIEW MODE 2: WEEKLY GRID */}
        {viewMode === 'Weekly' && (
        <div className="flex-1 overflow-auto bg-white flex">
          <div className="w-16 flex-none border-r border-gray-200 bg-white">
            <div className="h-12 border-b border-gray-200" />
            <div className="relative" style={{ height: `${(21.5 - 7) * HOUR_HEIGHT}px` }}>
              {Array.from({ length: 15 }).map((_, i) => (
                <div key={i} className="absolute w-full flex items-center justify-center text-xs text-gray-500" style={{ top: `${i * HOUR_HEIGHT}px`, transform: 'translateY(-50%)' }}>
                  {`${(i + 7).toString().padStart(2, '0')}:00`}
                </div>
              ))}
            </div>
          </div>

          <div className="flex-1 flex min-w-[800px]">
            {['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'].map((dayName, index) => {
              const dayDate = weekDates[index + 1]
              const isToday = dayDate.toDateString() === new Date('2026-05-27').toDateString()
              
              return (
                <div key={dayName} className="flex-1 border-r border-gray-200 relative">
                  <div className={`h-12 border-b border-gray-200 flex flex-col items-center justify-center ${isToday ? 'bg-blue-50' : 'bg-white'}`}>
                    <span className={`text-xs font-semibold uppercase ${isToday ? 'text-blue-600' : 'text-gray-500'}`}>{indonesianDaysShort[dayDate.getDay()]}</span>
                    <span className={`text-lg ${isToday ? 'text-blue-600 font-bold' : 'text-gray-900'}`}>{dayDate.getDate()}</span>
                  </div>

                  <div className="relative" style={{ height: `${(21.5 - 7) * HOUR_HEIGHT}px` }}>
                    {Array.from({ length: 15 }).map((_, i) => (
                      <div key={i} className="absolute w-full border-t border-gray-100" style={{ top: `${i * HOUR_HEIGHT}px` }} />
                    ))}

                    {weeklyGridData[dayName]?.map((cls) => {
                      const isPending = cls.isPendingRequest
                      
                      return (
                        <div
                          key={cls.id + (isPending ? '-req' : '-act')}
                          className="absolute px-1"
                          style={{
                            top: `${cls.top}px`,
                            height: `${cls.height}px`,
                            left: cls.left,
                            width: cls.width,
                            zIndex: isPending ? 10 : 5
                          }}
                        >
                          {isPending ? (
                            <button
                              onClick={() => openCancelModal(cls)}
                              className="w-full h-full text-left rounded-md p-2 flex flex-col shadow-sm border-2 border-dashed border-amber-400 bg-amber-50 hover:bg-amber-100 transition-colors"
                            >
                              <div className="flex items-center space-x-1 mb-1">
                                <span className="bg-amber-100 text-amber-800 text-[10px] font-bold px-1.5 py-0.5 rounded border border-amber-200">
                                  PROPOSAL
                                </span>
                              </div>
                              <span className="font-semibold text-xs text-gray-900 truncate">{cls.courses?.name}</span>
                              <span className="text-[10px] text-gray-600 mt-0.5">{cls.start_time.slice(0,5)} - {cls.end_time.slice(0,5)}</span>
                              <span className="text-[10px] text-gray-500 truncate">{cls.rooms?.name || 'TBD'} • Kls {cls.class_group}</span>
                            </button>
                          ) : (
                            <button
                              onClick={() => openRescheduleModal(cls)}
                              className="w-full h-full text-left rounded-md p-2 flex flex-col shadow-sm border-l-4 border border-blue-200 border-l-blue-500 bg-blue-50 hover:bg-blue-100 transition-colors"
                            >
                              <span className="font-semibold text-xs text-gray-900 truncate">{cls.courses?.name}</span>
                              <span className="text-[10px] text-gray-600 mt-0.5">{cls.start_time.slice(0,5)} - {cls.end_time.slice(0,5)}</span>
                              <span className="text-[10px] text-gray-500 truncate">{cls.rooms?.name} • Kls {cls.class_group}</span>
                            </button>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
        )}
      </main>

      {/* RESCHEDULE MODAL */}
      {isRescheduleModalOpen && selectedSchedule && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h3 className="text-lg font-semibold text-gray-900">Request Reschedule</h3>
              <button onClick={() => setIsRescheduleModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            
            <form onSubmit={handleSubmitReschedule} className="p-6">
              {errorMsg && (
                <div className="mb-4 p-3 bg-red-50 text-red-700 text-sm rounded-md border border-red-200">
                  {errorMsg}
                </div>
              )}
              
              <div className="mb-6 p-4 bg-blue-50 rounded-lg border border-blue-100">
                <p className="text-sm font-semibold text-blue-900">{selectedSchedule.courses?.name} (Kelas {selectedSchedule.class_group})</p>
                <p className="text-xs text-blue-700 mt-1">
                  Current: {selectedSchedule.day}, {selectedSchedule.start_time.slice(0,5)} - {selectedSchedule.end_time.slice(0,5)} • {selectedSchedule.rooms?.name}
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Proposed Day</label>
                  <select required value={proposedDay} onChange={e => setProposedDay(e.target.value)} className="w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm">
                    {['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'].map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Start Time</label>
                    <input type="time" required value={proposedStartTime} onChange={e => setProposedStartTime(e.target.value)} className="w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">End Time</label>
                    <input type="time" required value={proposedEndTime} onChange={e => setProposedEndTime(e.target.value)} className="w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm" />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Proposed Room (Optional)</label>
                  <select value={proposedRoomId} onChange={e => setProposedRoomId(e.target.value)} className="w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm">
                    <option value="">-- Let Sarpras Decide --</option>
                    {roomsData?.rooms?.map((r: Room) => (
                      <option key={r.id} value={r.id}>{r.name} (Cap: {r.capacity})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Reason (Optional)</label>
                  <textarea rows={2} value={reason} onChange={e => setReason(e.target.value)} className="w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm" placeholder="Why do you need to reschedule?"></textarea>
                </div>
              </div>

              <div className="mt-8 flex justify-end space-x-3">
                <button type="button" onClick={() => setIsRescheduleModalOpen(false)} className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50">
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50">
                  {submitting ? 'Submitting...' : 'Submit Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CANCEL MODAL */}
      {isCancelModalOpen && selectedSchedule && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm overflow-hidden p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-2">Cancel Proposal?</h3>
            <p className="text-sm text-gray-500 mb-6">Are you sure you want to cancel your pending reschedule proposal for <strong>{selectedSchedule.courses?.name}</strong>?</p>
            
            {errorMsg && <p className="mb-4 text-sm text-red-600">{errorMsg}</p>}
            
            <div className="flex justify-end space-x-3">
              <button onClick={() => setIsCancelModalOpen(false)} className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200">
                Keep Proposal
              </button>
              <button onClick={handleCancelRequest} disabled={submitting} className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700 disabled:opacity-50">
                {submitting ? 'Cancelling...' : 'Cancel Proposal'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
