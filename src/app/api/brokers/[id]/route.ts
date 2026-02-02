import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/db'
import { createBrokerIntegration } from '@/lib/brokers'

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

    const account = await prisma.brokerAccount.findFirst({
      where: { 
        id: params.id,
        userId: session.user.id,
      },
      include: {
        _count: {
          select: { trades: true },
        },
      },
    })

    if (!account) {
      return NextResponse.json({ error: 'Account not found' }, { status: 404 })
    }

    // Don't return credentials
    const { credentials: _, ...safeAccount } = account
    return NextResponse.json(safeAccount)
  } catch (error) {
    console.error('Error fetching broker account:', error)
    return NextResponse.json(
      { error: 'Failed to fetch broker account' },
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
    const { name, credentials, syncEnabled, isActive } = body

    const account = await prisma.brokerAccount.findFirst({
      where: { 
        id: params.id,
        userId: session.user.id,
      },
    })

    if (!account) {
      return NextResponse.json({ error: 'Account not found' }, { status: 404 })
    }

    // If credentials are provided, test connection
    if (credentials) {
      const integration = createBrokerIntegration(account.broker, credentials)
      const isConnected = await integration.testConnection()

      if (!isConnected) {
        return NextResponse.json(
          { error: 'Failed to connect to broker. Please check your credentials.' },
          { status: 400 }
        )
      }
    }

    const updated = await prisma.brokerAccount.update({
      where: { id: params.id },
      data: {
        name,
        credentials: credentials ? JSON.stringify(credentials) : undefined,
        syncEnabled,
        isActive,
      },
    })

    const { credentials: _, ...safeAccount } = updated
    return NextResponse.json(safeAccount)
  } catch (error: any) {
    console.error('Error updating broker account:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to update broker account' },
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

    // Verify ownership
    const existing = await prisma.brokerAccount.findFirst({
      where: { 
        id: params.id,
        userId: session.user.id,
      },
    })

    if (!existing) {
      return NextResponse.json(
        { error: 'Account not found' },
        { status: 404 }
      )
    }

    await prisma.brokerAccount.delete({
      where: { id: params.id },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting broker account:', error)
    return NextResponse.json(
      { error: 'Failed to delete broker account' },
      { status: 500 }
    )
  }
}

