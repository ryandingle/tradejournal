import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/db'
import { createBrokerIntegration } from '@/lib/brokers'

export async function POST(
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
    const { credentials } = body

    const account = await prisma.brokerAccount.findFirst({
      where: { 
        id: params.id,
        userId: session.user.id,
      },
    })

    if (!account) {
      return NextResponse.json({ error: 'Account not found' }, { status: 404 })
    }

    // Use provided credentials or existing ones
    const creds = credentials ? JSON.parse(JSON.stringify(credentials)) : JSON.parse(account.credentials)

    // Test connection
    const integration = createBrokerIntegration(account.broker, creds)
    const isConnected = await integration.testConnection()

    if (!isConnected) {
      return NextResponse.json(
        { success: false, error: 'Failed to connect to broker' },
        { status: 400 }
      )
    }

    // Get account info
    const accountInfo = await integration.getAccountInfo()

    return NextResponse.json({
      success: true,
      accountInfo,
    })
  } catch (error: any) {
    console.error('Error testing broker connection:', error)
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to test connection' },
      { status: 500 }
    )
  }
}

