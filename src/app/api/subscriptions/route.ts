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

    const subscription = await prisma.subscription.findUnique({
      where: { userId: session.user.id },
      include: {
        payments: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
      },
    })

    if (!subscription) {
      return NextResponse.json(
        { error: 'Subscription not found' },
        { status: 404 }
      )
    }

    // Check if user is admin - admins bypass subscription
    const userIsAdmin = await isAdmin(session.user.id)
    if (userIsAdmin) {
      return NextResponse.json({
        ...subscription,
        status: 'ACTIVE',
        isActive: true,
        isAdmin: true,
      })
    }

    // Check if trial has expired
    const now = new Date()
    let status = subscription.status
    let isActive = false

    if (subscription.status === 'TRIAL' && subscription.trialEndDate) {
      if (now > subscription.trialEndDate) {
        status = 'EXPIRED'
        isActive = false
        // Update subscription status
        await prisma.subscription.update({
          where: { id: subscription.id },
          data: { status: 'EXPIRED' },
        })
      } else {
        isActive = true
      }
    } else if (subscription.status === 'ACTIVE') {
      if (subscription.currentPeriodEnd && now > subscription.currentPeriodEnd) {
        status = 'EXPIRED'
        isActive = false
        await prisma.subscription.update({
          where: { id: subscription.id },
          data: { status: 'EXPIRED' },
        })
      } else {
        isActive = true
      }
    }

    return NextResponse.json({
      ...subscription,
      status,
      isActive,
    })
  } catch (error) {
    console.error('Error fetching subscription:', error)
    return NextResponse.json(
      { error: 'Failed to fetch subscription' },
      { status: 500 }
    )
  }
}

