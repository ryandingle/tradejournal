import { NextRequest, NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { prisma } from '@/lib/db'
import Stripe from 'stripe'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
  apiVersion: '2024-11-20.acacia',
})

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || ''

export async function POST(request: NextRequest) {
  try {
    const body = await request.text()
    const headersList = await headers()
    const signature = headersList.get('stripe-signature')

    if (!signature) {
      return NextResponse.json(
        { error: 'No signature' },
        { status: 400 }
      )
    }

    let event: Stripe.Event

    try {
      event = stripe.webhooks.constructEvent(body, signature, webhookSecret)
    } catch (err: any) {
      console.error('Webhook signature verification failed:', err.message)
      return NextResponse.json(
        { error: 'Invalid signature' },
        { status: 400 }
      )
    }

    // Handle the event
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session
        const subscriptionId = session.metadata?.subscriptionId
        const userId = session.metadata?.userId

        if (subscriptionId && userId) {
          // Get the subscription from Stripe
          const stripeSubscriptionId = session.subscription as string
          const stripeSubscription = await stripe.subscriptions.retrieve(stripeSubscriptionId)

          // Update subscription in database
          await prisma.subscription.update({
            where: { id: subscriptionId },
            data: {
              status: 'ACTIVE',
              stripeSubscriptionId: stripeSubscriptionId,
              paymentMethod: 'STRIPE',
              currentPeriodStart: new Date(stripeSubscription.current_period_start * 1000),
              currentPeriodEnd: new Date(stripeSubscription.current_period_end * 1000),
              trialEndDate: null,
            },
          })

          // Create payment record
          await prisma.payment.create({
            data: {
              subscriptionId,
              amount: (session.amount_total || 0) / 100,
              currency: session.currency || 'usd',
              status: 'completed',
              paymentMethod: 'STRIPE',
              stripePaymentIntentId: session.payment_intent as string,
              paidAt: new Date(),
            },
          })
        }
        break
      }

      case 'invoice.payment_succeeded': {
        const invoice = event.data.object as Stripe.Invoice
        const stripeSubscriptionId = invoice.subscription as string

        if (stripeSubscriptionId) {
          const subscription = await prisma.subscription.findFirst({
            where: { stripeSubscriptionId },
          })

          if (subscription) {
            const stripeSubscription = await stripe.subscriptions.retrieve(stripeSubscriptionId)

            await prisma.subscription.update({
              where: { id: subscription.id },
              data: {
                currentPeriodStart: new Date(stripeSubscription.current_period_start * 1000),
                currentPeriodEnd: new Date(stripeSubscription.current_period_end * 1000),
                status: 'ACTIVE',
              },
            })

            await prisma.payment.create({
              data: {
                subscriptionId: subscription.id,
                amount: (invoice.amount_paid || 0) / 100,
                currency: invoice.currency || 'usd',
                status: 'completed',
                paymentMethod: 'STRIPE',
                stripePaymentIntentId: invoice.payment_intent as string,
                paidAt: new Date(),
              },
            })
          }
        }
        break
      }

      case 'customer.subscription.deleted': {
        const stripeSubscription = event.data.object as Stripe.Subscription
        const subscription = await prisma.subscription.findFirst({
          where: { stripeSubscriptionId: stripeSubscription.id },
        })

        if (subscription) {
          await prisma.subscription.update({
            where: { id: subscription.id },
            data: {
              status: 'CANCELLED',
              cancelledAt: new Date(),
            },
          })
        }
        break
      }

      default:
        console.log(`Unhandled event type: ${event.type}`)
    }

    return NextResponse.json({ received: true })
  } catch (error) {
    console.error('Webhook error:', error)
    return NextResponse.json(
      { error: 'Webhook handler failed' },
      { status: 500 }
    )
  }
}

