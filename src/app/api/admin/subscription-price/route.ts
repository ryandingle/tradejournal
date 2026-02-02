import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/db'
import { isAdmin } from '@/lib/admin'

// Store subscription price in a settings table or environment variable
// For simplicity, we'll use a Settings model or just return the price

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

    // Get current subscription price (default is 10.0)
    // In a real app, you'd store this in a settings table
    const price = parseFloat(process.env.SUBSCRIPTION_PRICE || '10.0')

    return NextResponse.json({ price })
  } catch (error) {
    console.error('Error fetching subscription price:', error)
    return NextResponse.json(
      { error: 'Failed to fetch subscription price' },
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
    const { price } = body

    if (!price || typeof price !== 'number' || price <= 0) {
      return NextResponse.json(
        { error: 'Invalid price' },
        { status: 400 }
      )
    }

    // In a real app, you'd update a settings table
    // For now, we'll just update the environment variable note
    // and update existing subscriptions' price field
    await prisma.subscription.updateMany({
      data: { price },
    })

    return NextResponse.json({ 
      price,
      message: 'Subscription price updated. Note: Update SUBSCRIPTION_PRICE environment variable for new subscriptions.' 
    })
  } catch (error) {
    console.error('Error updating subscription price:', error)
    return NextResponse.json(
      { error: 'Failed to update subscription price' },
      { status: 500 }
    )
  }
}

