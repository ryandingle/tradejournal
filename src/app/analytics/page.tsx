"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { AccountFilter } from "@/components/filters/AccountFilter"
import { formatCurrency, formatPercent } from "@/lib/utils"
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts"

interface Analytics {
  overview: {
    totalTrades: number
    openTrades: number
    winningTrades: number
    losingTrades: number
    winRate: number
    totalPnL: number
    avgWin: number
    avgLoss: number
    profitFactor: number
    largestWin: number
    largestLoss: number
    consistencyScore: number
  }
  strategyStats: Record<string, any>
  instrumentStats: Record<string, any>
  tradeTypeStats: Record<string, { count: number; totalPnL: number; avgDuration: number }>
  monthlyPnL: Record<string, number>
  equityCurve: Array<{ date: string; equity: number }>
}

export default function AnalyticsPage() {
  const [analytics, setAnalytics] = useState<Analytics | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedAccount, setSelectedAccount] = useState<string | null>(null)

  useEffect(() => {
    fetchAnalytics()
  }, [selectedAccount])

  const fetchAnalytics = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      if (selectedAccount && selectedAccount !== "all") {
        if (selectedAccount === "null") {
          params.append("brokerAccountId", "null")
        } else {
          params.append("brokerAccountId", selectedAccount)
        }
      }
      
      const response = await fetch(`/api/analytics?${params.toString()}`)
      const data = await response.json()
      setAnalytics(data)
    } catch (error) {
      console.error("Error fetching analytics:", error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="text-center py-12 animate-fade-in">
        <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        <p className="mt-4 text-muted-foreground">Loading...</p>
      </div>
    )
  }

  if (!analytics) {
    return <div className="text-center py-12 text-muted-foreground animate-fade-in">No data available</div>
  }

  const { overview, strategyStats, instrumentStats, tradeTypeStats, monthlyPnL, equityCurve } = analytics

  // Provide safe defaults if analytics data is missing
  const safeOverview = overview || {
    totalTrades: 0,
    openTrades: 0,
    winningTrades: 0,
    losingTrades: 0,
    winRate: 0,
    totalPnL: 0,
    avgWin: 0,
    avgLoss: 0,
    profitFactor: 0,
    largestWin: 0,
    largestLoss: 0,
    consistencyScore: 0,
  }

  const safeTradeTypeStats = tradeTypeStats || {}

  // Prepare chart data with null checks
  const monthlyData = monthlyPnL ? Object.entries(monthlyPnL).map(([month, pnl]) => ({
    month,
    pnl: Number(pnl.toFixed(2)),
  })).sort((a, b) => a.month.localeCompare(b.month)) : []

  const strategyData = strategyStats ? Object.entries(strategyStats).map(([name, stats]) => ({
    name,
    trades: stats.trades || 0,
    wins: stats.wins || 0,
    winRate: stats.trades > 0 ? (stats.wins / stats.trades) * 100 : 0,
    pnl: Number((stats.pnl || 0).toFixed(2)),
  })) : []

  const instrumentData = instrumentStats ? Object.entries(instrumentStats).map(([name, stats]) => ({
    name,
    trades: stats.trades || 0,
    wins: stats.wins || 0,
    winRate: stats.trades > 0 ? (stats.wins / stats.trades) * 100 : 0,
    pnl: Number((stats.pnl || 0).toFixed(2)),
  })) : []

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Analytics</h1>
          <p className="text-muted-foreground">Detailed performance analysis</p>
        </div>
        <div className="w-64">
          <AccountFilter value={selectedAccount} onChange={setSelectedAccount} />
        </div>
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="strategies">Strategies</TabsTrigger>
          <TabsTrigger value="instruments">Instruments</TabsTrigger>
          <TabsTrigger value="tradeTypes">Trade Types</TabsTrigger>
          <TabsTrigger value="charts">Charts</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium">Total P&L</CardTitle>
              </CardHeader>
              <CardContent>
                <div className={`text-2xl font-bold ${safeOverview.totalPnL >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {formatCurrency(safeOverview.totalPnL)}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium">Win Rate</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{safeOverview.winRate.toFixed(1)}%</div>
                <p className="text-xs text-muted-foreground">
                  {safeOverview.winningTrades} wins / {safeOverview.losingTrades} losses
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium">Profit Factor</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{safeOverview.profitFactor.toFixed(2)}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium">Total Trades</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{safeOverview.totalTrades}</div>
                <p className="text-xs text-muted-foreground">
                  {safeOverview.openTrades} open positions
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Consistency Score</CardTitle>
                <CardDescription>Measures trading consistency based on P&L variance, win rate stability, and trade frequency</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col items-center justify-center">
                  <div className="relative w-32 h-32 mb-4">
                    <svg className="transform -rotate-90 w-32 h-32">
                      <circle
                        cx="64"
                        cy="64"
                        r="56"
                        stroke="currentColor"
                        strokeWidth="8"
                        fill="transparent"
                        className="text-gray-200"
                      />
                      <circle
                        cx="64"
                        cy="64"
                        r="56"
                        stroke="currentColor"
                        strokeWidth="8"
                        fill="transparent"
                        strokeDasharray={`${(safeOverview.consistencyScore / 100) * 351.86} 351.86`}
                        className={safeOverview.consistencyScore >= 70 ? 'text-green-600' : safeOverview.consistencyScore >= 50 ? 'text-yellow-600' : 'text-red-600'}
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <div className={`text-3xl font-bold ${safeOverview.consistencyScore >= 70 ? 'text-green-600' : safeOverview.consistencyScore >= 50 ? 'text-yellow-600' : 'text-red-600'}`}>
                        {safeOverview.consistencyScore.toFixed(0)}
                      </div>
                      <div className="text-xs text-muted-foreground">/ 100</div>
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground text-center">
                    {safeOverview.consistencyScore >= 70 
                      ? 'Excellent consistency' 
                      : safeOverview.consistencyScore >= 50 
                      ? 'Good consistency' 
                      : safeOverview.consistencyScore >= 30
                      ? 'Moderate consistency'
                      : 'Low consistency - focus on reducing variance'}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Average Win</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-green-600">
                  {formatCurrency(safeOverview.avgWin)}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Average Loss</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-red-600">
                  {formatCurrency(safeOverview.avgLoss)}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="strategies" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Strategy Performance</CardTitle>
              <CardDescription>Performance breakdown by trading strategy</CardDescription>
            </CardHeader>
            <CardContent>
              {strategyData.length === 0 ? (
                <p className="text-muted-foreground">No strategy data available</p>
              ) : (
                <div className="space-y-4">
                  {strategyData.map((strategy) => (
                    <div key={strategy.name} className="border-b pb-4 last:border-0">
                      <div className="flex justify-between items-center">
                        <div>
                          <h3 className="font-semibold">{strategy.name}</h3>
                          <p className="text-sm text-muted-foreground">
                            {strategy.trades} trades • {strategy.winRate.toFixed(1)}% win rate
                          </p>
                        </div>
                        <div className={`text-lg font-bold ${strategy.pnl >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {formatCurrency(strategy.pnl)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="instruments" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Instrument Performance</CardTitle>
              <CardDescription>Performance breakdown by instrument type</CardDescription>
            </CardHeader>
            <CardContent>
              {instrumentData.length === 0 ? (
                <p className="text-muted-foreground">No instrument data available</p>
              ) : (
                <div className="space-y-4">
                  {instrumentData.map((instrument) => (
                    <div key={instrument.name} className="border-b pb-4 last:border-0">
                      <div className="flex justify-between items-center">
                        <div>
                          <h3 className="font-semibold">{instrument.name}</h3>
                          <p className="text-sm text-muted-foreground">
                            {instrument.trades} trades • {instrument.winRate.toFixed(1)}% win rate
                          </p>
                        </div>
                        <div className={`text-lg font-bold ${instrument.pnl >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {formatCurrency(instrument.pnl)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="tradeTypes" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Trade Type Performance</CardTitle>
              <CardDescription>Performance breakdown by trade duration (Scalp, Day Trade, Swing, Position)</CardDescription>
            </CardHeader>
            <CardContent>
              {(!safeTradeTypeStats || Object.keys(safeTradeTypeStats).length === 0) ? (
                <p className="text-muted-foreground">No trade type data available</p>
              ) : (
                <div className="space-y-4">
                  {Object.entries(safeTradeTypeStats)
                    .filter(([_, stats]) => stats && stats.count > 0)
                    .map(([type, stats]) => {
                      const winRate = stats.count > 0 ? (stats.totalPnL >= 0 ? 100 : 0) : 0 // Simplified for now
                      const avgDurationFormatted = stats.avgDuration < 1 
                        ? `${(stats.avgDuration * 60).toFixed(0)} min`
                        : stats.avgDuration < 24
                        ? `${stats.avgDuration.toFixed(1)} hrs`
                        : `${(stats.avgDuration / 24).toFixed(1)} days`
                      
                      return (
                        <div key={type} className="border-b pb-4 last:border-0">
                          <div className="flex justify-between items-center">
                            <div>
                              <h3 className="font-semibold flex items-center gap-2">
                                {type}
                                <span className="px-2 py-0.5 rounded text-xs bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300">
                                  {stats.count} trades
                                </span>
                              </h3>
                              <p className="text-sm text-muted-foreground">
                                Avg Duration: {avgDurationFormatted}
                              </p>
                            </div>
                            <div className={`text-lg font-bold ${stats.totalPnL >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                              {formatCurrency(stats.totalPnL)}
                            </div>
                          </div>
                        </div>
                      )
                    })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

            <TabsContent value="charts" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Equity Curve</CardTitle>
                  <CardDescription>Running P&L over time</CardDescription>
                </CardHeader>
                <CardContent>
                  {(!equityCurve || equityCurve.length === 0) ? (
                    <p className="text-muted-foreground">No data available for equity curve</p>
                  ) : (
                    <ResponsiveContainer width="100%" height={300}>
                      <LineChart data={equityCurve}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="date" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Line type="monotone" dataKey="equity" stroke="#8884d8" name="Equity" />
                      </LineChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Monthly P&L</CardTitle>
                  <CardDescription>Profit and loss by month</CardDescription>
                </CardHeader>
                <CardContent>
                  {monthlyData.length === 0 ? (
                    <p className="text-muted-foreground">No monthly data available</p>
                  ) : (
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={monthlyData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="month" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="pnl" fill="#8884d8" name="P&L" />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
      </Tabs>
    </div>
  )
}

