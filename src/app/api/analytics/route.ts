import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/db'
import { differenceInMinutes } from 'date-fns'

// Helper function to determine trade type
function getTradeType(startDate: Date | string, endDate: Date | string): 'Scalp' | 'Day Trade' | 'Swing' | 'Position' | 'Unknown' {
  const start = new Date(startDate)
  const end = new Date(endDate)

  const minutes = differenceInMinutes(end, start)
  const hours = minutes / 60
  const days = hours / 24

  if (minutes <= 30) {
    return 'Scalp'
  } else if (hours < 24) {
    return 'Day Trade'
  } else if (days <= 7) {
    return 'Swing'
  } else if (days > 7) {
    return 'Position'
  }
  return 'Unknown'
}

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
    const brokerAccountId = searchParams.get('brokerAccountId')

    const where: any = {
      userId: session.user.id,
    }

    // Filter by broker account if specified
    if (brokerAccountId) {
      if (brokerAccountId === 'all' || brokerAccountId === '') {
        // Show all accounts - no filter
      } else if (brokerAccountId === 'null') {
        // Show only trades without a broker account
        where.brokerAccountId = null
      } else {
        // Filter by specific broker account
        where.brokerAccountId = brokerAccountId
      }
    }

    const trades = await prisma.trade.findMany({
      where,
      include: {
        tags: {
          include: {
            tag: true,
          },
        },
      },
    })

    const closedTrades = trades.filter(t => t.exitPrice !== null && t.pnl !== null)
    const openTrades = trades.filter(t => t.exitPrice === null)

    // Calculate statistics
    const totalTrades = closedTrades.length
    const winningTrades = closedTrades.filter(t => (t.pnl || 0) > 0)
    const losingTrades = closedTrades.filter(t => (t.pnl || 0) < 0)
    const winRate = totalTrades > 0 ? (winningTrades.length / totalTrades) * 100 : 0

    const totalPnL = closedTrades.reduce((sum, t) => sum + (t.pnl || 0), 0)
    const avgWin = winningTrades.length > 0
      ? winningTrades.reduce((sum, t) => sum + (t.pnl || 0), 0) / winningTrades.length
      : 0
    const avgLoss = losingTrades.length > 0
      ? losingTrades.reduce((sum, t) => sum + (t.pnl || 0), 0) / losingTrades.length
      : 0
    const profitFactor = avgLoss !== 0 ? Math.abs(avgWin * winningTrades.length / (avgLoss * losingTrades.length)) : 0

    const largestWin = Math.max(...closedTrades.map(t => t.pnl || 0), 0)
    const largestLoss = Math.min(...closedTrades.map(t => t.pnl || 0), 0)

    // Strategy performance
    const strategyStats: Record<string, any> = {}
    closedTrades.forEach(trade => {
      if (trade.strategy) {
        if (!strategyStats[trade.strategy]) {
          strategyStats[trade.strategy] = {
            trades: 0,
            wins: 0,
            losses: 0,
            pnl: 0,
          }
        }
        strategyStats[trade.strategy].trades++
        if ((trade.pnl || 0) > 0) {
          strategyStats[trade.strategy].wins++
        } else {
          strategyStats[trade.strategy].losses++
        }
        strategyStats[trade.strategy].pnl += trade.pnl || 0
      }
    })

    // Instrument performance
    const instrumentStats: Record<string, any> = {}
    closedTrades.forEach(trade => {
      if (!instrumentStats[trade.instrument]) {
        instrumentStats[trade.instrument] = {
          trades: 0,
          wins: 0,
          losses: 0,
          pnl: 0,
        }
      }
      instrumentStats[trade.instrument].trades++
      if ((trade.pnl || 0) > 0) {
        instrumentStats[trade.instrument].wins++
      } else {
        instrumentStats[trade.instrument].losses++
      }
      instrumentStats[trade.instrument].pnl += trade.pnl || 0
    })

    // Trade Type Performance (Scalp, Day Trade, Swing, Position)
    const tradeTypeStats: Record<string, { count: number; totalPnL: number; totalDurationMinutes: number }> = {
      'Scalp': { count: 0, totalPnL: 0, totalDurationMinutes: 0 },
      'Day Trade': { count: 0, totalPnL: 0, totalDurationMinutes: 0 },
      'Swing': { count: 0, totalPnL: 0, totalDurationMinutes: 0 },
      'Position': { count: 0, totalPnL: 0, totalDurationMinutes: 0 },
    }

    closedTrades.forEach(trade => {
      if (trade.entryDate && trade.exitDate && trade.pnl !== null) {
        const type = getTradeType(trade.entryDate, trade.exitDate)
        const durationMinutes = differenceInMinutes(trade.exitDate, trade.entryDate)
        if (tradeTypeStats[type]) {
          tradeTypeStats[type].count++
          tradeTypeStats[type].totalPnL += trade.pnl
          tradeTypeStats[type].totalDurationMinutes += durationMinutes
        }
      }
    })

    // Calculate average duration for each trade type
    const tradeTypeStatsWithAvgDuration = Object.fromEntries(
      Object.entries(tradeTypeStats).map(([type, stats]) => [
        type,
        {
          ...stats,
          avgDuration: stats.count > 0 ? stats.totalDurationMinutes / stats.count : 0, // in minutes
        },
      ])
    )

    // Monthly P&L
    const monthlyPnL: Record<string, number> = {}
    closedTrades.forEach(trade => {
      const month = new Date(trade.exitDate || trade.entryDate).toISOString().slice(0, 7)
      if (!monthlyPnL[month]) {
        monthlyPnL[month] = 0
      }
      monthlyPnL[month] += trade.pnl || 0
    })

    // Equity curve
    const equityCurve = []
    let runningTotal = 0
    const sortedTrades = [...closedTrades].sort((a, b) => 
      new Date(a.exitDate || a.entryDate).getTime() - new Date(b.exitDate || b.entryDate).getTime()
    )
    sortedTrades.forEach(trade => {
      runningTotal += trade.pnl || 0
      equityCurve.push({
        date: trade.exitDate || trade.entryDate,
        equity: runningTotal,
      })
    })

    // Calculate Consistency Score based on profit goal achievement
    let consistencyScore = 0
    
    // Fetch profit goals for the user (with error handling in case table doesn't exist yet)
    let profitGoals: any[] = []
    try {
      profitGoals = await prisma.profitGoal.findMany({
        where: {
          userId: session.user.id,
          endDate: { lte: new Date() }, // Only completed goals
        },
        orderBy: {
          startDate: 'desc',
        },
      })
    } catch (error: any) {
      // If ProfitGoal table doesn't exist yet, just use empty array
      if (error.code !== 'P2021' && error.code !== 'P2001') {
        console.error('Error fetching profit goals:', error)
      }
      profitGoals = []
    }

    if (profitGoals.length > 0) {
      // Calculate consistency based on how many goals were achieved
      const achievedGoals = profitGoals.filter(g => g.isAchieved).length
      const goalAchievementRate = achievedGoals / profitGoals.length
      
      // Base score: percentage of goals achieved (0-70 points)
      const goalAchievementScore = goalAchievementRate * 70
      
      // Bonus: consistency in meeting goals (0-30 points)
      // Check if goals are consistently met (not just overall rate, but pattern)
      let consistencyBonus = 0
      if (profitGoals.length >= 4) {
        // Check last 4 periods for consistency pattern
        const recentGoals = profitGoals.slice(0, 4)
        const recentAchieved = recentGoals.filter(g => g.isAchieved).length
        
        // If 3 or 4 of last 4 were achieved, give bonus
        if (recentAchieved >= 3) {
          consistencyBonus = 30
        } else if (recentAchieved === 2) {
          consistencyBonus = 15
        }
      } else if (profitGoals.length >= 2) {
        // For 2-3 goals, simpler bonus
        const recentAchieved = profitGoals.slice(0, 2).filter(g => g.isAchieved).length
        if (recentAchieved === 2) {
          consistencyBonus = 20
        } else if (recentAchieved === 1) {
          consistencyBonus = 10
        }
      }
      
      consistencyScore = goalAchievementScore + consistencyBonus
    } else if (closedTrades.length >= 10) {
      // 1. P&L Consistency (Coefficient of Variation)
      const pnlValues = closedTrades.map(t => t.pnl || 0)
      const pnlMean = totalPnL / closedTrades.length
      const pnlVariance = pnlValues.reduce((sum, pnl) => sum + Math.pow(pnl - pnlMean, 2), 0) / closedTrades.length
      const pnlStdDev = Math.sqrt(pnlVariance)
      const pnlCoefficientOfVariation = pnlMean !== 0 ? Math.abs(pnlStdDev / pnlMean) : 1
      // Lower CV = higher consistency (invert and scale to 0-40 points)
      const pnlConsistency = Math.max(0, 40 * (1 - Math.min(1, pnlCoefficientOfVariation / 2)))

      // 2. Win Rate Stability (calculate win rate for first half vs second half)
      const midPoint = Math.floor(closedTrades.length / 2)
      const firstHalf = closedTrades.slice(0, midPoint)
      const secondHalf = closedTrades.slice(midPoint)
      
      const firstHalfWins = firstHalf.filter(t => (t.pnl || 0) > 0).length
      const secondHalfWins = secondHalf.filter(t => (t.pnl || 0) > 0).length
      const firstHalfWinRate = firstHalf.length > 0 ? firstHalfWins / firstHalf.length : 0
      const secondHalfWinRate = secondHalf.length > 0 ? secondHalfWins / secondHalf.length : 0
      const winRateDifference = Math.abs(firstHalfWinRate - secondHalfWinRate)
      // Lower difference = higher consistency (scale to 0-30 points)
      const winRateConsistency = Math.max(0, 30 * (1 - winRateDifference))

      // 3. Trade Frequency Regularity (check if trades are evenly distributed)
      const tradeDates = sortedTrades.map(t => new Date(t.exitDate || t.entryDate).getTime())
      const dateRange = Math.max(...tradeDates) - Math.min(...tradeDates)
      const avgDaysBetweenTrades = dateRange / (closedTrades.length - 1)
      
      // Calculate variance in days between trades
      const daysBetweenTrades: number[] = []
      for (let i = 1; i < tradeDates.length; i++) {
        daysBetweenTrades.push((tradeDates[i] - tradeDates[i - 1]) / (1000 * 60 * 60 * 24))
      }
      const avgDays = daysBetweenTrades.reduce((sum, d) => sum + d, 0) / daysBetweenTrades.length
      const daysVariance = daysBetweenTrades.reduce((sum, d) => sum + Math.pow(d - avgDays, 2), 0) / daysBetweenTrades.length
      const daysStdDev = Math.sqrt(daysVariance)
      const daysCoefficientOfVariation = avgDays > 0 ? daysStdDev / avgDays : 1
      // Lower CV = higher consistency (scale to 0-30 points)
      const frequencyConsistency = Math.max(0, 30 * (1 - Math.min(1, daysCoefficientOfVariation)))

      consistencyScore = pnlConsistency + winRateConsistency + frequencyConsistency
    } else if (closedTrades.length >= 5) {
      // Simplified calculation for fewer trades
      const pnlValues = closedTrades.map(t => t.pnl || 0)
      const pnlMean = totalPnL / closedTrades.length
      const pnlVariance = pnlValues.reduce((sum, pnl) => sum + Math.pow(pnl - pnlMean, 2), 0) / closedTrades.length
      const pnlStdDev = Math.sqrt(pnlVariance)
      const pnlCoefficientOfVariation = pnlMean !== 0 ? Math.abs(pnlStdDev / pnlMean) : 1
      consistencyScore = Math.max(0, 100 * (1 - Math.min(1, pnlCoefficientOfVariation / 2)))
    }

    return NextResponse.json({
      overview: {
        totalTrades,
        openTrades: openTrades.length,
        winningTrades: winningTrades.length,
        losingTrades: losingTrades.length,
        winRate: Number(winRate.toFixed(2)),
        totalPnL: Number(totalPnL.toFixed(2)),
        avgWin: Number(avgWin.toFixed(2)),
        avgLoss: Number(avgLoss.toFixed(2)),
        profitFactor: Number(profitFactor.toFixed(2)),
        largestWin: Number(largestWin.toFixed(2)),
        largestLoss: Number(largestLoss.toFixed(2)),
        consistencyScore: Number(Math.min(100, Math.max(0, consistencyScore)).toFixed(1)),
        profitGoalsCount: profitGoals?.length || 0,
        profitGoalsAchieved: profitGoals?.filter(g => g.isAchieved).length || 0,
      },
      strategyStats,
      instrumentStats,
      tradeTypeStats: tradeTypeStatsWithAvgDuration,
      monthlyPnL,
      equityCurve,
    })
  } catch (error) {
    console.error('Error calculating analytics:', error)
    return NextResponse.json(
      { error: 'Failed to calculate analytics' },
      { status: 500 }
    )
  }
}

