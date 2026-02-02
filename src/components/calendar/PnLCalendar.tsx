"use client"

import { useEffect, useState } from "react"
import Calendar from "react-calendar"
import "react-calendar/dist/Calendar.css"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { AccountFilter } from "@/components/filters/AccountFilter"
import { formatCurrency } from "@/lib/utils"
import { format, isSameDay } from "date-fns"
import "./PnLCalendar.css"

interface DailyPnL {
  date: string
  pnl: number
  tradeCount?: number
}

type Value = Date | [Date, Date] | null

export function PnLCalendar() {
  const [dailyPnL, setDailyPnL] = useState<DailyPnL[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedDate, setSelectedDate] = useState<Date | null>(null)
  const [selectedAccount, setSelectedAccount] = useState<string | null>(null)
  const [view, setView] = useState<"month" | "year" | "decade" | "century">("month")

  useEffect(() => {
    fetchDailyPnL()
  }, [selectedAccount])

  const fetchDailyPnL = async () => {
    try {
      const params = new URLSearchParams()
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

  const getPnLForDate = (date: Date): number | null => {
    const dateStr = format(date, "yyyy-MM-dd")
    const dayData = dailyPnL.find((d) => d.date === dateStr)
    return dayData?.pnl !== undefined ? dayData.pnl : null
  }

  const tileClassName = ({ date, view }: { date: Date; view: string }) => {
    if (view !== "month") return ""
    
    const pnl = getPnLForDate(date)
    if (pnl === null) return ""

    if (pnl > 0) {
      return "calendar-day-profit"
    } else if (pnl < 0) {
      return "calendar-day-loss"
    } else {
      return "calendar-day-neutral"
    }
  }

  const getTradeCountForDate = (date: Date): number => {
    const dateStr = format(date, "yyyy-MM-dd")
    const dayData = dailyPnL.find((d) => d.date === dateStr)
    return dayData?.tradeCount || 0
  }

  const tileContent = ({ date, view }: { date: Date; view: string }) => {
    if (view !== "month") return null

    const pnl = getPnLForDate(date)
    const tradeCount = getTradeCountForDate(date)
    
    if (pnl === null && tradeCount === 0) return null

    return (
      <div className="calendar-pnl-indicator">
        {pnl !== null && (
          <div className={`calendar-pnl-value ${pnl >= 0 ? "profit" : "loss"}`}>
            {pnl >= 0 ? "+" : ""}
            {Math.abs(pnl) >= 1000 
              ? `$${(pnl / 1000).toFixed(1)}K`
              : formatCurrency(pnl).replace("$", "")
            }
          </div>
        )}
        {tradeCount > 0 && (
          <div className="calendar-trade-count text-xs text-muted-foreground">
            {tradeCount} {tradeCount === 1 ? "trade" : "trades"}
          </div>
        )}
      </div>
    )
  }

  const handleDateChange = (value: Value) => {
    if (value instanceof Date) {
      setSelectedDate(value)
    } else if (Array.isArray(value) && value[0]) {
      setSelectedDate(value[0])
    }
  }

  const selectedPnL = selectedDate ? getPnLForDate(selectedDate) : null
  const monthTotal = dailyPnL
    .filter((d) => {
      if (!selectedDate) return false
      const date = new Date(d.date)
      return (
        date.getMonth() === selectedDate.getMonth() &&
        date.getFullYear() === selectedDate.getFullYear()
      )
    })
    .reduce((sum, d) => sum + d.pnl, 0)

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-bold animate-fade-in">Trading Calendar</h1>
          <p className="text-sm text-muted-foreground mt-1 animate-fade-in">
            View your daily profit and loss on a calendar
          </p>
        </div>
        <div className="w-64">
          <AccountFilter 
            value={selectedAccount || "all"} 
            onChange={setSelectedAccount} 
          />
        </div>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Daily P&L Calendar</CardTitle>
          <CardDescription>
            Click on any date to see detailed information
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-12">Loading calendar...</div>
          ) : (
            <div className="flex flex-col lg:flex-row gap-6">
              <div className="flex-1">
                <Calendar
                  onChange={handleDateChange}
                  value={selectedDate}
                  tileClassName={tileClassName}
                  tileContent={tileContent}
                  className="w-full"
                  onActiveStartDateChange={({ activeStartDate, view }) => {
                    setView(view as any)
                  }}
                />
                <div className="mt-4 flex flex-wrap gap-4 justify-center text-sm">
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 bg-green-100 border border-green-300 rounded"></div>
                    <span>Profit</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 bg-red-100 border border-red-300 rounded"></div>
                    <span>Loss</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 bg-secondary border border-border rounded"></div>
                    <span>No Trades</span>
                  </div>
                </div>
              </div>
              <div className="lg:w-80 space-y-4">
                {selectedDate && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">
                        {format(selectedDate, "MMMM d, yyyy")}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {selectedPnL !== null ? (
                        <>
                          <div>
                            <div className="text-sm text-muted-foreground mb-2">
                              Daily P&L
                            </div>
                            <div
                              className={`text-3xl font-bold ${
                                selectedPnL >= 0 ? "text-green-600" : "text-red-600"
                              }`}
                            >
                              {formatCurrency(selectedPnL)}
                            </div>
                          </div>
                          <div>
                            <div className="text-sm text-muted-foreground mb-2">
                              Trades
                            </div>
                            <div className="text-xl font-semibold">
                              {getTradeCountForDate(selectedDate)}
                            </div>
                          </div>
                        </>
                      ) : (
                        <div className="text-muted-foreground">
                          No trades on this day
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}
                {selectedDate && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">
                        {format(selectedDate, "MMMM yyyy")} Summary
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span className="text-sm text-muted-foreground">
                            Total P&L:
                          </span>
                          <span
                            className={`font-semibold ${
                              monthTotal >= 0 ? "text-green-600" : "text-red-600"
                            }`}
                          >
                            {formatCurrency(monthTotal)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm text-muted-foreground">
                            Trading Days:
                          </span>
                          <span className="font-semibold">
                            {
                              dailyPnL.filter((d) => {
                                const date = new Date(d.date)
                                return (
                                  date.getMonth() === selectedDate.getMonth() &&
                                  date.getFullYear() === selectedDate.getFullYear()
                                )
                              }).length
                            }
                          </span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

