"use client"

import { useEffect, useRef } from "react"
import { createChart, IChartApi, ISeriesApi, ColorType, LineStyle, LineSeries } from "lightweight-charts"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { formatCurrency } from "@/lib/utils"

interface BacktestingChartProps {
  equityCurve: Array<{ date: string; equity: number }>
  title?: string
  height?: number
}

export function BacktestingChart({ equityCurve, title = "Equity Curve", height = 400 }: BacktestingChartProps) {
  const chartContainerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<IChartApi | null>(null)
  const seriesRef = useRef<ISeriesApi<"Line"> | null>(null)

  useEffect(() => {
    if (!chartContainerRef.current || equityCurve.length === 0) return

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
      height: height,
      timeScale: {
        timeVisible: true,
        secondsVisible: false,
        borderColor: '#334155',
        rightOffset: 12,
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

    // Convert equity curve data to TradingView format
    // First, sort by date to ensure ascending order
    const sortedData = [...equityCurve].sort((a, b) => {
      const dateA = new Date(a.date).getTime()
      const dateB = new Date(b.date).getTime()
      return dateA - dateB
    })

    // Handle duplicate timestamps by keeping the last value for each unique timestamp
    const uniqueDataMap = new Map<number, number>()
    sortedData.forEach(point => {
      const timestamp = new Date(point.date).getTime() / 1000
      uniqueDataMap.set(timestamp, point.equity)
    })

    // Convert to array and ensure ascending order
    const chartData = Array.from(uniqueDataMap.entries())
      .map(([time, value]) => ({ time, value }))
      .sort((a, b) => a.time - b.time)

    // Add line series with Tradezella styling
    const lineSeries = chart.addSeries(LineSeries, {
      color: '#3b82f6',
      lineWidth: 2,
      priceLineVisible: false,
      lastValueVisible: true,
      crosshairMarkerVisible: true,
      crosshairMarkerRadius: 6,
    })

    seriesRef.current = lineSeries
    lineSeries.setData(chartData)

    // Add zero line
    if (chartData.length > 0) {
      const minValue = Math.min(...chartData.map(d => d.value))
      const maxValue = Math.max(...chartData.map(d => d.value))
      
      if (minValue < 0 && maxValue > 0) {
        lineSeries.createPriceLine({
          price: 0,
          color: '#6b7280',
          lineWidth: 1,
          lineStyle: LineStyle.Dotted,
          axisLabelVisible: true,
        })
      }
    }

    chart.timeScale().fitContent()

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
  }, [equityCurve, height])

  if (equityCurve.length === 0) {
    return (
      <Card className="bg-slate-900 border-slate-800">
        <CardHeader className="border-b border-slate-800">
          <CardTitle className="text-slate-100">{title}</CardTitle>
          <CardDescription className="text-slate-400">No equity curve data available</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-64 flex items-center justify-center text-slate-400">
            <p>No data available</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="bg-slate-900 border-slate-800">
      <CardHeader className="border-b border-slate-800">
        <CardTitle className="text-slate-100">{title}</CardTitle>
        <CardDescription className="text-slate-400">Running P&L over time</CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        <div ref={chartContainerRef} className="w-full" style={{ height: `${height}px` }} />
      </CardContent>
    </Card>
  )
}

