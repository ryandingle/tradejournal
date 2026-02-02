import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/db'
import { createBrokerIntegration } from '@/lib/brokers'

export async function GET() {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const accounts = await prisma.brokerAccount.findMany({
      where: {
        userId: session.user.id,
      },
      include: {
        _count: {
          select: { trades: true },
        },
      },
      orderBy: {
        createdAt: 'asc', // Oldest first to match import order
      },
    })

    // Don't return credentials in the response
    const safeAccounts = accounts.map(account => ({
      ...account,
      credentials: undefined, // Remove credentials from response
    }))

    return NextResponse.json(safeAccounts)
  } catch (error) {
    console.error('Error fetching broker accounts:', error)
    return NextResponse.json(
      { error: 'Failed to fetch broker accounts' },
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
    const { name, broker, accountId, accountNumber, credentials, syncEnabled, initialBalance } = body

    // Verify user exists in database
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
    })

    if (!user) {
      console.error(`User not found: ${session.user.id}`)
      return NextResponse.json(
        { error: 'User not found. Please log in again.' },
        { status: 404 }
      )
    }

    // Check if account already exists - normalize accountId to string for comparison
    const accountIdStr = String(accountId || '').trim()
    const existing = await prisma.brokerAccount.findFirst({
      where: {
        userId: session.user.id,
        broker,
        accountId: accountIdStr,
      },
    })

    if (existing) {
      console.log(`[API] Account already exists: ${accountIdStr} -> ${existing.id}`)
      // Return existing account instead of error
      const { credentials: _, ...safeAccount } = existing
      return NextResponse.json(safeAccount)
    }

    // Only test connection if credentials are provided
    if (credentials && Object.keys(credentials).length > 0) {
      // Test connection before saving
      const integration = createBrokerIntegration(broker, credentials)
      const isConnected = await integration.testConnection()

      if (!isConnected) {
        return NextResponse.json(
          { error: 'Failed to connect to broker. Please check your credentials.' },
          { status: 400 }
        )
      }
    }

    // Encrypt/store credentials (in production, use proper encryption)
    try {
      const account = await prisma.brokerAccount.create({
        data: {
          userId: session.user.id,
          name,
          broker,
          accountId: accountIdStr, // Use normalized string
          accountNumber: accountNumber || null,
          credentials: credentials ? JSON.stringify(credentials) : JSON.stringify({}), // In production, encrypt this
          syncEnabled: syncEnabled !== false,
          initialBalance: initialBalance || 0,
          balance: initialBalance || 0, // Initial balance is also the current balance at creation
        },
      })

      // Remove credentials from response
      const { credentials: _, ...safeAccount } = account
      return NextResponse.json(safeAccount)
    } catch (error: any) {
      console.error('Error creating broker account:', error)
      // Provide more helpful error message
      if (error.code === 'P2003') {
        return NextResponse.json(
          { error: 'Foreign key constraint failed. Please ensure you are logged in with a valid account.' },
          { status: 400 }
        )
      }
      return NextResponse.json(
        { error: error.message || 'Failed to create broker account' },
        { status: 500 }
      )
    }
  } catch (error: any) {
    console.error('Error in POST /api/brokers:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to create broker account' },
      { status: 500 }
    )
  }
}

