"use client"

import { useEffect, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { AccountFilter } from "@/components/filters/AccountFilter"
import { formatCurrency } from "@/lib/utils"
import { format, startOfMonth, endOfMonth, eachDayOfInterval, startOfWeek, endOfWeek, addMonths, subMonths, isSameMonth, isSameDay, getWeek } from "date-fns"
import { ChevronLeft, ChevronRight, Settings, Info } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

interface DailyPnL {
  date: string
  pnl: number
  tradeCount: number
  winRate: number
  rValue: number
  winningTrades: number
  losingTrades: number
}

interface WeeklyStats {
  week: number
  pnl: number
  days: number
}

export function TradezellaCalendar() {
  const [dailyPnL, setDailyPnL] = useState<DailyPnL[]>([])
  const [loading, setLoading] = useState(true)
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [selectedAccount, setSelectedAccount] = useState<string | null>(null)
  const [selectedDate, setSelectedDate] = useState<Date | null>(null)

  useEffect(() => {
    fetchDailyPnL()
  }, [selectedAccount, currentMonth])

  const fetchDailyPnL = async () => {
    try {
      setLoading(true)
      const start = startOfMonth(currentMonth)
      const end = endOfMonth(currentMonth)
      
      const params = new URLSearchParams()
      params.append('startDate', start.toISOString().split('T')[0])
      params.append('endDate', end.toISOString().split('T')[0])
      
      if (selectedAccount && selectedAccount !== "all") {
        if (selectedAccount === "null") {
          params.append("brokerAccountId", "null")
        } else {
          params.append("brokerAccountId", selectedAccount)
        }
      }
      
      const response = await fetch(`/api/analytics/daily-pnl?${params.toString()}`)
      if (response.ok) {
        const data = await response.json()
        setDailyPnL(data)
      }
    } catch (error) {
      console.error("Error fetching daily P&L:", error)
    } finally {
      setLoading(false)
    }
  }

  const getDayData = (date: Date): DailyPnL | null => {
    const dateStr = format(date, "yyyy-MM-dd")
    return dailyPnL.find((d) => d.date === dateStr) || null
  }

  const formatPnL = (pnl: number): string => {
    if (Math.abs(pnl) >= 1000) {
      return `$${(Math.abs(pnl) / 1000).toFixed(pnl >= 1000 ? 1 : 2)}K`
    }
    return formatCurrency(pnl).replace("$", "")
  }

  const monthStart = startOfMonth(currentMonth)
  const monthEnd = endOfMonth(currentMonth)
  const calendarStart = startOfWeek(monthStart)
  const calendarEnd = endOfWeek(monthEnd)
  const days = eachDayOfInterval({ start: calendarStart, end: calendarEnd })

  // Calculate monthly stats
  const monthlyPnL = dailyPnL.reduce((sum, d) => sum + d.pnl, 0)
  const tradingDays = dailyPnL.length

  // Calculate weekly stats
  const weeklyStats: WeeklyStats[] = []
  const weeks = new Map<number, { pnl: number; days: Set<string> }>()
  
  dailyPnL.forEach((day) => {
    const date = new Date(day.date)
    const week = getWeek(date, { weekStartsOn: 0 })
    
    if (!weeks.has(week)) {
      weeks.set(week, { pnl: 0, days: new Set() })
    }
    
    const weekData = weeks.get(week)!
    weekData.pnl += day.pnl
    weekData.days.add(day.date)
  })

  for (let i = 1; i <= 6; i++) {
    const weekData = weeks.get(i)
    weeklyStats.push({
      week: i,
      pnl: weekData ? weekData.pnl : 0,
      days: weekData ? weekData.days.size : 0,
    })
  }

  const handlePrevMonth = () => {
    setCurrentMonth(subMonths(currentMonth, 1))
  }

  const handleNextMonth = () => {
    setCurrentMonth(addMonths(currentMonth, 1))
  }

  const handleToday = () => {
    setCurrentMonth(new Date())
  }

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={handlePrevMonth}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="sm" onClick={handleToday}>
            TODAY
          </Button>
          <Button variant="ghost" size="sm" onClick={handleNextMonth}>
            <ChevronRight className="h-4 w-4" />
          </Button>
          <h1 className="text-2xl font-bold text-slate-100">
            {format(currentMonth, "MMMM yyyy")}
          </h1>
        </div>
        
        <div className="flex items-center gap-4">
          <Button variant="outline" size="sm" className="bg-purple-600/20 border-purple-500 text-purple-300 hover:bg-purple-600/30">
            Choose your dashboard view
          </Button>
          <div className="text-right">
            <p className="text-sm font-semibold text-slate-200">
              Monthly stats: {formatCurrency(monthlyPnL)} {tradingDays} days
            </p>
          </div>
          <Button variant="ghost" size="sm">
            <Settings className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="sm">
            <Info className="h-4 w-4" />
          </Button>
          <div className="w-48">
            <AccountFilter 
              value={selectedAccount || "all"} 
              onChange={setSelectedAccount} 
            />
          </div>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="flex gap-6">
        <Card className="flex-1 bg-slate-900 border-slate-800">
          <CardContent className="p-6">
            {loading ? (
              <div className="text-center py-12 text-slate-400">Loading calendar...</div>
            ) : (
              <div className="space-y-2">
                {/* Day Headers */}
                <div className="grid grid-cols-7 gap-1 mb-2">
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                    <div key={day} className="text-center text-xs font-semibold text-slate-400 py-2">
                      {day}
                    </div>
                  ))}
                </div>

                {/* Calendar Days */}
                <div className="grid grid-cols-7 gap-1">
                  {days.map((day, idx) => {
                    const dayData = getDayData(day)
                    const isCurrentMonth = isSameMonth(day, currentMonth)
                    const isToday = isSameDay(day, new Date())
                    const isSelected = selectedDate && isSameDay(day, selectedDate)

                    return (
                      <div
                        key={idx}
                        onClick={() => setSelectedDate(day)}
                        className={`
                          min-h-[100px] p-2 rounded border transition-all cursor-pointer
                          ${!isCurrentMonth ? 'opacity-30' : ''}
                          ${isToday ? 'ring-2 ring-purple-500' : ''}
                          ${isSelected ? 'ring-2 ring-blue-500' : ''}
                          ${dayData ? (dayData.pnl >= 0 ? 'bg-green-500/10 border-green-500/30' : 'bg-red-500/10 border-red-500/30') : 'bg-slate-800/50 border-slate-700'}
                          hover:border-slate-600
                        `}
                      >
                        <div className="text-xs text-slate-400 mb-1">
                          {format(day, "d")}
                        </div>
                        
                        {dayData && (
                          <div className="space-y-1 text-xs">
                            <div className={`font-bold ${dayData.pnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                              {dayData.pnl >= 0 ? '+' : ''}{formatPnL(dayData.pnl)}
                            </div>
                            <div className="text-slate-300">
                              {dayData.tradeCount} {dayData.tradeCount === 1 ? 'trade' : 'trades'}
                            </div>
                            <div className="text-slate-400">
                              {dayData.rValue >= 0 ? '+' : ''}{dayData.rValue.toFixed(2)}R
                            </div>
                            <div className="text-slate-400">
                              {dayData.winRate.toFixed(1)}%
                            </div>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Weekly Stats Sidebar */}
        <Card className="w-64 bg-slate-900 border-slate-800">
          <CardContent className="p-4">
            <h3 className="text-sm font-semibold text-slate-200 mb-4">Weekly stats</h3>
            <div className="space-y-3">
              {weeklyStats.map((week) => (
                <div key={week.week} className="flex justify-between items-center text-sm">
                  <span className="text-slate-400">Week {week.week}</span>
                  <div className="text-right">
                    <p className={`font-semibold ${week.pnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {formatCurrency(week.pnl)}
                    </p>
                    <p className="text-xs text-slate-500">{week.days} {week.days === 1 ? 'day' : 'days'}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Selected Date Details */}
      {selectedDate && getDayData(selectedDate) && (
        <Card className="bg-slate-900 border-slate-800">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-slate-100">
                  {format(selectedDate, "EEEE, MMMM d, yyyy")}
                </h3>
                <p className="text-sm text-slate-400">Review your performance</p>
              </div>
              <Button className="bg-pink-600 hover:bg-pink-700">
                Review your performance
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

