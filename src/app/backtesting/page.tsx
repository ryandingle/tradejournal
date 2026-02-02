"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts"
import { formatCurrency, formatPercent } from "@/lib/utils"
import { Play, TrendingUp, TrendingDown, Target, BarChart3 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { AccountFilter } from "@/components/filters/AccountFilter"
import { BacktestingChart } from "@/components/backtesting/BacktestingChart"

interface BacktestResult {
  totalTrades: number
  winningTrades: number
  losingTrades: number
  winRate: number
  totalPnL: number
  avgWin: number
  avgLoss: number
  profitFactor: number
  largestWin: number
  largestLoss: number
  maxDrawdown: number
  equityCurve: Array<{ date: string; equity: number }>
  monthlyPnL: Record<string, number>
  tradeResults: Array<{
    symbol: string
    entryDate: string
    exitDate: string
    entryPrice: number
    exitPrice: number
    pnl: number
    pnlPercent: number
  }>
}

export default function BacktestingPage() {
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState<BacktestResult | null>(null)
  const [strategy, setStrategy] = useState("all")
  const [customStrategy, setCustomStrategy] = useState("")
  const [availableStrategies, setAvailableStrategies] = useState<string[]>([])
  const [startDate, setStartDate] = useState("")
  const [endDate, setEndDate] = useState("")
  const [instrument, setInstrument] = useState("all")
  const [minWinRate, setMinWinRate] = useState("50")
  const [minProfitFactor, setMinProfitFactor] = useState("1.0")
  const [selectedAccount, setSelectedAccount] = useState<string | null>(null)

  useEffect(() => {
    // Set default date range (last 3 months)
    const end = new Date()
    const start = new Date()
    start.setMonth(start.getMonth() - 3)
    
    setStartDate(start.toISOString().split('T')[0])
    setEndDate(end.toISOString().split('T')[0])

    // Fetch available strategies
    fetch('/api/strategies')
      .then(res => res.json())
      .then(data => {
        if (data.strategies) {
          setAvailableStrategies(data.strategies)
        }
      })
      .catch(err => {
        console.error('Error fetching strategies:', err)
      })
  }, [])

  const runBacktest = async () => {
    if (!startDate || !endDate) {
      toast({
        title: "Error",
        description: "Please select start and end dates",
        variant: "destructive",
      })
      return
    }

    try {
      setLoading(true)
      const params = new URLSearchParams()
      const selectedStrategy = strategy === "custom" ? customStrategy : strategy
      if (selectedStrategy && selectedStrategy !== "all" && selectedStrategy.trim() !== "") {
        params.append("strategy", selectedStrategy.trim())
      } else {
        params.append("strategy", "all")
      }
      params.append("startDate", startDate)
      params.append("endDate", endDate)
      if (instrument !== "all") {
        params.append("instrument", instrument)
      }
      params.append("minWinRate", minWinRate)
      params.append("minProfitFactor", minProfitFactor)
      if (selectedAccount && selectedAccount !== "all") {
        if (selectedAccount === "null") {
          params.append("brokerAccountId", "null")
        } else {
          params.append("brokerAccountId", selectedAccount)
        }
      }

      const response = await fetch(`/api/backtesting?${params.toString()}`)
      if (response.ok) {
        const data = await response.json()
        setResults(data)
        toast({
          title: "Success",
          description: `Backtest completed: ${data.totalTrades} trades analyzed`,
        })
      } else {
        const error = await response.json()
        toast({
          title: "Error",
          description: error.error || "Failed to run backtest",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Error running backtest:", error)
      toast({
        title: "Error",
        description: "An error occurred while running the backtest",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const monthlyData = results?.monthlyPnL 
    ? Object.entries(results.monthlyPnL).map(([month, pnl]) => ({
        month,
        pnl: Number(pnl.toFixed(2)),
      })).sort((a, b) => a.month.localeCompare(b.month))
    : []

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold">Strategy Backtesting</h1>
        <p className="text-muted-foreground">Test your trading strategies on historical data</p>
      </div>

      {/* Backtest Configuration */}
      <Card>
        <CardHeader>
          <CardTitle>Backtest Configuration</CardTitle>
          <CardDescription>Configure parameters for your strategy backtest</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="strategy">Strategy</Label>
              <Select value={strategy} onValueChange={setStrategy}>
                <SelectTrigger>
                  <SelectValue placeholder="Select strategy" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Strategies</SelectItem>
                  {availableStrategies.length > 0 ? (
                    availableStrategies.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))
                  ) : (
                    <SelectItem value="custom" disabled>
                      No strategies found. Enter custom strategy below.
                    </SelectItem>
                  )}
                  <SelectItem value="custom">Custom Strategy...</SelectItem>
                </SelectContent>
              </Select>
              {strategy === "custom" && (
                <Input
                  id="customStrategy"
                  placeholder="Enter strategy name (e.g., Breakout, Mean Reversion)"
                  value={customStrategy}
                  onChange={(e) => setCustomStrategy(e.target.value)}
                  className="mt-2"
                />
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="instrument">Instrument Type</Label>
              <Select value={instrument} onValueChange={setInstrument}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Instruments</SelectItem>
                  <SelectItem value="Stock">Stock</SelectItem>
                  <SelectItem value="Forex">Forex</SelectItem>
                  <SelectItem value="Crypto">Crypto</SelectItem>
                  <SelectItem value="Futures">Futures</SelectItem>
                  <SelectItem value="Options">Options</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="startDate">Start Date *</Label>
              <Input
                id="startDate"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="endDate">End Date *</Label>
              <Input
                id="endDate"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="minWinRate">Minimum Win Rate (%)</Label>
              <Input
                id="minWinRate"
                type="number"
                min="0"
                max="100"
                value={minWinRate}
                onChange={(e) => setMinWinRate(e.target.value)}
                placeholder="50"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="minProfitFactor">Minimum Profit Factor</Label>
              <Input
                id="minProfitFactor"
                type="number"
                min="0"
                step="0.1"
                value={minProfitFactor}
                onChange={(e) => setMinProfitFactor(e.target.value)}
                placeholder="1.0"
              />
            </div>
            <div className="space-y-2">
              <AccountFilter
                value={selectedAccount}
                onChange={setSelectedAccount}
                label="Account"
              />
            </div>
          </div>
          <Button 
            onClick={runBacktest} 
            disabled={loading || !startDate || !endDate}
            className="w-full md:w-auto"
          >
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Running Backtest...
              </>
            ) : (
              <>
                <Play className="h-4 w-4 mr-2" />
                Run Backtest
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Backtest Results */}
      {results && (
        <div className="space-y-6">
          {/* Summary Cards */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total P&L</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className={`text-2xl font-bold ${results.totalPnL >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                  {formatCurrency(results.totalPnL)}
                </div>
                <p className="text-xs text-muted-foreground">
                  {results.totalTrades} trades
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Win Rate</CardTitle>
                <Target className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {results.winRate.toFixed(1)}%
                </div>
                <p className="text-xs text-muted-foreground">
                  {results.winningTrades} wins / {results.losingTrades} losses
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Profit Factor</CardTitle>
                <BarChart3 className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {results.profitFactor.toFixed(2)}
                </div>
                <p className="text-xs text-muted-foreground">
                  Avg Win: {formatCurrency(results.avgWin)}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Max Drawdown</CardTitle>
                <TrendingDown className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-red-400">
                  {formatCurrency(results.maxDrawdown)}
                </div>
                <p className="text-xs text-muted-foreground">
                  Largest loss: {formatCurrency(results.largestLoss)}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Charts */}
          <Tabs defaultValue="equity" className="space-y-4">
            <TabsList>
              <TabsTrigger value="equity">Equity Curve</TabsTrigger>
              <TabsTrigger value="monthly">Monthly P&L</TabsTrigger>
              <TabsTrigger value="trades">Trade Results</TabsTrigger>
            </TabsList>

            <TabsContent value="equity">
              <BacktestingChart
                equityCurve={results.equityCurve || []}
                title="Equity Curve"
                height={500}
              />
            </TabsContent>

            <TabsContent value="monthly">
              <Card>
                <CardHeader>
                  <CardTitle>Monthly P&L</CardTitle>
                  <CardDescription>Profit and loss by month</CardDescription>
                </CardHeader>
                <CardContent>
                  {monthlyData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={400}>
                      <BarChart data={monthlyData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="month" />
                        <YAxis />
                        <Tooltip formatter={(value: any) => formatCurrency(value)} />
                        <Legend />
                        <Bar dataKey="pnl" fill="#8884d8" name="P&L" />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <p className="text-muted-foreground text-center py-12">No monthly data</p>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="trades">
              <Card>
                <CardHeader>
                  <CardTitle>Trade Results</CardTitle>
                  <CardDescription>Individual trade performance</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b">
                          <th className="text-left p-2">Symbol</th>
                          <th className="text-left p-2">Entry Date</th>
                          <th className="text-left p-2">Exit Date</th>
                          <th className="text-right p-2">Entry Price</th>
                          <th className="text-right p-2">Exit Price</th>
                          <th className="text-right p-2">P&L</th>
                          <th className="text-right p-2">P&L %</th>
                        </tr>
                      </thead>
                      <tbody>
                        {results.tradeResults.map((trade, idx) => (
                          <tr key={idx} className="border-b hover:bg-muted/50">
                            <td className="p-2 font-medium">{trade.symbol}</td>
                            <td className="p-2">{new Date(trade.entryDate).toLocaleDateString()}</td>
                            <td className="p-2">{new Date(trade.exitDate).toLocaleDateString()}</td>
                            <td className="p-2 text-right">{formatCurrency(trade.entryPrice)}</td>
                            <td className="p-2 text-right">{formatCurrency(trade.exitPrice)}</td>
                            <td className={`p-2 text-right font-semibold ${trade.pnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                              {formatCurrency(trade.pnl)}
                            </td>
                            <td className={`p-2 text-right ${trade.pnlPercent >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                              {formatPercent(trade.pnlPercent)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      )}
    </div>
  )
}

