"use client"

import { useEffect, useRef, useState } from "react"
import { createChart, IChartApi, ISeriesApi, ColorType, LineStyle, CandlestickSeries, createSeriesMarkers, LineSeries, HistogramSeries } from "lightweight-charts"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Play, Pause, SkipBack, SkipForward, RotateCcw, ChevronLeft, ChevronRight } from "lucide-react"
import { formatCurrency, formatDate } from "@/lib/utils"
import { Slider } from "@/components/ui/slider"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Star } from "lucide-react"

interface TradezellaReplayProps {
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
  stopLoss?: number
  takeProfit?: number
  pnl?: number
  grossPnL?: number
}

export function TradezellaReplay({ 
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
  stopLoss,
  takeProfit,
  pnl,
  grossPnL,
}: TradezellaReplayProps) {
  const chartContainerRef = useRef<HTMLDivElement>(null)
  const pnlChartContainerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<IChartApi | null>(null)
  const pnlChartRef = useRef<IChartApi | null>(null)
  const seriesRef = useRef<ISeriesApi<"Candlestick"> | null>(null)
  const volumeSeriesRef = useRef<ISeriesApi<"Histogram"> | null>(null)
  const pnlSeriesRef = useRef<ISeriesApi<"Line"> | null>(null)
  const markersRef = useRef<any>(null)
  const [priceData, setPriceData] = useState<any[]>([])
  const [volumeData, setVolumeData] = useState<Array<{ time: number; value: number; color?: string }>>([])
  const [pnlData, setPnlData] = useState<Array<{ time: number; value: number }>>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [playbackSpeed, setPlaybackSpeed] = useState(10)
  const [timeframe, setTimeframe] = useState("1m")
  const [tradeRating, setTradeRating] = useState(4)
  const [mae, setMae] = useState(0)
  const [mfe, setMfe] = useState(0)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)

  // Calculate contract multiplier
  const getContractMultiplier = (): number => {
    if (instrument !== 'Futures') {
      if (instrument === 'Forex') return 100000
      return 1
    }

    const futuresMultipliers: Record<string, number> = {
      ES: 50, NQ: 20, YM: 5, RTY: 50,
      MES: 5, MNQ: 2, MYM: 0.5, MGC: 10,
      CL: 1000, NG: 10000,
      GC: 100, SI: 5000,
      ZB: 1000, ZN: 1000, ZF: 1000,
      EUR: 125000, GBP: 62500, JPY: 12500000,
    }

    const symbolUpper = symbol?.toUpperCase() || ''
    let foundMultiplier = futuresMultipliers[symbolUpper]
    
    if (!foundMultiplier && symbolUpper.length >= 3) {
      foundMultiplier = futuresMultipliers[symbolUpper.substring(0, 3)]
    }
    if (!foundMultiplier && symbolUpper.length >= 2) {
      foundMultiplier = futuresMultipliers[symbolUpper.substring(0, 2)]
    }

    return foundMultiplier || 1
  }

  const multiplier = getContractMultiplier()

  // Convert timeframe string to milliseconds
  const getTimeframeMs = (tf: string): number => {
    const unit = tf.slice(-1)
    const value = parseInt(tf.slice(0, -1))
    
    switch (unit) {
      case 's': return value * 1000 // seconds
      case 'm': return value * 60 * 1000 // minutes
      case 'h': return value * 60 * 60 * 1000 // hours
      case 'd': return value * 24 * 60 * 60 * 1000 // days
      default: return 60 * 1000 // default to 1 minute
    }
  }

  // Generate price data
  const generatePriceData = () => {
    const startDate = new Date(entryDate)
    const endDate = exitDate ? new Date(exitDate) : new Date()
    const totalMs = endDate.getTime() - startDate.getTime()
    const timeframeMs = getTimeframeMs(timeframe)
    const intervals = Math.min(500, Math.max(10, Math.ceil(totalMs / timeframeMs)))
    
    const data: any[] = []
    const volumeBars: Array<{ time: number; value: number; color?: string }> = []
    const pnlPoints: Array<{ time: number; value: number }> = []
    const basePrice = entryPrice
    const priceChange = exitPrice ? exitPrice - entryPrice : 0
    let currentPrice = basePrice
    const seenTimestamps = new Set<number>()
    
    let maxAdverse = 0
    let maxFavorable = 0
    let runningPnL = 0
    
    for (let i = 0; i < intervals; i++) {
      // Generate timestamp based on timeframe intervals
      const candleTime = startDate.getTime() + (i * timeframeMs)
      let timestamp = Math.floor(candleTime / 1000)
      while (seenTimestamps.has(timestamp)) timestamp++
      seenTimestamps.add(timestamp)
      
      const progress = i / intervals
      const volatility = (Math.random() - 0.5) * 0.01
      const trend = priceChange * progress
      const change = (basePrice * volatility) + (trend / intervals)
      
      const open = currentPrice
      const close = basePrice + trend + (basePrice * volatility * (1 - Math.abs(progress - 0.5) * 2))
      const high = Math.max(open, close) + Math.abs(change) * 0.3
      const low = Math.min(open, close) - Math.abs(change) * 0.3
      
      currentPrice = close
      
      const isUp = close >= open
      
      data.push({
        time: timestamp,
        open: Number(open.toFixed(2)),
        high: Number(high.toFixed(2)),
        low: Number(low.toFixed(2)),
        close: Number(close.toFixed(2)),
      })

      // Generate volume data with color matching candle direction
      const volume = Math.random() * 1000000 + 500000
      volumeBars.push({
        time: timestamp,
        value: Number(volume.toFixed(0)),
        color: isUp ? '#089981' : '#f23645', // Match candlestick colors
      })

      // Calculate running P&L
      const priceDiff = direction === "Long" 
        ? (close - entryPrice)
        : (entryPrice - close)
      runningPnL = (priceDiff * quantity * multiplier) - commission - fees
      
      if (runningPnL < maxAdverse) maxAdverse = runningPnL
      if (runningPnL > maxFavorable) maxFavorable = runningPnL
      
      pnlPoints.push({
        time: timestamp,
        value: Number(runningPnL.toFixed(2)),
      })
    }
    
    data.sort((a, b) => a.time - b.time)
    volumeBars.sort((a, b) => a.time - b.time)
    pnlPoints.sort((a, b) => a.time - b.time)
    
    setPriceData(data)
    setVolumeData(volumeBars)
    setPnlData(pnlPoints)
    setMae(Math.abs(maxAdverse))
    setMfe(maxFavorable)
    setCurrentIndex(0)
    setIsPlaying(false)
  }

  useEffect(() => {
    generatePriceData()
  }, [symbol, entryDate, exitDate, entryPrice, exitPrice, direction, quantity, instrument, commission, fees, timeframe])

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
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [isPlaying, currentIndex, priceData.length, playbackSpeed])

  // Initialize main chart
  useEffect(() => {
    if (!chartContainerRef.current || priceData.length === 0) return

    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: '#131722' }, // TradingView dark theme
        textColor: '#d1d4dc',
      },
      grid: {
        vertLines: { 
          color: '#2a2e39', 
          style: 0,
          visible: true,
        },
        horzLines: { 
          color: '#2a2e39', 
          style: 0,
          visible: true,
        },
      },
      width: chartContainerRef.current.clientWidth,
      height: 600,
      timeScale: {
        timeVisible: true,
        secondsVisible: false,
        borderColor: '#363a45',
        rightOffset: 12,
        barSpacing: 2,
        minBarSpacing: 1,
        rightBarStaysOnScroll: true,
        lockVisibleTimeRangeOnResize: true,
      },
      rightPriceScale: {
        borderColor: '#363a45',
        scaleMargins: { top: 0.1, bottom: 0.1 },
        entireTextOnly: false,
      },
      leftPriceScale: {
        visible: false,
      },
      crosshair: {
        mode: 1,
        vertLine: { 
          color: '#758696', 
          width: 1, 
          style: 2,
          labelVisible: true,
        },
        horzLine: { 
          color: '#758696', 
          width: 1, 
          style: 2,
          labelVisible: true,
        },
      },
    })

    chartRef.current = chart

    // Add candlestick series with TradingView colors and styling
    const candlestickSeries = chart.addSeries(CandlestickSeries, {
      upColor: '#089981', // TradingView green (slightly darker for better contrast)
      downColor: '#f23645', // TradingView red (slightly darker for better contrast)
      borderUpColor: '#089981',
      borderDownColor: '#f23645',
      wickUpColor: '#089981',
      wickDownColor: '#f23645',
      borderVisible: true, // Enable borders for better definition
      priceLineVisible: false,
      lastValueVisible: true,
      priceFormat: {
        type: 'price',
        precision: 2,
        minMove: 0.01,
      },
    })

    seriesRef.current = candlestickSeries
    volumeSeriesRef.current = null // Disable volume for cleaner look

    // Add entry/exit lines only (clean and simple)
    candlestickSeries.createPriceLine({
      price: entryPrice,
      color: direction === 'Long' ? '#2962ff' : '#f23645',
      lineWidth: 1,
      lineStyle: LineStyle.Dashed,
      axisLabelVisible: true,
      title: direction === 'Long' ? 'Long Entry' : 'Short Entry',
    })

    if (exitDate && exitPrice) {
      candlestickSeries.createPriceLine({
        price: exitPrice,
        color: '#ff9800',
        lineWidth: 1,
        lineStyle: LineStyle.Dashed,
        axisLabelVisible: true,
        title: 'Exit',
      })
    }

    markersRef.current = createSeriesMarkers(candlestickSeries, [])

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
  }, [priceData, entryPrice, exitPrice, exitDate, stopLoss, takeProfit, direction])

  // Initialize P&L chart
  useEffect(() => {
    if (!pnlChartContainerRef.current || pnlData.length === 0) return

    const chart = createChart(pnlChartContainerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: '#131722' },
        textColor: '#d1d4dc',
      },
      grid: {
        vertLines: { color: '#2a2e39', style: 0 },
        horzLines: { color: '#2a2e39', style: 0 },
      },
      width: pnlChartContainerRef.current.clientWidth,
      height: 200,
      timeScale: {
        timeVisible: true,
        secondsVisible: false,
        borderColor: '#363a45',
        rightOffset: 12,
      },
      rightPriceScale: {
        borderColor: '#363a45',
        scaleMargins: { top: 0.1, bottom: 0.1 },
      },
    })

    pnlChartRef.current = chart

    const lineSeries = chart.addSeries(LineSeries, {
      color: '#2962ff',
      lineWidth: 2,
      priceLineVisible: false,
      lastValueVisible: true,
      lineType: 2, // Smooth line
    })

    pnlSeriesRef.current = lineSeries

    // Add zero line
    lineSeries.createPriceLine({
      price: 0,
      color: '#758696',
      lineWidth: 1,
      lineStyle: LineStyle.Dotted,
      axisLabelVisible: true,
    })

    const handleResize = () => {
      if (pnlChartContainerRef.current && pnlChartRef.current) {
        pnlChartRef.current.applyOptions({ width: pnlChartContainerRef.current.clientWidth })
      }
    }

    window.addEventListener('resize', handleResize)

    return () => {
      window.removeEventListener('resize', handleResize)
      if (pnlChartRef.current) {
        pnlChartRef.current.remove()
      }
    }
  }, [pnlData])

  // Update charts when currentIndex changes
  useEffect(() => {
    if (!seriesRef.current || priceData.length === 0) return

    const currentData = priceData.slice(0, currentIndex + 1)
    seriesRef.current.setData(currentData)

    // Find entry and exit candles
    const entryTime = Math.floor(new Date(entryDate).getTime() / 1000)
    const exitTime = exitDate ? Math.floor(new Date(exitDate).getTime() / 1000) : null
    
    // Find the closest candle to entry time
    let entryCandle = priceData.find(c => Math.abs(c.time - entryTime) < 60) || priceData[0]
    
    // Find the closest candle to exit time (make sure it's different from entry)
    let exitCandle = null
    if (exitTime && exitPrice) {
      exitCandle = priceData.find(c => {
        const timeDiff = Math.abs(c.time - exitTime)
        // Make sure it's not the same candle as entry
        return timeDiff < 60 && c.time !== entryCandle?.time
      })
      // If exit is on same candle as entry, find the next candle
      if (exitCandle && exitCandle.time === entryCandle?.time) {
        const entryIndex = priceData.findIndex(c => c.time === entryCandle.time)
        exitCandle = priceData[entryIndex + 1] || exitCandle
      }
    }

    // Build markers array
    const markers: any[] = []
    
    // Entry marker: Always show entry marker (it's the first action)
    if (entryCandle) {
      if (direction === 'Long') {
        // Long position: Entry = BUY (green, up arrow) - place above bar
        markers.push({
          time: entryCandle.time,
          position: 'aboveBar' as const,
          color: '#089981', // Green for buy
          shape: 'arrowUp' as const,
          size: 1.2,
          text: 'BUY',
        })
      } else {
        // Short position: Entry = SELL (red, down arrow) - place below bar
        markers.push({
          time: entryCandle.time,
          position: 'belowBar' as const,
          color: '#f23645', // Red for sell
          shape: 'arrowDown' as const,
          size: 1.2,
          text: 'SELL',
        })
      }
    }
    
    // Exit marker: Always show if exit exists (even if we haven't reached it yet in replay)
    if (exitCandle && exitPrice && exitDate) {
      if (direction === 'Long') {
        // Long position: Exit = SELL (red, down arrow) - place below bar
        markers.push({
          time: exitCandle.time,
          position: 'belowBar' as const,
          color: '#f23645', // Red for sell
          shape: 'arrowDown' as const,
          size: 1.2,
          text: 'SELL',
        })
      } else {
        // Short position: Exit = BUY (green, up arrow) - place above bar
        markers.push({
          time: exitCandle.time,
          position: 'aboveBar' as const,
          color: '#089981', // Green for buy
          shape: 'arrowUp' as const,
          size: 1.2,
          text: 'BUY',
        })
      }
    }

    if (markersRef.current) {
      markersRef.current.setMarkers(markers)
    }

    if (chartRef.current) {
      chartRef.current.timeScale().fitContent()
    }
  }, [currentIndex, priceData, entryPrice, exitPrice, entryDate, exitDate, direction])

  // Update P&L chart
  useEffect(() => {
    if (!pnlSeriesRef.current || pnlData.length === 0) return

    const currentPnLData = pnlData.slice(0, currentIndex + 1)
    pnlSeriesRef.current.setData(currentPnLData)

    if (pnlChartRef.current) {
      pnlChartRef.current.timeScale().fitContent()
    }
  }, [currentIndex, pnlData])

  const currentPrice = priceData[currentIndex]?.close || entryPrice
  const currentTime = priceData[currentIndex]?.time ? new Date(priceData[currentIndex].time * 1000) : new Date(entryDate)
  const priceDiff = direction === "Long" 
    ? (currentPrice - entryPrice)
    : (entryPrice - currentPrice)
  const currentPnL = (priceDiff * quantity * multiplier) - commission - fees
  const netPnL = pnl || currentPnL
  const grossPnLValue = grossPnL || (priceDiff * quantity * multiplier)

  // Generate execution logs (simulated fills)
  const executions = [
    { time: entryDate, price: entryPrice, quantity: quantity, type: 'Entry' },
    ...(exitDate && exitPrice ? [{ time: exitDate, price: exitPrice, quantity: -quantity, type: 'Exit' }] : [])
  ]

  return (
    <div className="flex flex-col h-full" style={{ backgroundColor: '#131722' }}>
      {/* Top Header with Replay Controls */}
      <div className="flex items-center justify-between p-4 border-b" style={{ borderColor: '#2a2e39', backgroundColor: '#1e222d' }}>
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm">
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div>
            <h2 className="text-lg font-semibold" style={{ color: '#d1d4dc' }}>{symbol}</h2>
            <p className="text-xs" style={{ color: '#868993' }}>{formatDate(entryDate)}</p>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-sm font-semibold" style={{ color: '#d1d4dc' }}>
              {currentTime.toLocaleTimeString()}
            </p>
            <p className="text-xs" style={{ color: '#868993' }}>
              {currentTime.toLocaleDateString()}
            </p>
          </div>
          
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentIndex(Math.max(0, currentIndex - 10))}
              disabled={currentIndex === 0}
            >
              <SkipBack className="h-4 w-4" />
            </Button>
            <Button
              variant="default"
              size="sm"
              onClick={() => {
                if (currentIndex >= priceData.length - 1) {
                  setCurrentIndex(0)
                }
                setIsPlaying(!isPlaying)
              }}
              className="bg-purple-600 hover:bg-purple-700"
            >
              {isPlaying ? (
                <Pause className="h-4 w-4" />
              ) : (
                <Play className="h-4 w-4" />
              )}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentIndex(Math.min(priceData.length - 1, currentIndex + 10))}
              disabled={currentIndex >= priceData.length - 1}
            >
              <SkipForward className="h-4 w-4" />
            </Button>
            <Select value={playbackSpeed.toString()} onValueChange={(v) => setPlaybackSpeed(Number(v))}>
              <SelectTrigger className="w-20 h-8" style={{ backgroundColor: '#2a2e39', borderColor: '#363a45', color: '#d1d4dc' }}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent style={{ backgroundColor: '#2a2e39', borderColor: '#363a45' }}>
                <SelectItem value="1">1x</SelectItem>
                <SelectItem value="2">2x</SelectItem>
                <SelectItem value="5">5x</SelectItem>
                <SelectItem value="10">10x</SelectItem>
                <SelectItem value="15">15x</SelectItem>
                <SelectItem value="20">20x</SelectItem>
                <SelectItem value="30">30x</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Sidebar - Stats */}
        <div className="w-80 border-r overflow-y-auto" style={{ borderColor: '#2a2e39', backgroundColor: '#1e222d' }}>
          <Tabs defaultValue="stats" className="w-full">
            <TabsList className="w-full rounded-none border-b" style={{ borderColor: '#2a2e39', backgroundColor: '#1e222d' }}>
              <TabsTrigger value="stats" className="flex-1">Stats</TabsTrigger>
              <TabsTrigger value="playbook" className="flex-1">Playbook</TabsTrigger>
              <TabsTrigger value="executions" className="flex-1">Executions</TabsTrigger>
            </TabsList>

            <TabsContent value="stats" className="p-4 space-y-6 m-0">
              <div>
                <p className="text-xs mb-1" style={{ color: '#868993' }}>Net P&L</p>
                <p className={`text-2xl font-bold`} style={{ color: netPnL >= 0 ? '#26a69a' : '#ef5350' }}>
                  {formatCurrency(netPnL)}
                </p>
              </div>

              <div>
                <p className="text-xs mb-1" style={{ color: '#868993' }}>Side</p>
                <p className="text-lg font-semibold" style={{ color: direction === 'Long' ? '#2962ff' : '#ef5350' }}>
                  {direction.toUpperCase()}
                </p>
              </div>

              <div>
                <p className="text-xs mb-1" style={{ color: '#868993' }}>Contracts Traded</p>
                <p className="text-lg font-semibold" style={{ color: '#d1d4dc' }}>{quantity}</p>
              </div>

              <div>
                <p className="text-xs mb-1" style={{ color: '#868993' }}>Gross P&L</p>
                <p className="text-lg font-semibold" style={{ color: grossPnLValue >= 0 ? '#26a69a' : '#ef5350' }}>
                  {formatCurrency(grossPnLValue)}
                </p>
              </div>

              <div>
                <p className="text-xs mb-2" style={{ color: '#868993' }}>MAE / MFE</p>
                <div className="flex gap-2">
                  <div className="flex-1 p-2 rounded" style={{ backgroundColor: '#ef535020' }}>
                    <p className="text-xs" style={{ color: '#ef5350' }}>MAE</p>
                    <p className="text-sm font-semibold" style={{ color: '#ef5350' }}>{formatCurrency(-mae)}</p>
                  </div>
                  <div className="flex-1 p-2 rounded" style={{ backgroundColor: '#26a69a20' }}>
                    <p className="text-xs" style={{ color: '#26a69a' }}>MFE</p>
                    <p className="text-sm font-semibold" style={{ color: '#26a69a' }}>{formatCurrency(mfe)}</p>
                  </div>
                </div>
              </div>

              <div>
                <p className="text-xs mb-2" style={{ color: '#868993' }}>Trade Rating</p>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      onClick={() => setTradeRating(star)}
                      className="focus:outline-none"
                    >
                      <Star
                        className={`h-5 w-5 ${
                          star <= tradeRating
                            ? 'fill-yellow-400 text-yellow-400'
                            : ''
                        }`}
                        style={star > tradeRating ? { color: '#2a2e39' } : {}}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <Label htmlFor="profitTarget" className="text-xs" style={{ color: '#868993' }}>Profit Target</Label>
                <Input
                  id="profitTarget"
                  type="number"
                  value={takeProfit || ''}
                  readOnly
                  className="mt-1"
                  style={{ backgroundColor: '#2a2e39', borderColor: '#363a45', color: '#d1d4dc' }}
                />
              </div>

              <div>
                <Label htmlFor="stopLoss" className="text-xs" style={{ color: '#868993' }}>Stop Loss</Label>
                <Input
                  id="stopLoss"
                  type="number"
                  value={stopLoss || ''}
                  readOnly
                  className="mt-1"
                  style={{ backgroundColor: '#2a2e39', borderColor: '#363a45', color: '#d1d4dc' }}
                />
              </div>
            </TabsContent>

            <TabsContent value="executions" className="p-4 m-0">
              <div className="space-y-2">
                <p className="text-sm font-semibold mb-3" style={{ color: '#d1d4dc' }}>Your Executions</p>
                <div className="space-y-1">
                  {executions.map((exec, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-2 rounded text-sm"
                      style={{ backgroundColor: '#2a2e39' }}
                    >
                      <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${exec.type === 'Entry' ? 'bg-green-500' : 'bg-red-500'}`} />
                        <span style={{ color: '#d1d4dc' }}>
                          {new Date(exec.time).toLocaleTimeString()}
                        </span>
                      </div>
                      <div className="flex items-center gap-4" style={{ color: '#d1d4dc' }}>
                        <span>{formatCurrency(exec.price)}</span>
                        <span style={{ color: exec.quantity > 0 ? '#26a69a' : '#ef5350' }}>
                          {exec.quantity > 0 ? '+' : ''}{exec.quantity}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>

        {/* Main Chart Area */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Chart Toolbar */}
          <div className="flex items-center justify-between p-2 border-b" style={{ borderColor: '#2a2e39', backgroundColor: '#1e222d' }}>
            <div className="flex items-center gap-2">
              <Select value={timeframe} onValueChange={setTimeframe}>
                <SelectTrigger className="w-16 h-7 text-xs" style={{ backgroundColor: '#2a2e39', borderColor: '#363a45', color: '#d1d4dc' }}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent style={{ backgroundColor: '#2a2e39', borderColor: '#363a45' }}>
                  <SelectItem value="15s">15s</SelectItem>
                  <SelectItem value="20s">20s</SelectItem>
                  <SelectItem value="30s">30s</SelectItem>
                  <SelectItem value="1m">1m</SelectItem>
                  <SelectItem value="5m">5m</SelectItem>
                  <SelectItem value="15m">15m</SelectItem>
                  <SelectItem value="30m">30m</SelectItem>
                  <SelectItem value="1h">1h</SelectItem>
                  <SelectItem value="1d">1d</SelectItem>
                </SelectContent>
              </Select>
              <span className="text-xs" style={{ color: '#868993' }}>Indicators</span>
            </div>
            <div className="text-xs" style={{ color: '#d1d4dc' }}>
              {symbol}-{timeframe} O{priceData[currentIndex]?.open || entryPrice} H{priceData[currentIndex]?.high || entryPrice} L{priceData[currentIndex]?.low || entryPrice} C{currentPrice} <span style={{ color: priceDiff >= 0 ? '#26a69a' : '#ef5350' }}>{priceDiff >= 0 ? '+' : ''}{((priceDiff / entryPrice) * 100).toFixed(2)}%</span>
            </div>
          </div>

          {/* Main Chart */}
          <div className="flex-1 relative">
            <div ref={chartContainerRef} className="w-full h-full" />
          </div>
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="border-t p-4" style={{ borderColor: '#2a2e39', backgroundColor: '#1e222d' }}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="outline" size="sm" onClick={() => setCurrentIndex(0)}>
              <RotateCcw className="h-4 w-4 mr-2" />
              Reset
            </Button>
            <div className="flex-1 max-w-md">
              <Slider
                value={[currentIndex]}
                onValueChange={([value]) => setCurrentIndex(Math.max(0, Math.min(priceData.length - 1, value)))}
                max={priceData.length - 1}
                step={1}
                className="w-full"
              />
              <div className="flex justify-between text-xs mt-1" style={{ color: '#868993' }}>
                <span>{formatDate(entryDate)}</span>
                <span>{exitDate ? formatDate(exitDate) : 'Now'}</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs">
            {currentIndex >= priceData.length - 1 && (
              <span className="px-2 py-1 rounded" style={{ backgroundColor: '#ef535020', color: '#ef5350' }}>At Exit</span>
            )}
            <span className="px-2 py-1 rounded" style={{ backgroundColor: '#2962ff20', color: '#2962ff' }}>
              {currentIndex + 1} / {priceData.length} points
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

