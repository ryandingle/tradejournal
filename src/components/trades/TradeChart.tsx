"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine } from "recharts"
import { formatCurrency, formatDate } from "@/lib/utils"

interface TradeChartProps {
  symbol: string
  entryDate: string
  exitDate?: string
  entryPrice: number
  exitPrice?: number
  direction: "Long" | "Short"
}

export function TradeChart({ symbol, entryDate, exitDate, entryPrice, exitPrice, direction }: TradeChartProps) {
  const [priceData, setPriceData] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchPriceData()
  }, [symbol, entryDate, exitDate])

  const fetchPriceData = async () => {
    try {
      setLoading(true)
      // For now, we'll generate mock data based on entry/exit prices
      // In production, you'd fetch real historical data from an API
      const startDate = new Date(entryDate)
      const endDate = exitDate ? new Date(exitDate) : new Date()
      const days = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24))
      
      // Generate mock price data
      const data: any[] = []
      const basePrice = entryPrice
      const priceChange = exitPrice ? exitPrice - entryPrice : 0
      
      for (let i = 0; i <= Math.max(days, 1); i++) {
        const date = new Date(startDate)
        date.setDate(date.getDate() + i)
        
        // Simulate price movement
        const progress = days > 0 ? i / days : 0
        const volatility = (Math.random() - 0.5) * 0.02 // 2% volatility
        const price = basePrice + (priceChange * progress) + (basePrice * volatility)
        
        data.push({
          date: date.toISOString().split('T')[0],
          price: Number(price.toFixed(2)),
          timestamp: date.getTime(),
        })
      }
      
      setPriceData(data)
    } catch (error) {
      console.error("Error fetching price data:", error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Price Chart</CardTitle>
          <CardDescription>Loading chart data...</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-64 flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (priceData.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Price Chart</CardTitle>
          <CardDescription>No chart data available</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-64 flex items-center justify-center text-muted-foreground">
            <p>Chart data not available for {symbol}</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  // Find entry and exit points in the data
  const entryPoint = priceData.find(d => d.date === entryDate.split('T')[0]) || priceData[0]
  const exitPoint = exitDate ? priceData.find(d => d.date === exitDate.split('T')[0]) : null

  return (
    <Card>
      <CardHeader>
        <CardTitle>Price Chart - {symbol}</CardTitle>
        <CardDescription>
          {formatDate(entryDate)} {exitDate && `to ${formatDate(exitDate)}`}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={400}>
          <LineChart data={priceData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
            <XAxis 
              dataKey="date" 
              tick={{ fill: '#9CA3AF' }}
              tickFormatter={(value) => {
                const date = new Date(value)
                return `${date.getMonth() + 1}/${date.getDate()}`
              }}
            />
            <YAxis 
              tick={{ fill: '#9CA3AF' }}
              tickFormatter={(value) => formatCurrency(value).replace('$', '')}
            />
            <Tooltip
              contentStyle={{ backgroundColor: '#1F2937', border: '1px solid #374151', borderRadius: '8px' }}
              labelStyle={{ color: '#F3F4F6' }}
              formatter={(value: any) => formatCurrency(value)}
              labelFormatter={(label) => formatDate(label)}
            />
            <Legend />
            <Line 
              type="monotone" 
              dataKey="price" 
              stroke="#8B5CF6" 
              strokeWidth={2}
              dot={false}
              name="Price"
            />
            {/* Entry Point */}
            <ReferenceLine
              x={entryPoint?.date}
              stroke="#10B981"
              strokeWidth={2}
              strokeDasharray="5 5"
              label={{ value: `Entry: ${formatCurrency(entryPrice)}`, position: "top", fill: "#10B981" }}
            />
            {/* Exit Point */}
            {exitPoint && exitPrice && (
              <ReferenceLine
                x={exitPoint.date}
                stroke="#EF4444"
                strokeWidth={2}
                strokeDasharray="5 5"
                label={{ value: `Exit: ${formatCurrency(exitPrice)}`, position: "bottom", fill: "#EF4444" }}
              />
            )}
          </LineChart>
        </ResponsiveContainer>
        <div className="mt-4 flex gap-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-4 h-0.5 bg-green-500"></div>
            <span className="text-muted-foreground">Entry: {formatCurrency(entryPrice)}</span>
          </div>
          {exitPrice && (
            <div className="flex items-center gap-2">
              <div className="w-4 h-0.5 bg-red-500"></div>
              <span className="text-muted-foreground">Exit: {formatCurrency(exitPrice)}</span>
            </div>
          )}
          <div className="flex items-center gap-2">
            <div className="w-4 h-0.5 bg-purple-500"></div>
            <span className="text-muted-foreground">Price Movement</span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

