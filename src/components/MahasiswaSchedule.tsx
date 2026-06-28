'use client'

import useSWR from 'swr'
import { useState, useMemo } from 'react'
import { logout } from '@/app/login/actions'
import NotificationBell from '@/components/NotificationBell'

const fetcher = (url: string) => fetch(url).then((res) => res.json())

interface Course {
  code: string
  name: string
  sks: number
}

interface Room {
  name: string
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
  isEnrolled: boolean
  // Layout offsets added by calculation
  top?: number
  height?: number
  width?: string
  left?: string
}

interface Profile {
  full_name: string
  npm_nip: string
  email?: string
  role?: string
}

interface MahasiswaScheduleProps {
  initialProfile: Profile
}

const indonesianDays = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']
const indonesianDaysShort = ['MIN', 'SEN', 'SEL', 'RAB', 'KAM', 'JUM', 'SAB']
const indonesianMonths = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
]
const indonesianMonthsShort = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'
]

// Date helper: format single day (e.g., "Rabu, 27 Mei 2026")
function formatDateDaily(date: Date): string {
  const dayName = indonesianDays[date.getDay()]
  const dayNum = date.getDate()
  const monthName = indonesianMonths[date.getMonth()]
  const year = date.getFullYear()
  return `${dayName}, ${dayNum} ${monthName} ${year}`
}

// Date helper: get Sunday of the week containing a date
function getStartOfWeek(date: Date): Date {
  const d = new Date(date)
  const day = d.getDay()
  const diff = d.getDate() - day
  return new Date(d.setDate(diff))
}

// Date helper: format week range (e.g., "10-16 Mei")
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

// Date helper: parse "HH:mm:ss" or "HH:mm" into minutes since 00:00
function parseTimeToMinutes(timeStr: string): number {
  if (!timeStr) return 0
  const parts = timeStr.split(':')
  const hours = parseInt(parts[0], 10) || 0
  const minutes = parseInt(parts[1], 10) || 0
  return hours * 60 + minutes
}

// Grid bounds: 07:00 AM to 06:30 PM
const GRID_START_MINUTES = 7 * 60 // 420 mins
const HOUR_HEIGHT = 64 // 64px per hour slot

export default function MahasiswaSchedule({ initialProfile }: MahasiswaScheduleProps) {
  const { data, error, isLoading } = useSWR('/api/schedule', fetcher)
  const [viewMode, setViewMode] = useState<'Daily' | 'Weekly'>('Weekly')
  const [currentDate, setCurrentDate] = useState<Date>(() => new Date('2026-05-27'))
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false)

  // Navigate day or week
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

  const handleGoToToday = () => {
    // Set to the mock anchor date (Rabu, 27 Mei 2026) to match the dashboard screens
    setCurrentDate(new Date('2026-05-27'))
  }

  // Get Sunday-Saturday dates for the current week
  const weekDates = useMemo(() => {
    const start = getStartOfWeek(currentDate)
    const dates = []
    for (let i = 0; i < 7; i++) {
      const d = new Date(start)
      d.setDate(start.getDate() + i)
      dates.push(d)
    }
    return dates
  }, [currentDate])

  const scheduleRaw: ScheduleInstance[] = useMemo(() => {
    const raw = data?.schedule || []
    return raw.filter((s: ScheduleInstance) => s.status !== 'cancelled')
  }, [data?.schedule])

  // Overlap placement layout algorithm
  const weeklyGridData = useMemo(() => {
    const layoutMap: Record<string, ScheduleInstance[]> = {
      'Senin': [], 'Selasa': [], 'Rabu': [], 'Kamis': [], 'Jumat': []
    }

    // Distribute schedule instances by day name
    scheduleRaw.forEach((item) => {
      if (layoutMap[item.day]) {
        layoutMap[item.day].push(item)
      }
    })

    // Run layout event algorithm for each day to handle overlaps
    Object.keys(layoutMap).forEach((dayName) => {
      const dayClasses = layoutMap[dayName]
      if (dayClasses.length === 0) return

      // Sort classes by start time
      const sorted = dayClasses
        .map((cls) => ({
          ...cls,
          startM: parseTimeToMinutes(cls.start_time),
          endM: parseTimeToMinutes(cls.end_time),
        }))
        .sort((a, b) => a.startM - b.startM || a.endM - b.endM)

      // Overlap groupings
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
      if (currentGroup.length > 0) {
        groups.push(currentGroup)
      }

      // Position calculations within each group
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
          if (!placed) {
            columns.push([item])
          }
        })

        const numCols = columns.length
        columns.forEach((colEvents, colIndex) => {
          colEvents.forEach((item) => {
            const top = ((item.startM - GRID_START_MINUTES) / 60) * HOUR_HEIGHT
            const height = ((item.endM - item.startM) / 60) * HOUR_HEIGHT
            const width = `${100 / numCols}%`
            const left = `${colIndex * (100 / numCols)}%`

            laidOut.push({
              ...item,
              top,
              height,
              width,
              left,
            } as ScheduleInstance)
          })
        })
      })

      layoutMap[dayName] = laidOut
    })

    return layoutMap
  }, [scheduleRaw])

  // Get current day classes for Daily view
  const currentDayName = indonesianDays[currentDate.getDay()]
  const dailyClasses = useMemo(() => {
    const dayClasses = scheduleRaw.filter((cls) => cls.day === currentDayName)
    // Sort daily classes chronologically
    return [...dayClasses].sort((a, b) => a.start_time.localeCompare(b.start_time))
  }, [scheduleRaw, currentDayName])

  // Legend states helper
  const cardColorClasses = (cls: ScheduleInstance) => {
    if (cls.status === 'cancelled') {
      // Red bg, white text for cancelled
      return 'bg-[#DF1923] text-white border-[#DF1923] hover:bg-red-700 shadow-sm'
    }
    if (cls.isEnrolled) {
      // Orange/Amber bg, white or dark blue text for registered student classes
      return 'bg-[#F4A21C] text-slate-900 border-[#F4A21C] font-extrabold shadow-md hover:shadow-lg scale-[1.01]'
    }
    if (cls.class_group === 'C') {
      // Light blue-indigo bg, blue text
      return 'bg-[#E0E7FF] text-[#4F46E5] border-[#C7D2FE] hover:bg-[#C7D2FE]'
    }
    // Group B/other groups: Beige/light yellow bg, brown text
    return 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A] hover:bg-[#FDE68A]'
  }

  // Check if holiday falls in the active week dates
  // Thursday, May 14, 2026: Kenaikan Yesus Kristus
  // Friday, May 15, 2026: Cuti Bersama
  const holidayLabel = (date: Date): string | null => {
    const dStr = date.toISOString().split('T')[0] // 'YYYY-MM-DD'
    if (dStr === '2026-05-14') return 'Kenaikan Yesus Kristus'
    if (dStr === '2026-05-15') return 'Cuti Bersama'
    return null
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

          {/* Date Selector & Mode Toggle (Center Header) */}
          <div className="flex items-center gap-6">
            
            {/* Arrow Navigators */}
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

          {/* User Profile Card & Notifications */}
          <div className="flex items-center gap-4">
            
            <NotificationBell />

            <div className="relative">
              <button 
                onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                className="flex items-center gap-3 hover:bg-slate-50 p-1.5 rounded-lg transition-all"
              >
              {/* Initial Badge */}
              <div className="w-9 h-9 rounded-full bg-[#F4A21C] flex items-center justify-center text-white font-extrabold text-sm shadow-sm border border-orange-400/30">
                ZH
              </div>
              <div className="text-left hidden md:block leading-none">
                <p className="text-sm font-bold text-slate-800">{initialProfile.full_name}</p>
                <p className="text-[10px] font-medium text-slate-500 mt-1">Semester 4 • {initialProfile.npm_nip}</p>
              </div>
              <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7"></path>
              </svg>
            </button>
            
            {profileDropdownOpen && (
              <div className="absolute right-0 mt-2 w-48 bg-white border border-slate-200 rounded-xl shadow-xl z-50 py-1.5 animate-in fade-in slide-in-from-top-2 duration-200">
                <div className="px-4 py-2 border-b border-slate-100">
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest">Role</p>
                  <p className="text-xs font-bold text-[#F4A21C] capitalize">{initialProfile.role || 'Mahasiswa'}</p>
                </div>
                <form action={logout}>
                  <button className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-red-50 hover:text-[#DF1923] font-bold transition-all">
                    Sign Out
                  </button>
                </form>
              </div>
            )}
            </div>
          </div>

        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto p-6 md:p-8 animate-in fade-in duration-500">
        
        {isLoading ? (
          <div className="p-24 flex flex-col items-center justify-center gap-4">
            <div className="w-12 h-12 rounded-full border-4 border-slate-200 border-t-[#F4A21C] animate-spin"></div>
            <p className="text-slate-500 font-semibold">Memuat jadwal kuliah...</p>
          </div>
        ) : error ? (
          <div className="p-12 text-center bg-red-50 rounded-2xl border border-red-100 text-[#DF1923]">
            <p className="font-bold">Gagal memuat jadwal.</p>
            <p className="text-sm mt-1 text-slate-500">Coba muat ulang halaman ini.</p>
          </div>
        ) : (
          <>
            
            {/* VIEW MODE 1: DAILY VIEW */}
            {viewMode === 'Daily' && (
              <div className="max-w-3xl mx-auto">
                
                {/* Header Subtitles and Legends */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-slate-200 pb-5 mb-8 gap-4">
                  <div>
                    <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">{formatDateDaily(currentDate)}</h1>
                    <p className="text-sm font-semibold text-slate-500 mt-1">{dailyClasses.length} kelas dijadwalkan</p>
                  </div>
                  
                  {/* Legend Indicator */}
                  <div className="flex items-center gap-4 text-xs font-bold text-slate-500">
                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> Aktif</span>
                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span> Online</span>
                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-red-500"></span> Batal</span>
                  </div>
                </div>

                {/* Timeline and Schedule Cards */}
                {dailyClasses.length === 0 ? (
                  <div className="bg-white border border-slate-200 rounded-2xl p-16 text-center shadow-sm">
                    <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl">
                      ☕
                    </div>
                    <h3 className="text-lg font-bold text-slate-800">Tidak ada jadwal kuliah hari ini</h3>
                    <p className="text-sm text-slate-500 mt-1">Gunakan tombol di atas untuk melihat tanggal atau minggu yang lain.</p>
                  </div>
                ) : (
                  <div className="relative pl-8 border-l-2 border-slate-200 space-y-6 ml-4">
                    {dailyClasses.map((cls) => (
                      <div key={cls.id} className="relative">
                        
                        {/* Timeline Node Point */}
                        <div className={`absolute -left-[39px] top-1/2 -translate-y-1/2 w-4.5 h-4.5 rounded-full border-4 border-white shadow-sm ${
                          cls.status === 'cancelled' ? 'bg-red-500' :
                          cls.isEnrolled ? 'bg-[#F4A21C]' : 'bg-emerald-500'
                        }`}></div>

                        {/* Card Detail */}
                        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all duration-300">
                          <div className="flex items-center justify-between gap-4 mb-3 flex-wrap">
                            <div className="flex items-center gap-2">
                              {cls.status === 'cancelled' ? (
                                <span className="text-[10px] uppercase tracking-wider font-extrabold text-red-600 bg-red-50 px-2.5 py-1 rounded-full border border-red-100 flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span> Batal
                                </span>
                              ) : (
                                <span className="text-[10px] uppercase tracking-wider font-extrabold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-100 flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Tepat Waktu
                                </span>
                              )}
                              <span className="text-[10px] uppercase tracking-wider font-extrabold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
                                Kelas {cls.class_group}
                              </span>
                            </div>
                            
                            {cls.isEnrolled && (
                              <span className="text-[9px] font-black tracking-widest text-[#B45309] bg-amber-100 px-2 py-0.5 rounded border border-amber-200 uppercase">
                                Registered
                              </span>
                            )}
                          </div>

                          <h2 className="text-xl font-bold text-slate-800 leading-tight mb-3">
                            {cls.courses?.name}
                          </h2>

                          <div className="flex items-center gap-5 text-xs font-semibold text-slate-500">
                            <span className="flex items-center gap-1.5">
                              <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                              </svg>
                              {cls.start_time.substring(0, 5)} - {cls.end_time.substring(0, 5)}
                            </span>
                            <span className="flex items-center gap-1.5">
                              <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.243-4.243a8 8 0 1111.314 0z"></path>
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path>
                              </svg>
                              {cls.rooms?.name}
                            </span>
                          </div>
                        </div>

                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* VIEW MODE 2: WEEKLY GRID VIEW */}
            {viewMode === 'Weekly' && (
              <div className="bg-white border border-slate-200 rounded-3xl shadow-sm overflow-hidden flex flex-col">
                
                {/* A. Weekday Column Headers */}
                <div className="grid grid-cols-[80px_1fr] md:grid-cols-[100px_1fr] border-b border-slate-200 select-none bg-white">
                  
                  {/* GMT Label Anchor */}
                  <div className="flex flex-col items-center justify-center border-r border-slate-200 py-3 text-[10px] font-bold text-slate-400">
                    <span>GMT+07</span>
                  </div>

                  {/* 7 Days Columns */}
                  <div className="grid grid-cols-7 w-full">
                    {weekDates.map((date, idx) => {
                      const isSelected = date.toDateString() === currentDate.toDateString()
                      return (
                        <div key={idx} className="text-center py-2.5 border-r border-slate-100 last:border-0 flex flex-col justify-center gap-1">
                          <span className={`text-[10px] font-bold uppercase tracking-wider ${isSelected ? 'text-[#F4A21C] font-extrabold' : 'text-slate-400'}`}>
                            {indonesianDaysShort[date.getDay()]}
                          </span>
                          
                          {/* Circular highlight for active selected day */}
                          {isSelected ? (
                            <div className="bg-[#F4A21C] text-white font-extrabold text-sm w-7.5 h-7.5 rounded-full flex items-center justify-center mx-auto shadow-sm shadow-orange-300/50">
                              {date.getDate()}
                            </div>
                          ) : (
                            <span className="text-sm font-bold text-slate-700">
                              {date.getDate()}
                            </span>
                          )}
                        </div>
                      )
                    })}
                  </div>

                </div>

                {/* B. Holiday Row (Spans beneath headers if holiday falls in week) */}
                <div className="grid grid-cols-[80px_1fr] md:grid-cols-[100px_1fr] border-b border-slate-100 bg-slate-50/50 select-none">
                  <div className="border-r border-slate-200"></div>
                  <div className="grid grid-cols-7 w-full text-center">
                    {weekDates.map((date, idx) => {
                      const hol = holidayLabel(date)
                      return (
                        <div key={idx} className="border-r border-slate-100 last:border-0 py-1.5 px-1 flex items-center justify-center min-h-[36px]">
                          {hol && (
                            <span className="bg-[#10B981] text-white text-[9px] md:text-[10px] font-bold py-1 px-2 rounded-full w-full max-w-[120px] truncate shadow-sm">
                              {hol}
                            </span>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>

                {/* C. Scrollable Grid Area */}
                <div className="relative overflow-x-auto">
                  <div className="min-w-[768px] relative" style={{ height: `${14.5 * HOUR_HEIGHT}px` }}>
                    
                    {/* Hourly Horizontal Grid Lines */}
                    {Array.from({ length: 14 }).map((_, hourIdx) => {
                      const hourNum = hourIdx + 8 // 8 AM to 6 PM
                      const isPM = hourNum >= 12
                      const displayHour = hourNum > 12 ? hourNum - 12 : hourNum
                      const label = `${displayHour} ${isPM ? 'PM' : 'AM'}`

                      return (
                        <div 
                          key={hourIdx} 
                          className="absolute left-0 w-full border-b border-slate-100/80 flex items-center"
                          style={{ 
                            top: `${(hourIdx + 1) * HOUR_HEIGHT}px`, 
                            height: '0.5px' 
                          }}
                        >
                          {/* Hour label on Left Axis */}
                          <div className="w-[80px] md:w-[100px] text-right pr-4 text-[10px] font-bold text-slate-400 select-none -translate-y-1/2">
                            {label}
                          </div>
                        </div>
                      )
                    })}

                    {/* Left label for 7:30 or first hour slot spacer */}
                    <div className="absolute left-0 top-3 w-[80px] md:w-[100px] text-right pr-4 text-[10px] font-bold text-slate-400 select-none">
                      7 AM
                    </div>

                    {/* Day Column Containers and Classes Placement Grid */}
                    <div className="absolute left-[80px] md:left-[100px] right-0 top-0 bottom-0 grid grid-cols-7 h-full">
                      {weekDates.map((date, dayIdx) => {
                        const dayName = indonesianDays[date.getDay()]
                        const dayClasses = weeklyGridData[dayName] || []

                        return (
                          <div 
                            key={dayIdx} 
                            className="relative h-full border-r border-slate-100 last:border-r-0"
                          >
                            {/* Render Class Cards for the day */}
                            {dayClasses.map((cls) => {
                              const styleClasses = cardColorClasses(cls)

                              return (
                                <div
                                  key={cls.id}
                                  className={`absolute rounded-xl border p-2.5 md:p-3 overflow-hidden flex flex-col justify-between cursor-pointer transition-all duration-300 z-10 ${styleClasses}`}
                                  style={{
                                    top: `${cls.top}px`,
                                    height: `${cls.height}px`,
                                    left: cls.left,
                                    width: `calc(${cls.width} - 4px)`, // Leave margins between cards
                                    margin: '0 2px'
                                  }}
                                >
                                  {/* Inner Content */}
                                  <div className="flex flex-col gap-1 select-none">
                                    {/* Class Group Pill / Status Badge */}
                                    <div className="flex justify-between items-center gap-1">
                                      <span className={`text-[8px] md:text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded ${
                                        cls.status === 'cancelled' ? 'bg-red-800 text-red-100' :
                                        cls.isEnrolled ? 'bg-orange-600 text-white' : 'bg-black/5'
                                      }`}>
                                        Kelas {cls.class_group}
                                      </span>
                                      {cls.status === 'cancelled' && (
                                        <span className="text-[8px] font-black uppercase text-white bg-red-950 px-1 py-0.5 rounded tracking-wide animate-pulse">
                                          Batal
                                        </span>
                                      )}
                                    </div>

                                    {/* Course Name */}
                                    <h4 className="text-[10px] md:text-[11px] font-black leading-tight line-clamp-3 mt-1 uppercase tracking-tight">
                                      {cls.courses?.name}
                                    </h4>
                                  </div>

                                  {/* Footnotes */}
                                  <div className="mt-1 flex flex-col gap-0.5 text-[8px] md:text-[9px] font-bold select-none opacity-90">
                                    <span className="flex items-center gap-1">
                                      ⏱️ {cls.start_time.substring(0, 5)} - {cls.end_time.substring(0, 5)}
                                    </span>
                                    <span className="flex items-center gap-1 truncate">
                                      📍 {cls.rooms?.name}
                                    </span>
                                  </div>

                                </div>
                              )
                            })}
                          </div>
                        )
                      })}
                    </div>

                  </div>
                </div>

                {/* Footer Credits */}
                <div className="border-t border-slate-200 py-4 px-6 flex justify-between items-center text-xs font-semibold text-slate-400 bg-white">
                  <span>Jadwalin - FEB Unpad</span>
                  <span>© 2026</span>
                </div>

              </div>
            )}

          </>
        )}

      </main>
    </div>
  )
}
