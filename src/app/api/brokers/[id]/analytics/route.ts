import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/db'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Verify the account belongs to the user
    const account = await prisma.brokerAccount.findUnique({
      where: {
        id: params.id,
        userId: session.user.id,
      },
    })

    if (!account) {
      return NextResponse.json(
        { error: 'Account not found' },
        { status: 404 }
      )
    }

    // Get all trades for this account
    const trades = await prisma.trade.findMany({
      where: {
        userId: session.user.id,
        brokerAccountId: params.id,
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

    // Calculate current equity (balance + unrealized P&L from open trades)
    // For open trades, we'd need to calculate unrealized P&L, but for now just use balance
    const currentEquity = account.balance

    return NextResponse.json({
      account: {
        id: account.id,
        name: account.name,
        balance: account.balance,
      },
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
        currentEquity: Number(currentEquity.toFixed(2)),
      },
    })
  } catch (error) {
    console.error('Error fetching account analytics:', error)
    return NextResponse.json(
      { error: 'Failed to fetch account analytics' },
      { status: 500 }
    )
  }
}

