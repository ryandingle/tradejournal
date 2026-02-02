import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/db'
import { isAdmin } from '@/lib/admin'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const searchParams = request.nextUrl.searchParams
    const strategy = searchParams.get('strategy')
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')
    const instrument = searchParams.get('instrument')
    const brokerAccountId = searchParams.get('brokerAccountId')
    const minWinRate = parseFloat(searchParams.get('minWinRate') || '0')
    const minProfitFactor = parseFloat(searchParams.get('minProfitFactor') || '0')

    if (!startDate || !endDate) {
      return NextResponse.json(
        { error: 'Start date and end date are required' },
        { status: 400 }
      )
    }

    // Build query to find trades matching the criteria
    const where: any = {
      userId: session.user.id,
      entryDate: {
        gte: new Date(startDate),
        lte: new Date(endDate),
      },
      exitDate: { not: null },
      pnl: { not: null },
    }

    // Filter by strategy if provided and not "all"
    if (strategy && strategy !== 'all' && strategy.trim() !== '') {
      where.strategy = strategy
    }

    if (instrument && instrument !== 'all') {
      where.instrument = instrument
    }

    // Filter by broker account if specified
    if (brokerAccountId) {
      if (brokerAccountId === 'null') {
        where.brokerAccountId = null
      } else {
        where.brokerAccountId = brokerAccountId
      }
    }

    // Get all trades matching the strategy
    const trades = await prisma.trade.findMany({
      where,
      orderBy: {
        entryDate: 'asc',
      },
    })

    if (trades.length === 0) {
      return NextResponse.json({
        totalTrades: 0,
        winningTrades: 0,
        losingTrades: 0,
        winRate: 0,
        totalPnL: 0,
        avgWin: 0,
        avgLoss: 0,
        profitFactor: 0,
        largestWin: 0,
        largestLoss: 0,
        maxDrawdown: 0,
        equityCurve: [],
        monthlyPnL: {},
        tradeResults: [],
      })
    }

    // Calculate statistics
    const closedTrades = trades.filter(t => t.exitDate && t.pnl !== null)
    const winningTrades = closedTrades.filter(t => (t.pnl || 0) > 0)
    const losingTrades = closedTrades.filter(t => (t.pnl || 0) < 0)
    const totalTrades = closedTrades.length
    const winRate = totalTrades > 0 ? (winningTrades.length / totalTrades) * 100 : 0

    const totalPnL = closedTrades.reduce((sum, t) => sum + (t.pnl || 0), 0)
    const avgWin = winningTrades.length > 0
      ? winningTrades.reduce((sum, t) => sum + (t.pnl || 0), 0) / winningTrades.length
      : 0
    const avgLoss = losingTrades.length > 0
      ? Math.abs(losingTrades.reduce((sum, t) => sum + (t.pnl || 0), 0) / losingTrades.length)
      : 0
    const profitFactor = avgLoss > 0 ? avgWin / avgLoss : avgWin > 0 ? Infinity : 0

    const largestWin = winningTrades.length > 0
      ? Math.max(...winningTrades.map(t => t.pnl || 0))
      : 0
    const largestLoss = losingTrades.length > 0
      ? Math.min(...losingTrades.map(t => t.pnl || 0))
      : 0

    // Calculate equity curve
    let runningEquity = 0
    const equityCurve: Array<{ date: string; equity: number }> = []
    const monthlyPnL: Record<string, number> = {}

    closedTrades.forEach(trade => {
      if (trade.exitDate && trade.pnl !== null) {
        runningEquity += trade.pnl
        const exitDate = new Date(trade.exitDate)
        equityCurve.push({
          date: exitDate.toISOString().split('T')[0],
          equity: Number(runningEquity.toFixed(2)),
        })

        // Monthly P&L
        const monthKey = `${exitDate.getFullYear()}-${String(exitDate.getMonth() + 1).padStart(2, '0')}`
        monthlyPnL[monthKey] = (monthlyPnL[monthKey] || 0) + (trade.pnl || 0)
      }
    })

    // Calculate max drawdown
    let maxEquity = 0
    let maxDrawdown = 0
    equityCurve.forEach(point => {
      if (point.equity > maxEquity) {
        maxEquity = point.equity
      }
      const drawdown = maxEquity - point.equity
      if (drawdown > maxDrawdown) {
        maxDrawdown = drawdown
      }
    })

    // Filter by minimum win rate and profit factor if specified
    const meetsCriteria = winRate >= minWinRate && profitFactor >= minProfitFactor

    // Prepare trade results
    const tradeResults = closedTrades.map(trade => ({
      symbol: trade.symbol,
      entryDate: trade.entryDate.toISOString(),
      exitDate: trade.exitDate?.toISOString() || '',
      entryPrice: trade.entryPrice,
      exitPrice: trade.exitPrice || 0,
      pnl: trade.pnl || 0,
      pnlPercent: trade.pnlPercent || 0,
    }))

    return NextResponse.json({
      totalTrades,
      winningTrades: winningTrades.length,
      losingTrades: losingTrades.length,
      winRate: Number(winRate.toFixed(2)),
      totalPnL: Number(totalPnL.toFixed(2)),
      avgWin: Number(avgWin.toFixed(2)),
      avgLoss: Number(avgLoss.toFixed(2)),
      profitFactor: Number(profitFactor.toFixed(2)),
      largestWin: Number(largestWin.toFixed(2)),
      largestLoss: Number(largestLoss.toFixed(2)),
      maxDrawdown: Number(maxDrawdown.toFixed(2)),
      equityCurve,
      monthlyPnL: Object.fromEntries(
        Object.entries(monthlyPnL).map(([key, value]) => [key, Number(value.toFixed(2))])
      ),
      tradeResults,
      meetsCriteria,
    })
  } catch (error) {
    console.error('Error running backtest:', error)
    return NextResponse.json(
      { error: 'Failed to run backtest' },
      { status: 500 }
    )
  }
}

