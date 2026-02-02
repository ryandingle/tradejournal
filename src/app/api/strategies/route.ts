import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Get all unique strategies from user's trades
    const trades = await prisma.trade.findMany({
      where: {
        userId: session.user.id,
        strategy: { not: null },
      },
      select: {
        strategy: true,
      },
      distinct: ['strategy'],
    })

    const strategies = trades
      .map(t => t.strategy)
      .filter((s): s is string => s !== null && s.trim() !== '')
      .sort()

    return NextResponse.json({ strategies })
  } catch (error) {
    console.error('Error fetching strategies:', error)
    return NextResponse.json(
      { error: 'Failed to fetch strategies' },
      { status: 500 }
    )
  }
}

