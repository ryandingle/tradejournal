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

    const where: any = {
      userId: session.user.id,
    }

    if (brokerAccountId) {
      if (brokerAccountId === 'null') {
        where.brokerAccountId = null
      } else {
        where.brokerAccountId = brokerAccountId
      }
    }

    if (startDate || endDate) {
      where.OR = []
      if (startDate) {
        where.OR.push({ startDate: { gte: new Date(startDate) } })
      }
      if (endDate) {
        where.OR.push({ endDate: { lte: new Date(endDate) } })
      }
    }

    const goals = await prisma.profitGoal.findMany({
      where,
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
      orderBy: {
        startDate: 'desc',
      },
    })

    return NextResponse.json(goals)
  } catch (error) {
    console.error('Error fetching profit goals:', error)
    return NextResponse.json(
      { error: 'Failed to fetch profit goals' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { startDate, endDate, targetAmount, notes, brokerAccountId, allAccounts } = body

    // Validate required fields
    if (!startDate || !endDate) {
      return NextResponse.json(
        { error: 'Start date and end date are required' },
        { status: 400 }
      )
    }

    if (targetAmount === undefined || targetAmount === null || isNaN(parseFloat(targetAmount))) {
      return NextResponse.json(
        { error: 'Target amount is required and must be a valid number' },
        { status: 400 }
      )
    }

    // Validate dates
    const start = new Date(startDate)
    const end = new Date(endDate)
    
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return NextResponse.json(
        { error: 'Invalid date format' },
        { status: 400 }
      )
    }

    if (end <= start) {
      return NextResponse.json(
        { error: 'End date must be after start date' },
        { status: 400 }
      )
    }

    const targetAmountNum = parseFloat(targetAmount)
    if (targetAmountNum <= 0) {
      return NextResponse.json(
        { error: 'Target amount must be greater than 0' },
        { status: 400 }
      )
    }

    // Helper function to create a profit goal for a specific account
    const createGoalForAccount = async (accountId: string | null, targetAmountValue: number) => {
      // Check if goal already exists for this period and account
      const existing = await prisma.profitGoal.findFirst({
        where: {
          userId: session.user.id,
          brokerAccountId: accountId,
          startDate: start,
          endDate: end,
        },
      })

      if (existing) {
        return null // Skip if already exists
      }

      // Calculate achieved amount from trades in this period
      const tradeWhere: any = {
        userId: session.user.id,
        exitDate: {
          gte: start,
          lte: end,
        },
        pnl: { not: null },
      }

      // Filter by account if specified
      if (accountId !== null && accountId !== undefined) {
        tradeWhere.brokerAccountId = accountId
      } else if (accountId === null) {
        tradeWhere.brokerAccountId = null
      }

      const trades = await prisma.trade.findMany({
        where: tradeWhere,
      })

      const achievedAmount = trades.reduce((sum, trade) => sum + (trade.pnl || 0), 0)
      const isAchieved = achievedAmount >= targetAmountValue

      return await prisma.profitGoal.create({
        data: {
          userId: session.user.id,
          brokerAccountId: accountId,
          startDate: start,
          endDate: end,
          targetAmount: targetAmountValue,
          achievedAmount,
          isAchieved,
          notes: notes || null,
        },
      })
    }

    // If allAccounts is true, create a goal for each broker account
    if (allAccounts) {
      // Fetch all broker accounts for the user
      const brokerAccounts = await prisma.brokerAccount.findMany({
        where: {
          userId: session.user.id,
        },
        select: {
          id: true,
        },
      })

      if (brokerAccounts.length === 0) {
        return NextResponse.json(
          { error: 'No broker accounts found. Please create an account first.' },
          { status: 400 }
        )
      }

      // Create goals for all accounts
      const createdGoals = await Promise.all(
        brokerAccounts.map(account => createGoalForAccount(account.id, targetAmountNum))
      )

      // Filter out nulls (goals that already existed)
      const newGoals = createdGoals.filter(goal => goal !== null) as any[]

      if (newGoals.length === 0) {
        return NextResponse.json(
          { error: 'Profit goals already exist for all accounts for this period' },
          { status: 400 }
        )
      }

      return NextResponse.json({
        goals: newGoals,
        count: newGoals.length,
        message: `Profit goal created for ${newGoals.length} account(s)`,
      }, { status: 201 })
    }

    // Single goal creation (existing logic)
    const accountId = brokerAccountId === undefined ? null : (brokerAccountId === null ? null : brokerAccountId)
    const goal = await createGoalForAccount(accountId, targetAmountNum)

    if (!goal) {
      return NextResponse.json(
        { error: 'Profit goal already exists for this period and account' },
        { status: 400 }
      )
    }

    return NextResponse.json(goal, { status: 201 })
  } catch (error: any) {
    console.error('Error creating profit goal:', error)
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      meta: error.meta,
      stack: error.stack,
    })
    
    // Handle Prisma unique constraint errors
    if (error.code === 'P2002') {
      const field = error.meta?.target || 'unknown field'
      return NextResponse.json(
        { error: `Profit goal already exists for this period${field !== 'unknown field' ? ` (${field})` : ''}` },
        { status: 400 }
      )
    }
    
    // Handle Prisma foreign key constraint errors
    if (error.code === 'P2003') {
      return NextResponse.json(
        { error: 'Invalid account reference. Please ensure the account exists.' },
        { status: 400 }
      )
    }
    
    // Return more detailed error message in development
    const errorMessage = process.env.NODE_ENV === 'development' 
      ? error.message || 'Failed to create profit goal'
      : 'Failed to create profit goal'
    
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    )
  }
}

