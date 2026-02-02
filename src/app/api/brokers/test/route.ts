import { NextRequest, NextResponse } from 'next/server'
import { createBrokerIntegration } from '@/lib/brokers'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { broker, credentials } = body

    if (!broker || !credentials) {
      return NextResponse.json(
        { success: false, error: 'Broker and credentials are required' },
        { status: 400 }
      )
    }

    // Test connection
    const integration = createBrokerIntegration(broker, credentials)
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

