import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/db'
import Stripe from 'stripe'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
  apiVersion: '2024-11-20.acacia',
})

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
    const { paymentMethod } = body // 'stripe' or 'paypal'

    if (!paymentMethod || !['stripe', 'paypal'].includes(paymentMethod)) {
      return NextResponse.json(
        { error: 'Invalid payment method' },
        { status: 400 }
      )
    }

    // Get user subscription
    const userSubscription = await prisma.subscription.findUnique({
      where: { userId: session.user.id },
    })

    if (!userSubscription) {
      return NextResponse.json(
        { error: 'Subscription not found' },
        { status: 404 }
      )
    }

    if (paymentMethod === 'stripe') {
      // Create or retrieve Stripe customer
      let customerId = userSubscription.stripeCustomerId

      if (!customerId) {
        const customer = await stripe.customers.create({
          email: session.user.email || undefined,
          metadata: {
            userId: session.user.id,
          },
        })
        customerId = customer.id

        await prisma.subscription.update({
          where: { id: userSubscription.id },
          data: { stripeCustomerId: customerId },
        })
      }

      // Create checkout session
      const checkoutSession = await stripe.checkout.sessions.create({
        customer: customerId,
        payment_method_types: ['card'],
        mode: 'subscription',
        line_items: [
          {
            price_data: {
              currency: 'usd',
              product_data: {
                name: 'Trade Journal Monthly Subscription',
                description: 'Monthly subscription to Trade Journal',
              },
              recurring: {
                interval: 'month',
              },
              unit_amount: 1000, // $10.00 in cents
            },
            quantity: 1,
          },
        ],
        success_url: `${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/subscription?success=true`,
        cancel_url: `${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/subscription?canceled=true`,
        metadata: {
          userId: session.user.id,
          subscriptionId: userSubscription.id,
        },
      })

      return NextResponse.json({ url: checkoutSession.url })
    } else if (paymentMethod === 'paypal') {
      // PayPal integration will be handled separately
      // For now, return a placeholder
      return NextResponse.json(
        { error: 'PayPal integration coming soon' },
        { status: 501 }
      )
    }
  } catch (error) {
    console.error('Error creating checkout session:', error)
    return NextResponse.json(
      { error: 'Failed to create checkout session' },
      { status: 500 }
    )
  }
}

