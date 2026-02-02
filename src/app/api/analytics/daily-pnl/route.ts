import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/db'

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
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')
    const brokerAccountId = searchParams.get('brokerAccountId')

    // Get all closed trades for the user
    const where: any = {
      userId: session.user.id,
      exitDate: { not: null },
      pnl: { not: null },
    }

    // Filter by account if specified
    if (brokerAccountId) {
      if (brokerAccountId === 'null') {
        where.brokerAccountId = null
      } else {
        where.brokerAccountId = brokerAccountId
      }
    }

    if (startDate || endDate) {
      where.exitDate = {
        ...where.exitDate,
      }
      if (startDate) {
        where.exitDate.gte = new Date(startDate)
      }
      if (endDate) {
        where.exitDate.lte = new Date(endDate)
      }
    }

    const trades = await prisma.trade.findMany({
      where,
      select: {
        exitDate: true,
        pnl: true,
        id: true,
        riskAmount: true,
        stopLoss: true,
        entryPrice: true,
        quantity: true,
        instrument: true,
        symbol: true,
      },
    })

    // Group by date with detailed stats
    const dailyPnL: Record<string, { 
      pnl: number
      tradeCount: number
      winningTrades: number
      losingTrades: number
      totalRisk: number
      rValue: number
    }> = {}

    trades.forEach((trade) => {
      if (trade.exitDate && trade.pnl !== null) {
        const date = new Date(trade.exitDate).toISOString().split('T')[0]
        if (!dailyPnL[date]) {
          dailyPnL[date] = { 
            pnl: 0, 
            tradeCount: 0,
            winningTrades: 0,
            losingTrades: 0,
            totalRisk: 0,
            rValue: 0,
          }
        }
        
        dailyPnL[date].pnl += trade.pnl
        dailyPnL[date].tradeCount += 1
        
        if (trade.pnl > 0) {
          dailyPnL[date].winningTrades += 1
        } else if (trade.pnl < 0) {
          dailyPnL[date].losingTrades += 1
        }

        // Calculate risk amount
        let riskAmount = trade.riskAmount || 0
        if (!riskAmount && trade.stopLoss && trade.entryPrice) {
          const risk = Math.abs(trade.entryPrice - trade.stopLoss)
          riskAmount = risk * trade.quantity
        }
        
        dailyPnL[date].totalRisk += riskAmount

        // Calculate R value for this trade
        if (riskAmount > 0) {
          const tradeR = trade.pnl / riskAmount
          dailyPnL[date].rValue += tradeR
        }
      }
    })

    // Convert to array format with calculated metrics
    const dailyData = Object.entries(dailyPnL).map(([date, data]) => {
      const winRate = data.tradeCount > 0 
        ? (data.winningTrades / data.tradeCount) * 100 
        : 0
      
      const avgR = data.tradeCount > 0 
        ? data.rValue / data.tradeCount 
        : 0

      return {
        date,
        pnl: Number(data.pnl.toFixed(2)),
        tradeCount: data.tradeCount,
        winRate: Number(winRate.toFixed(2)),
        rValue: Number(avgR.toFixed(2)),
        winningTrades: data.winningTrades,
        losingTrades: data.losingTrades,
      }
    })

    return NextResponse.json(dailyData)
  } catch (error) {
    console.error('Error fetching daily P&L:', error)
    return NextResponse.json(
      { error: 'Failed to fetch daily P&L' },
      { status: 500 }
    )
  }
}

