"use client"

import { useEffect, useRef, useState } from "react"
import { createChart, IChartApi, ISeriesApi, ColorType, LineStyle, CandlestickSeries, createSeriesMarkers } from "lightweight-charts"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Play, Pause, SkipBack, SkipForward, RotateCcw } from "lucide-react"
import { formatCurrency, formatDate } from "@/lib/utils"
import { Slider } from "@/components/ui/slider"

interface TradingViewReplayProps {
  symbol: string
  entryDate: string
  exitDate?: string
  entryPrice: number
  exitPrice?: number
  direction: "Long" | "Short"
  quantity?: number
  instrument?: string
  commission?: number
  fees?: number
}

export function TradingViewReplay({ 
  symbol, 
  entryDate, 
  exitDate, 
  entryPrice, 
  exitPrice, 
  direction,
  quantity = 1,
  instrument = "Stock",
  commission = 0,
  fees = 0,
}: TradingViewReplayProps) {
  const chartContainerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<IChartApi | null>(null)
  const seriesRef = useRef<ISeriesApi<"Candlestick"> | null>(null)
  const markersRef = useRef<any>(null)
  const [priceData, setPriceData] = useState<any[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [playbackSpeed, setPlaybackSpeed] = useState(1)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    generatePriceData()
  }, [symbol, entryDate, exitDate, entryPrice, exitPrice])

  useEffect(() => {
    if (isPlaying && currentIndex < priceData.length - 1) {
      intervalRef.current = setInterval(() => {
        setCurrentIndex((prev) => {
          if (prev >= priceData.length - 1) {
            setIsPlaying(false)
            return prev
          }
          return prev + 1
        })
      }, 1000 / playbackSpeed)
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
      if (currentIndex >= priceData.length - 1) {
        setIsPlaying(false)
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [isPlaying, currentIndex, priceData.length, playbackSpeed])

  // Initialize chart (only when priceData changes)
  useEffect(() => {
    if (!chartContainerRef.current || priceData.length === 0) return

    // Create chart with Tradezella-like styling
    const chart = createChart(chartContainerRef.current, {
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
      width: chartContainerRef.current.clientWidth,
      height: 400,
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

    chartRef.current = chart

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

    // Add entry price line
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

    // Initialize markers
    markersRef.current = createSeriesMarkers(candlestickSeries, [])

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
      markersRef.current = null
    }
  }, [priceData, entryPrice, exitPrice, exitDate])

  // Update chart data and markers when currentIndex changes
  useEffect(() => {
    if (!seriesRef.current || priceData.length === 0) return

    // Update chart with current data
    const currentData = priceData.slice(0, currentIndex + 1)
    seriesRef.current.setData(currentData)

    // Update current position marker
    if (currentData.length > 0 && markersRef.current) {
      const currentPoint = currentData[currentData.length - 1]
      const markers = [
        {
          time: currentPoint.time,
          position: 'inBar' as const,
          color: '#f59e0b',
          shape: 'circle' as const,
          size: 1,
        },
      ]
      markersRef.current.setMarkers(markers)
    } else if (markersRef.current) {
      markersRef.current.setMarkers([])
    }

    // Fit content
    if (chartRef.current) {
      chartRef.current.timeScale().fitContent()
    }
  }, [currentIndex, priceData])

  const generatePriceData = () => {
    const startDate = new Date(entryDate)
    const endDate = exitDate ? new Date(exitDate) : new Date()
    const totalMs = endDate.getTime() - startDate.getTime()
    const intervals = Math.min(100, Math.max(10, Math.ceil(totalMs / (1000 * 60 * 5))))
    
    const data: any[] = []
    const basePrice = entryPrice
    const priceChange = exitPrice ? exitPrice - entryPrice : 0
    let currentPrice = basePrice
    
    // Use a Set to track unique timestamps
    const seenTimestamps = new Set<number>()
    
    for (let i = 0; i < intervals; i++) {
      const progress = i / intervals
      // Ensure unique timestamps by adding a small offset if needed
      let timestamp = Math.floor((startDate.getTime() + (totalMs * progress)) / 1000)
      
      // If timestamp already exists, increment it
      while (seenTimestamps.has(timestamp)) {
        timestamp++
      }
      seenTimestamps.add(timestamp)
      
      const volatility = (Math.random() - 0.5) * 0.01
      const trend = priceChange * progress
      const change = (basePrice * volatility) + (trend / intervals)
      
      const open = currentPrice
      const close = basePrice + trend + (basePrice * volatility * (1 - Math.abs(progress - 0.5) * 2))
      const high = Math.max(open, close) + Math.abs(change) * 0.3
      const low = Math.min(open, close) - Math.abs(change) * 0.3
      
      currentPrice = close
      
      data.push({
        time: timestamp,
        open: Number(open.toFixed(2)),
        high: Number(high.toFixed(2)),
        low: Number(low.toFixed(2)),
        close: Number(close.toFixed(2)),
      })
    }
    
    // Ensure data is sorted by time (ascending)
    data.sort((a, b) => a.time - b.time)
    
    setPriceData(data)
    setCurrentIndex(0)
    setIsPlaying(false)
  }

  const handlePlayPause = () => {
    if (currentIndex >= priceData.length - 1) {
      setCurrentIndex(0)
    }
    setIsPlaying(!isPlaying)
  }

  const handleReset = () => {
    setCurrentIndex(0)
    setIsPlaying(false)
  }

  const handleSeek = (index: number) => {
    setCurrentIndex(Math.max(0, Math.min(priceData.length - 1, index)))
  }

  // Calculate contract multiplier for futures
  const getContractMultiplier = (): number => {
    if (instrument !== 'Futures') {
      if (instrument === 'Forex') {
        return 100000 // 1 lot = 100,000 units
      }
      return 1
    }

    const futuresMultipliers: Record<string, number> = {
      // E-mini contracts
      ES: 50,   // E-mini S&P 500
      NQ: 20,   // E-mini NASDAQ
      YM: 5,    // E-mini Dow
      RTY: 50,  // E-mini Russell 2000
      // E-micro contracts
      MES: 5,   // E-micro S&P 500
      MNQ: 2,   // E-micro NASDAQ
      MYM: 0.5, // E-micro Dow
      MGC: 10,  // E-micro Gold
      // Energy
      CL: 1000, // Crude Oil
      NG: 10000, // Natural Gas
      // Metals
      GC: 100,  // Gold (regular)
      SI: 5000, // Silver
      // Bonds
      ZB: 1000, // 30-Year Treasury Bond
      ZN: 1000, // 10-Year Treasury Note
      ZF: 1000, // 5-Year Treasury Note
      // Currency
      EUR: 125000, // Euro FX
      GBP: 62500,  // British Pound
      JPY: 12500000, // Japanese Yen
    }

    const symbolUpper = symbol?.toUpperCase() || ''
    
    // Try full symbol first (e.g., "MGCG6" -> check "MGCG6", then "MGC", then "GC")
    let foundMultiplier = futuresMultipliers[symbolUpper]
    
    if (!foundMultiplier && symbolUpper.length >= 3) {
      // Try 3-letter prefix for mini contracts (e.g., "MGC" from "MGCG6")
      const prefix3 = symbolUpper.substring(0, 3)
      foundMultiplier = futuresMultipliers[prefix3]
    }
    
    if (!foundMultiplier && symbolUpper.length >= 2) {
      // Try 2-letter prefix (e.g., "GC" from "GCG6")
      const prefix2 = symbolUpper.substring(0, 2)
      foundMultiplier = futuresMultipliers[prefix2]
    }

    return foundMultiplier || 1
  }

  const currentPrice = priceData[currentIndex]?.close || entryPrice
  const currentTime = priceData[currentIndex]?.time ? new Date(priceData[currentIndex].time * 1000) : new Date(entryDate)
  
  // Calculate P&L with quantity, multiplier, commission, and fees
  const multiplier = getContractMultiplier()
  const priceDiff = direction === "Long" 
    ? (currentPrice - entryPrice)
    : (entryPrice - currentPrice)
  
  const currentPnL = (priceDiff * quantity * multiplier) - commission - fees

  const isAtEntry = currentIndex === 0
  const isAtExit = exitDate && currentIndex >= priceData.length - 1

  return (
    <Card className="bg-slate-900 border-slate-800">
      <CardHeader className="border-b border-slate-800">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-slate-100">Trade Replay - {symbol}</CardTitle>
            <CardDescription className="text-slate-400">
              Replay the price action during your trade
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 p-0">
        {/* Current Status */}
        <div className="grid grid-cols-3 gap-4 p-4 bg-slate-950 border-b border-slate-800">
          <div>
            <p className="text-xs text-slate-400 mb-1">Current Price</p>
            <p className="text-lg font-bold text-slate-100">{formatCurrency(currentPrice)}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400 mb-1">Current P&L</p>
            <p className={`text-lg font-bold ${currentPnL >= 0 ? 'text-green-400' : 'text-red-400'}`}>
              {formatCurrency(currentPnL)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400 mb-1">Time</p>
            <p className="text-lg font-bold text-slate-100">{currentTime.toLocaleTimeString()}</p>
          </div>
        </div>

        {/* Chart */}
        <div ref={chartContainerRef} className="w-full" style={{ height: '400px' }} />

        {/* Controls */}
        <div className="space-y-4 p-4 bg-slate-950">
          {/* Progress Slider */}
          <div>
            <Slider
              value={[currentIndex]}
              onValueChange={([value]) => handleSeek(value)}
              max={priceData.length - 1}
              step={1}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-slate-400 mt-1">
              <span>{formatDate(entryDate)}</span>
              <span>{exitDate ? formatDate(exitDate) : 'Now'}</span>
            </div>
          </div>

          {/* Playback Controls */}
          <div className="flex items-center justify-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleReset}
              title="Reset"
            >
              <RotateCcw className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleSeek(Math.max(0, currentIndex - 10))}
              disabled={currentIndex === 0}
              title="Skip Back"
            >
              <SkipBack className="h-4 w-4" />
            </Button>
            <Button
              variant="default"
              size="sm"
              onClick={handlePlayPause}
              className="min-w-[80px]"
            >
              {isPlaying ? (
                <>
                  <Pause className="h-4 w-4 mr-2" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 mr-2" />
                  Play
                </>
              )}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleSeek(Math.min(priceData.length - 1, currentIndex + 10))}
              disabled={currentIndex >= priceData.length - 1}
              title="Skip Forward"
            >
              <SkipForward className="h-4 w-4" />
            </Button>
            <div className="flex items-center gap-2 ml-4">
              <span className="text-xs text-muted-foreground">Speed:</span>
              <select
                value={playbackSpeed}
                onChange={(e) => setPlaybackSpeed(Number(e.target.value))}
                className="text-xs bg-background border border-input rounded px-2 py-1"
              >
                <option value={0.5}>0.5x</option>
                <option value={1}>1x</option>
                <option value={2}>2x</option>
                <option value={5}>5x</option>
                <option value={10}>10x</option>
              </select>
            </div>
          </div>

          {/* Status Indicators */}
          <div className="flex justify-center gap-4 text-xs">
            {isAtEntry && (
              <span className="px-2 py-1 bg-green-500/20 text-green-400 rounded">At Entry</span>
            )}
            {isAtExit && (
              <span className="px-2 py-1 bg-red-500/20 text-red-400 rounded">At Exit</span>
            )}
            <span className="px-2 py-1 bg-purple-500/20 text-purple-400 rounded">
              {currentIndex + 1} / {priceData.length} points
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

