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

    const goal = await prisma.profitGoal.findUnique({
      where: {
        id: params.id,
        userId: session.user.id,
      },
    })

    if (!goal) {
      return NextResponse.json({ error: 'Profit goal not found' }, { status: 404 })
    }

    return NextResponse.json(goal)
  } catch (error) {
    console.error('Error fetching profit goal:', error)
    return NextResponse.json(
      { error: 'Failed to fetch profit goal' },
      { status: 500 }
    )
  }
}

export async function PUT(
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

    const body = await request.json()
    const { startDate, endDate, targetAmount, notes, brokerAccountId } = body

    // Get existing goal
    const existing = await prisma.profitGoal.findUnique({
      where: {
        id: params.id,
        userId: session.user.id,
      },
    })

    if (!existing) {
      return NextResponse.json({ error: 'Profit goal not found' }, { status: 404 })
    }

    const start = startDate ? new Date(startDate) : existing.startDate
    const end = endDate ? new Date(endDate) : existing.endDate
    const accountId = brokerAccountId !== undefined 
      ? (brokerAccountId === null ? null : brokerAccountId)
      : existing.brokerAccountId

    // Recalculate achieved amount from trades in this period
    const tradeWhere: any = {
      userId: session.user.id,
      exitDate: {
        gte: start,
        lte: end,
      },
      pnl: { not: null },
    }

    // Filter by account if specified
    if (accountId !== undefined && accountId !== null) {
      tradeWhere.brokerAccountId = accountId
    } else if (accountId === null) {
      tradeWhere.brokerAccountId = null
    }

    const trades = await prisma.trade.findMany({
      where: tradeWhere,
    })

    const achievedAmount = trades.reduce((sum, trade) => sum + (trade.pnl || 0), 0)
    const isAchieved = achievedAmount >= (targetAmount || existing.targetAmount)

    const updated = await prisma.profitGoal.update({
      where: {
        id: params.id,
        userId: session.user.id,
      },
      data: {
        brokerAccountId: accountId !== undefined ? accountId : existing.brokerAccountId,
        startDate: start,
        endDate: end,
        targetAmount: targetAmount ?? existing.targetAmount,
        achievedAmount,
        isAchieved,
        notes: notes !== undefined ? notes : existing.notes,
      },
    })

    const updatedWithAccount = await prisma.profitGoal.findUnique({
      where: {
        id: params.id,
        userId: session.user.id,
      },
      include: {
        brokerAccount: {
          select: {
            id: true,
            name: true,
            broker: true,
            accountId: true,
          },
        },
      },
    })

    return NextResponse.json(updatedWithAccount)
  } catch (error) {
    console.error('Error updating profit goal:', error)
    return NextResponse.json(
      { error: 'Failed to update profit goal' },
      { status: 500 }
    )
  }
}

export async function DELETE(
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

    await prisma.profitGoal.delete({
      where: {
        id: params.id,
        userId: session.user.id,
      },
    })

    return NextResponse.json({ message: 'Profit goal deleted' }, { status: 200 })
  } catch (error) {
    console.error('Error deleting profit goal:', error)
    return NextResponse.json(
      { error: 'Failed to delete profit goal' },
      { status: 500 }
    )
  }
}

