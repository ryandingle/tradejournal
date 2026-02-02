"use client"

import { useEffect, useRef, useState } from "react"
import { createChart, IChartApi, ISeriesApi, ColorType, LineStyle, CandlestickSeries, createSeriesMarkers } from "lightweight-charts"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { formatCurrency, formatDate } from "@/lib/utils"

interface TradingViewChartProps {
  symbol: string
  entryDate: string
  exitDate?: string
  entryPrice: number
  exitPrice?: number
  direction: "Long" | "Short"
  height?: number
}

export function TradingViewChart({ 
  symbol, 
  entryDate, 
  exitDate, 
  entryPrice, 
  exitPrice, 
  direction,
  height = 400 
}: TradingViewChartProps) {
  const chartContainerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<IChartApi | null>(null)
  const seriesRef = useRef<ISeriesApi<"Candlestick"> | null>(null)
  const markersRef = useRef<any>(null)
  const [loading, setLoading] = useState(true)
  const [timeframe, setTimeframe] = useState("15m")

  // Generate candlestick data based on timeframe
  const generateCandlestickData = (tf: string) => {
    const startDate = new Date(entryDate)
    const endDate = exitDate ? new Date(exitDate) : new Date()
    const totalMs = endDate.getTime() - startDate.getTime()
    
    // Calculate interval in milliseconds based on timeframe
    const timeframeMs: Record<string, number> = {
      "1s": 1000,
      "5s": 5000,
      "15s": 15000,
      "30s": 30000,
      "1m": 60000,
      "5m": 300000,
      "15m": 900000,
      "30m": 1800000,
      "1h": 3600000,
      "4h": 14400000,
      "1d": 86400000,
    }
    
    const intervalMs = timeframeMs[tf] || 900000 // Default to 15m
    const intervals = Math.max(10, Math.min(500, Math.ceil(totalMs / intervalMs)))
    
    const candlestickData: any[] = []
    const basePrice = entryPrice
    const priceChange = exitPrice ? exitPrice - entryPrice : 0
    
    let currentPrice = basePrice
    const seenTimestamps = new Set<number>()
    
    for (let i = 0; i < intervals; i++) {
      const timestamp = Math.floor((startDate.getTime() + (intervalMs * i)) / 1000)
      
      // Ensure unique timestamps
      let uniqueTimestamp = timestamp
      while (seenTimestamps.has(uniqueTimestamp)) {
        uniqueTimestamp++
      }
      seenTimestamps.add(uniqueTimestamp)
      
      const progress = i / intervals
      const trend = priceChange * progress
      const volatility = (Math.random() - 0.5) * 0.015
      const change = (basePrice * volatility) + (trend / intervals)
      
      const open = currentPrice
      const close = basePrice + trend + (basePrice * volatility)
      const high = Math.max(open, close) + Math.abs(change) * 0.3
      const low = Math.min(open, close) - Math.abs(change) * 0.3
      
      currentPrice = close
      
      candlestickData.push({
        time: uniqueTimestamp,
        open: Number(open.toFixed(2)),
        high: Number(high.toFixed(2)),
        low: Number(low.toFixed(2)),
        close: Number(close.toFixed(2)),
      })
    }
    
    // Ensure data is sorted by time (ascending)
    candlestickData.sort((a, b) => a.time - b.time)
    return candlestickData
  }

  // Fetch real market data or use generated data as fallback
  const fetchMarketData = async (tf: string) => {
    try {
      const params = new URLSearchParams({
        symbol,
        startDate: entryDate,
        endDate: exitDate || new Date().toISOString(),
        interval: tf,
        provider: 'yahoo_finance', // Default to Yahoo Finance (free)
      })

      const response = await fetch(`/api/market-data?${params}`)
      const result = await response.json()

      if (result.success && result.data && result.data.length > 0) {
        return result.data
      }
    } catch (error) {
      console.error('Error fetching market data:', error)
    }
    
    // Fallback to generated data
    return generateCandlestickData(tf)
  }

  useEffect(() => {
    if (!chartContainerRef.current) return

    let isMounted = true

    const initializeChart = async () => {
      try {
        setLoading(true)

        // Create chart with Tradezella-like styling
        const chart = createChart(chartContainerRef.current!, {
          layout: {
            background: { type: ColorType.Solid, color: '#0f172a' },
            textColor: '#94a3b8',
          },
          grid: {
            vertLines: { 
              color: '#1e293b',
              style: 0,
            },
            horzLines: { 
              color: '#1e293b',
              style: 0,
            },
          },
          width: chartContainerRef.current!.clientWidth,
          height: height,
          timeScale: {
            timeVisible: true,
            secondsVisible: false,
            borderColor: '#334155',
            rightOffset: 12,
            barSpacing: 3,
          },
          rightPriceScale: {
            borderColor: '#334155',
            scaleMargins: {
              top: 0.1,
              bottom: 0.1,
            },
          },
          crosshair: {
            mode: 1,
            vertLine: {
              color: '#475569',
              width: 1,
              style: 2,
            },
            horzLine: {
              color: '#475569',
              width: 1,
              style: 2,
            },
          },
        })

        if (!isMounted) {
          chart.remove()
          return
        }

        chartRef.current = chart

        // Fetch real market data or use generated data
        const candlestickData = await fetchMarketData(timeframe)

        // Add candlestick series
        const candlestickSeries = chart.addSeries(CandlestickSeries, {
          upColor: '#10b981',
          downColor: '#ef4444',
          borderVisible: false,
          wickUpColor: '#10b981',
          wickDownColor: '#ef4444',
          priceLineVisible: false,
          lastValueVisible: true,
        })

        seriesRef.current = candlestickSeries
        candlestickSeries.setData(candlestickData)

        // Add entry price line
        const entryTime = new Date(entryDate).getTime() / 1000
        candlestickSeries.createPriceLine({
          price: entryPrice,
          color: direction === 'Long' ? '#3b82f6' : '#ef4444',
          lineWidth: 2,
          lineStyle: LineStyle.Dashed,
          axisLabelVisible: true,
          title: direction === 'Long' ? 'Long Entry' : 'Short Entry',
        })

        // Add exit price line
        if (exitDate && exitPrice) {
          candlestickSeries.createPriceLine({
            price: exitPrice,
            color: '#f59e0b',
            lineWidth: 2,
            lineStyle: LineStyle.Dashed,
            axisLabelVisible: true,
            title: 'Exit',
          })
        }

        // Add markers for entry and exit using v5 API
        const markers: any[] = [
          {
            time: entryTime,
            position: direction === 'Long' ? 'belowBar' : 'aboveBar',
            color: direction === 'Long' ? '#3b82f6' : '#ef4444',
            shape: direction === 'Long' ? 'arrowUp' : 'arrowDown',
            text: `${direction} Entry: ${formatCurrency(entryPrice)}`,
          },
        ]

        if (exitDate && exitPrice) {
          markers.push({
            time: new Date(exitDate).getTime() / 1000,
            position: direction === 'Long' ? 'aboveBar' : 'belowBar',
            color: '#f59e0b',
            shape: direction === 'Long' ? 'arrowDown' : 'arrowUp',
            text: `Exit: ${formatCurrency(exitPrice)}`,
          })
        }

        markersRef.current = createSeriesMarkers(candlestickSeries, markers)

        chart.timeScale().fitContent()
        
        if (isMounted) {
          setLoading(false)
        }

        // Handle resize
        const handleResize = () => {
          if (chartContainerRef.current && chartRef.current) {
            chartRef.current.applyOptions({ width: chartContainerRef.current.clientWidth })
          }
        }

        window.addEventListener('resize', handleResize)

        return () => {
          window.removeEventListener('resize', handleResize)
          if (chartRef.current) {
            chartRef.current.remove()
          }
        }
      } catch (error) {
        console.error('Error initializing chart:', error)
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    initializeChart()

    return () => {
      isMounted = false
      if (chartRef.current) {
        chartRef.current.remove()
        chartRef.current = null
      }
    }
  }, [symbol, entryDate, exitDate, entryPrice, exitPrice, direction, height, timeframe])

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Price Chart - {symbol}</CardTitle>
          <CardDescription>Loading chart...</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-64 flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="bg-slate-900 border-slate-800">
      <CardHeader className="border-b border-slate-800">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-slate-100">{symbol}</CardTitle>
            <CardDescription className="text-slate-400">
              {formatDate(entryDate)} {exitDate && `→ ${formatDate(exitDate)}`}
            </CardDescription>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-sm">
              <div className={`w-3 h-3 rounded-full ${direction === 'Long' ? 'bg-blue-500' : 'bg-red-500'}`}></div>
              <span className="text-slate-300 font-medium">{direction}</span>
            </div>
            <Select value={timeframe} onValueChange={setTimeframe}>
              <SelectTrigger className="w-24 h-8 bg-slate-800 border-slate-700 text-slate-200">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-slate-800 border-slate-700">
                <SelectItem value="1m">1m</SelectItem>
                <SelectItem value="5m">5m</SelectItem>
                <SelectItem value="15m">15m</SelectItem>
                <SelectItem value="30m">30m</SelectItem>
                <SelectItem value="1h">1h</SelectItem>
                <SelectItem value="4h">4h</SelectItem>
                <SelectItem value="1d">1d</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <div ref={chartContainerRef} className="w-full" style={{ height: `${height}px` }} />
        <div className="p-4 border-t border-slate-800 bg-slate-950">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <p className="text-slate-400 text-xs mb-1">Entry Price</p>
              <p className={`font-semibold ${direction === 'Long' ? 'text-blue-400' : 'text-red-400'}`}>
                {formatCurrency(entryPrice)}
              </p>
            </div>
            {exitPrice && (
              <>
                <div>
                  <p className="text-slate-400 text-xs mb-1">Exit Price</p>
                  <p className="font-semibold text-amber-400">
                    {formatCurrency(exitPrice)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400 text-xs mb-1">P&L</p>
                  <p className={`font-semibold ${(exitPrice - entryPrice) * (direction === 'Long' ? 1 : -1) >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {formatCurrency((exitPrice - entryPrice) * (direction === 'Long' ? 1 : -1))}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400 text-xs mb-1">Return</p>
                  <p className={`font-semibold ${(exitPrice - entryPrice) * (direction === 'Long' ? 1 : -1) >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {(((exitPrice - entryPrice) / entryPrice) * 100 * (direction === 'Long' ? 1 : -1)).toFixed(2)}%
                  </p>
                </div>
              </>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

