"use client"

import { useEffect, useState, useRef } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Play, Pause, SkipBack, SkipForward, RotateCcw } from "lucide-react"
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine, Dot } from "recharts"
import { formatCurrency, formatDate } from "@/lib/utils"
import { Slider } from "@/components/ui/slider"

interface TradeReplayProps {
  symbol: string
  entryDate: string
  exitDate?: string
  entryPrice: number
  exitPrice?: number
  direction: "Long" | "Short"
}

export function TradeReplay({ symbol, entryDate, exitDate, entryPrice, exitPrice, direction }: TradeReplayProps) {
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
      }, 1000 / playbackSpeed) // Adjust speed based on playbackSpeed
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

  const generatePriceData = () => {
    const startDate = new Date(entryDate)
    const endDate = exitDate ? new Date(exitDate) : new Date()
    const totalMs = endDate.getTime() - startDate.getTime()
    const dataPoints = Math.min(100, Math.max(10, Math.ceil(totalMs / (1000 * 60 * 5)))) // 5-minute intervals, max 100 points
    
    const data: any[] = []
    const basePrice = entryPrice
    const priceChange = exitPrice ? exitPrice - entryPrice : 0
    
    for (let i = 0; i <= dataPoints; i++) {
      const progress = i / dataPoints
      const timestamp = startDate.getTime() + (totalMs * progress)
      const date = new Date(timestamp)
      
      // Simulate realistic price movement with some volatility
      const volatility = (Math.random() - 0.5) * 0.01 // 1% volatility
      const trend = priceChange * progress
      const price = basePrice + trend + (basePrice * volatility * (1 - Math.abs(progress - 0.5) * 2))
      
      data.push({
        date: date.toISOString(),
        timestamp,
        price: Number(price.toFixed(2)),
        time: date.toLocaleTimeString(),
      })
    }
    
    setPriceData(data)
    setCurrentIndex(0)
    setIsPlaying(false)
  }

  const handlePlayPause = () => {
    if (currentIndex >= priceData.length - 1) {
      // Reset to beginning if at end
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

  const currentData = priceData.slice(0, currentIndex + 1)
  const currentPrice = priceData[currentIndex]?.price || entryPrice
  const currentTime = priceData[currentIndex]?.date ? new Date(priceData[currentIndex].date) : new Date(entryDate)

  // Calculate P&L at current point
  const currentPnL = direction === "Long" 
    ? (currentPrice - entryPrice) * 1 // Assuming quantity of 1 for display
    : (entryPrice - currentPrice) * 1

  const isAtEntry = currentIndex === 0
  const isAtExit = exitDate && currentIndex >= priceData.length - 1

  return (
    <Card>
      <CardHeader>
        <CardTitle>Trade Replay - {symbol}</CardTitle>
        <CardDescription>
          Replay the price action during your trade
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Current Status */}
        <div className="grid grid-cols-3 gap-4 p-4 bg-slate-800/50 rounded-lg">
          <div>
            <p className="text-xs text-muted-foreground">Current Price</p>
            <p className="text-lg font-bold">{formatCurrency(currentPrice)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Current P&L</p>
            <p className={`text-lg font-bold ${currentPnL >= 0 ? 'text-green-400' : 'text-red-400'}`}>
              {formatCurrency(currentPnL)}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Time</p>
            <p className="text-lg font-bold">{currentTime.toLocaleTimeString()}</p>
          </div>
        </div>

        {/* Chart */}
        <div className="h-96">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={currentData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis 
                dataKey="time"
                tick={{ fill: '#9CA3AF', fontSize: 12 }}
              />
              <YAxis 
                tick={{ fill: '#9CA3AF' }}
                tickFormatter={(value) => formatCurrency(value).replace('$', '')}
                domain={['auto', 'auto']}
              />
              <Tooltip
                contentStyle={{ backgroundColor: '#1F2937', border: '1px solid #374151', borderRadius: '8px' }}
                labelStyle={{ color: '#F3F4F6' }}
                formatter={(value: any) => formatCurrency(value)}
              />
              <Legend />
              <Line 
                type="monotone" 
                dataKey="price" 
                stroke="#8B5CF6" 
                strokeWidth={2}
                dot={false}
                name="Price"
                isAnimationActive={false}
              />
              {/* Entry Point */}
              <ReferenceLine
                x={priceData[0]?.time}
                stroke="#10B981"
                strokeWidth={2}
                strokeDasharray="5 5"
                label={{ value: `Entry`, position: "top", fill: "#10B981", fontSize: 12 }}
              />
              {/* Current Position Indicator */}
              {currentData.length > 0 && (
                <Dot
                  x={currentData[currentData.length - 1]?.time}
                  y={currentPrice}
                  r={6}
                  fill="#F59E0B"
                  stroke="#FFF"
                  strokeWidth={2}
                />
              )}
              {/* Exit Point */}
              {exitDate && exitPrice && (
                <ReferenceLine
                  x={priceData[priceData.length - 1]?.time}
                  stroke="#EF4444"
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  label={{ value: `Exit`, position: "bottom", fill: "#EF4444", fontSize: 12 }}
                />
              )}
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Controls */}
        <div className="space-y-4">
          {/* Progress Slider */}
          <div>
            <Slider
              value={[currentIndex]}
              onValueChange={([value]) => handleSeek(value)}
              max={priceData.length - 1}
              step={1}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-muted-foreground mt-1">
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

