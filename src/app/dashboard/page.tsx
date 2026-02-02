"use client"

import { useEffect, useState } from "react"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { BalanceCard } from "@/components/balance/BalanceCard"
import { ProfitGoalCard } from "@/components/profit-goals/ProfitGoalCard"
import { AccountFilter } from "@/components/filters/AccountFilter"
import { DateRangeFilter } from "@/components/filters/DateRangeFilter"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { TrendingUp, TrendingDown, Target, BarChart3 } from "lucide-react"
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts"

export default function DashboardPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [selectedAccount, setSelectedAccount] = useState<string | null>(null)
  const [startDate, setStartDate] = useState<Date | undefined>(undefined)
  const [endDate, setEndDate] = useState<Date | undefined>(undefined)
  const [analytics, setAnalytics] = useState<any>(null)

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login")
      return
    }
  }, [status, router])

  useEffect(() => {
    if (session) {
      fetchAnalytics()
    }
  }, [session, selectedAccount, startDate, endDate])

  const fetchAnalytics = async () => {
    try {
      const params = new URLSearchParams()
      if (selectedAccount && selectedAccount !== "all") {
        if (selectedAccount === "null") {
          params.append("brokerAccountId", "null")
        } else {
          params.append("brokerAccountId", selectedAccount)
        }
      }
      if (startDate) {
        params.append("startDate", startDate.toISOString())
      }
      if (endDate) {
        params.append("endDate", endDate.toISOString())
      }

      const response = await fetch(`/api/analytics?${params.toString()}`)
      if (response.ok) {
        const data = await response.json()
        setAnalytics(data)
      }
    } catch (error) {
      console.error("Failed to fetch analytics:", error)
    }
  }

  if (status === "loading") {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (status === "unauthenticated") {
    return null
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-foreground">Dashboard</h1>
        <div className="flex gap-4 items-center">
          <DateRangeFilter
            startDate={startDate}
            endDate={endDate}
            onStartDateChange={setStartDate}
            onEndDateChange={setEndDate}
          />
          <AccountFilter
            value={selectedAccount}
            onChange={setSelectedAccount}
          />
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <BalanceCard selectedAccount={selectedAccount} />
        <ProfitGoalCard selectedAccount={selectedAccount} />
        
        <Card className="animate-scale-in">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total P&L</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {analytics?.overview?.totalPnL !== undefined
                ? `$${analytics.overview.totalPnL.toFixed(2)}`
                : analytics?.totalPnl !== undefined
                ? `$${analytics.totalPnl.toFixed(2)}`
                : "$0.00"}
            </div>
            <p className="text-xs text-muted-foreground">
              {analytics?.overview?.winRate !== undefined
                ? `Win Rate: ${analytics.overview.winRate.toFixed(1)}%`
                : analytics?.totalPnlPercent !== undefined
                ? `${analytics.totalPnlPercent >= 0 ? "+" : ""}${analytics.totalPnlPercent.toFixed(2)}%`
                : "0%"}
            </p>
          </CardContent>
        </Card>

        <Card className="animate-scale-in">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Win Rate</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {analytics?.overview?.winRate !== undefined
                ? `${analytics.overview.winRate.toFixed(1)}%`
                : analytics?.winRate !== undefined
                ? `${(analytics.winRate * 100).toFixed(1)}%`
                : "0%"}
            </div>
            <p className="text-xs text-muted-foreground">
              {analytics?.overview?.totalTrades || analytics?.totalTrades || 0} total trades
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Section */}
      {analytics && (
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="animate-scale-in">
            <CardHeader>
              <CardTitle>Equity Curve</CardTitle>
              <CardDescription>Running P&L over time</CardDescription>
            </CardHeader>
            <CardContent>
              {analytics.equityCurve && analytics.equityCurve.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={analytics.equityCurve}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="equity" stroke="#8884d8" name="Equity" />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-muted-foreground text-center py-12">No data available for equity curve</p>
              )}
            </CardContent>
          </Card>

          <Card className="animate-scale-in">
            <CardHeader>
              <CardTitle>Monthly P&L</CardTitle>
              <CardDescription>Profit and loss by month</CardDescription>
            </CardHeader>
            <CardContent>
              {analytics.monthlyPnL && Object.keys(analytics.monthlyPnL).length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={Object.entries(analytics.monthlyPnL).map(([month, pnl]) => ({
                    month,
                    pnl: Number((pnl as number).toFixed(2)),
                  })).sort((a, b) => a.month.localeCompare(b.month))}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="pnl" fill="#8884d8" name="P&L" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-muted-foreground text-center py-12">No monthly data available</p>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Additional Analytics */}
      {analytics && (
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="animate-scale-in">
            <CardHeader>
              <CardTitle>Performance Metrics</CardTitle>
              <CardDescription>Key trading statistics</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Average Win</span>
                <span className="font-semibold text-green-500">
                  ${analytics.overview?.avgWin?.toFixed(2) || analytics.avgWin?.toFixed(2) || "0.00"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Average Loss</span>
                <span className="font-semibold text-red-500">
                  ${analytics.overview?.avgLoss?.toFixed(2) || analytics.avgLoss?.toFixed(2) || "0.00"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Risk/Reward</span>
                <span className="font-semibold">
                  {analytics.overview?.profitFactor?.toFixed(2) || analytics.riskReward?.toFixed(2) || "0.00"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Consistency Score</span>
                <span className="font-semibold">
                  {analytics.overview?.consistencyScore?.toFixed(0) || analytics.consistencyScore?.toFixed(0) || "0"}%
                </span>
              </div>
            </CardContent>
          </Card>

          <Card className="animate-scale-in">
            <CardHeader>
              <CardTitle>Trade Types</CardTitle>
              <CardDescription>Breakdown by trade duration</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {analytics.tradeTypeStats && Object.entries(analytics.tradeTypeStats).map(([type, stats]: [string, any]) => (
                <div key={type} className="flex justify-between">
                  <span className="text-muted-foreground capitalize">{type}</span>
                  <span className="font-semibold">{stats?.count || 0}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}

