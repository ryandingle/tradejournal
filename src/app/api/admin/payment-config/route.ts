import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/db'
import { isAdmin } from '@/lib/admin'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Check if user is admin
    if (!(await isAdmin(session.user.id))) {
      return NextResponse.json(
        { error: 'Forbidden - Admin access required' },
        { status: 403 }
      )
    }

    // Get payment config (create default if doesn't exist)
    let config = await prisma.paymentConfig.findFirst()

    if (!config) {
      // Create default config
      config = await prisma.paymentConfig.create({
        data: {
          stripePublishableKey: process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || '',
          stripeSecretKey: process.env.STRIPE_SECRET_KEY ? '***configured***' : '',
          stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET ? '***configured***' : '',
          paypalClientId: process.env.PAYPAL_CLIENT_ID || '',
          paypalClientSecret: process.env.PAYPAL_CLIENT_SECRET ? '***configured***' : '',
          paypalMode: process.env.PAYPAL_MODE || 'sandbox',
          paypalWebhookId: process.env.PAYPAL_WEBHOOK_ID || '',
          enabledProviders: process.env.ENABLED_PAYMENT_PROVIDERS?.split(',') || ['stripe'],
        },
      })
    }

    // Mask sensitive values for display
    const maskedConfig = {
      ...config,
      stripeSecretKey: config.stripeSecretKey ? '***configured***' : '',
      stripeWebhookSecret: config.stripeWebhookSecret ? '***configured***' : '',
      paypalClientSecret: config.paypalClientSecret ? '***configured***' : '',
    }

    return NextResponse.json(maskedConfig)
  } catch (error) {
    console.error('Error fetching payment config:', error)
    return NextResponse.json(
      { error: 'Failed to fetch payment config' },
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Check if user is admin
    if (!(await isAdmin(session.user.id))) {
      return NextResponse.json(
        { error: 'Forbidden - Admin access required' },
        { status: 403 }
      )
    }

    const body = await request.json()
    const {
      stripePublishableKey,
      stripeSecretKey,
      stripeWebhookSecret,
      paypalClientId,
      paypalClientSecret,
      paypalMode,
      paypalWebhookId,
      enabledProviders,
    } = body

    // Validate enabled providers
    if (enabledProviders && !Array.isArray(enabledProviders)) {
      return NextResponse.json(
        { error: 'enabledProviders must be an array' },
        { status: 400 }
      )
    }

    // Validate paypal mode
    if (paypalMode && !['sandbox', 'live'].includes(paypalMode)) {
      return NextResponse.json(
        { error: 'paypalMode must be "sandbox" or "live"' },
        { status: 400 }
      )
    }

    // Get or create config
    let config = await prisma.paymentConfig.findFirst()

    const updateData: any = {}
    
    // Only update fields that are provided (not undefined)
    if (stripePublishableKey !== undefined) updateData.stripePublishableKey = stripePublishableKey
    if (stripeSecretKey !== undefined && stripeSecretKey !== '***configured***') {
      updateData.stripeSecretKey = stripeSecretKey
    }
    if (stripeWebhookSecret !== undefined && stripeWebhookSecret !== '***configured***') {
      updateData.stripeWebhookSecret = stripeWebhookSecret
    }
    if (paypalClientId !== undefined) updateData.paypalClientId = paypalClientId
    if (paypalClientSecret !== undefined && paypalClientSecret !== '***configured***') {
      updateData.paypalClientSecret = paypalClientSecret
    }
    if (paypalMode !== undefined) updateData.paypalMode = paypalMode
    if (paypalWebhookId !== undefined) updateData.paypalWebhookId = paypalWebhookId
    if (enabledProviders !== undefined) updateData.enabledProviders = enabledProviders

    if (config) {
      config = await prisma.paymentConfig.update({
        where: { id: config.id },
        data: updateData,
      })
    } else {
      config = await prisma.paymentConfig.create({
        data: {
          stripePublishableKey: stripePublishableKey || '',
          stripeSecretKey: stripeSecretKey && stripeSecretKey !== '***configured***' ? stripeSecretKey : '',
          stripeWebhookSecret: stripeWebhookSecret && stripeWebhookSecret !== '***configured***' ? stripeWebhookSecret : '',
          paypalClientId: paypalClientId || '',
          paypalClientSecret: paypalClientSecret && paypalClientSecret !== '***configured***' ? paypalClientSecret : '',
          paypalMode: paypalMode || 'sandbox',
          paypalWebhookId: paypalWebhookId || '',
          enabledProviders: enabledProviders || ['stripe'],
        },
      })
    }

    // Mask sensitive values for response
    const maskedConfig = {
      ...config,
      stripeSecretKey: config.stripeSecretKey ? '***configured***' : '',
      stripeWebhookSecret: config.stripeWebhookSecret ? '***configured***' : '',
      paypalClientSecret: config.paypalClientSecret ? '***configured***' : '',
    }

    return NextResponse.json({
      ...maskedConfig,
      message: 'Payment configuration updated successfully. Note: Update environment variables for production use.',
    })
  } catch (error) {
    console.error('Error updating payment config:', error)
    return NextResponse.json(
      { error: 'Failed to update payment config' },
      { status: 500 }
    )
  }
}

