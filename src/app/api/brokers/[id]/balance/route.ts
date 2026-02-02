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

    const brokerAccount = await prisma.brokerAccount.findUnique({
      where: {
        id: params.id,
        userId: session.user.id,
      },
      select: { initialBalance: true, balance: true },
    })

    if (!brokerAccount) {
      return NextResponse.json(
        { error: 'Broker account not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({ initialBalance: brokerAccount.initialBalance, balance: brokerAccount.balance })
  } catch (error) {
    console.error('Error fetching broker account balance:', error)
    return NextResponse.json(
      { error: 'Failed to fetch broker account balance' },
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
    const { balance, recalculate } = body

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

    // If recalculate is true, just recalculate balance from trades without updating initial balance
    if (recalculate === true) {
      const { updateAccountBalanceFromTrades } = await import('@/lib/accountBalance')
      await updateAccountBalanceFromTrades(params.id)

      // Get updated account with new balance
      const accountWithBalance = await prisma.brokerAccount.findUnique({
        where: { id: params.id },
        select: {
          id: true,
          name: true,
          initialBalance: true,
          balance: true,
        },
      })

      return NextResponse.json(accountWithBalance)
    }

    // Otherwise, update the balance (treat as initial balance)
    if (typeof balance !== 'number') {
      return NextResponse.json(
        { error: 'Balance must be a number' },
        { status: 400 }
      )
    }

    // When balance is manually updated, treat it as initial balance
    // Then recalculate current balance from trades
    const updated = await prisma.brokerAccount.update({
      where: {
        id: params.id,
        userId: session.user.id,
      },
      data: { 
        initialBalance: balance, // Store as initial balance
      },
      select: {
        id: true,
        name: true,
        initialBalance: true,
      },
    })

    // Recalculate current balance from trades
    const { updateAccountBalanceFromTrades } = await import('@/lib/accountBalance')
    await updateAccountBalanceFromTrades(params.id)

    // Get updated account with new balance
    const accountWithBalance = await prisma.brokerAccount.findUnique({
      where: { id: params.id },
      select: {
        id: true,
        name: true,
        initialBalance: true,
        balance: true,
      },
    })

    return NextResponse.json(accountWithBalance)
  } catch (error) {
    console.error('Error updating account balance:', error)
    return NextResponse.json(
      { error: 'Failed to update account balance' },
      { status: 500 }
    )
  }
}

