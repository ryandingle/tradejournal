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
    const { startDate, endDate } = body

    const account = await prisma.brokerAccount.findFirst({
      where: { 
        id: params.id,
        userId: session.user.id,
      },
    })

    if (!account) {
      return NextResponse.json({ error: 'Account not found' }, { status: 404 })
    }

    if (!account.isActive || !account.syncEnabled) {
      return NextResponse.json(
        { error: 'Account is not active or sync is disabled' },
        { status: 400 }
      )
    }

    // Create sync record
    const sync = await prisma.brokerSync.create({
      data: {
        brokerAccountId: account.id,
        status: 'in_progress',
      },
    })

    try {
      // Parse credentials
      const credentials = JSON.parse(account.credentials)
      
      // Create broker integration
      const integration = createBrokerIntegration(account.broker, credentials)
      
      // Connect and fetch trades
      await integration.connect()
      const brokerTrades = await integration.getTrades(
        startDate ? new Date(startDate) : undefined,
        endDate ? new Date(endDate) : undefined
      )

      let tradesImported = 0
      let tradesUpdated = 0
      const errors: string[] = []

      // Import/update trades
      for (const brokerTrade of brokerTrades) {
        try {
          // Check if trade already exists
          const existingTrade = await prisma.trade.findFirst({
            where: {
              brokerAccountId: account.id,
              brokerTradeId: brokerTrade.id,
            },
          })

          if (existingTrade) {
            // Update existing trade
            await prisma.trade.update({
              where: { id: existingTrade.id },
              data: {
                symbol: brokerTrade.symbol,
                instrument: brokerTrade.instrument,
                direction: brokerTrade.direction,
                entryDate: brokerTrade.entryDate,
                exitDate: brokerTrade.exitDate,
                entryPrice: brokerTrade.entryPrice,
                exitPrice: brokerTrade.exitPrice,
                quantity: brokerTrade.quantity,
                positionSize: brokerTrade.positionSize,
                stopLoss: brokerTrade.stopLoss,
                takeProfit: brokerTrade.takeProfit,
                commission: brokerTrade.commission,
                fees: brokerTrade.fees,
                pnl: brokerTrade.pnl,
                pnlPercent: brokerTrade.pnlPercent,
                strategy: brokerTrade.strategy,
                setup: brokerTrade.setup,
                timeframe: brokerTrade.timeframe,
                notes: brokerTrade.notes || existingTrade.notes,
              },
            })
            tradesUpdated++
          } else {
            // Create new trade
            // Calculate P&L if not provided
            let pnl = brokerTrade.pnl
            let pnlPercent = brokerTrade.pnlPercent
            if (!pnl && brokerTrade.exitPrice && brokerTrade.entryPrice) {
              const priceDiff = brokerTrade.direction === 'Long'
                ? brokerTrade.exitPrice - brokerTrade.entryPrice
                : brokerTrade.entryPrice - brokerTrade.exitPrice
              pnl = priceDiff * brokerTrade.quantity - brokerTrade.commission - brokerTrade.fees
              pnlPercent = (priceDiff / brokerTrade.entryPrice) * 100
            }

            await prisma.trade.create({
              data: {
                userId: session.user.id,
                symbol: brokerTrade.symbol,
                instrument: brokerTrade.instrument,
                direction: brokerTrade.direction,
                entryDate: brokerTrade.entryDate,
                exitDate: brokerTrade.exitDate,
                entryPrice: brokerTrade.entryPrice,
                exitPrice: brokerTrade.exitPrice,
                quantity: brokerTrade.quantity,
                positionSize: brokerTrade.positionSize,
                stopLoss: brokerTrade.stopLoss,
                takeProfit: brokerTrade.takeProfit,
                commission: brokerTrade.commission,
                fees: brokerTrade.fees,
                pnl,
                pnlPercent,
                strategy: brokerTrade.strategy,
                setup: brokerTrade.setup,
                timeframe: brokerTrade.timeframe,
                notes: brokerTrade.notes || '',
                brokerAccountId: account.id,
                brokerTradeId: brokerTrade.id,
              },
            })
            tradesImported++
          }
        } catch (error: any) {
          errors.push(`Error processing trade ${brokerTrade.id}: ${error.message}`)
        }
      }

      // Update sync record
      await prisma.brokerSync.update({
        where: { id: sync.id },
        data: {
          status: errors.length > 0 ? 'partial' : 'success',
          tradesImported,
          tradesUpdated,
          errorMessage: errors.length > 0 ? errors.join('; ') : null,
          completedAt: new Date(),
          metadata: JSON.stringify({
            totalTrades: brokerTrades.length,
            errors: errors.length,
          }),
        },
      })

      // Update account last sync time
      await prisma.brokerAccount.update({
        where: { id: account.id },
        data: {
          lastSyncAt: new Date(),
        },
      })

      return NextResponse.json({
        success: true,
        tradesImported,
        tradesUpdated,
        errors: errors.length > 0 ? errors : undefined,
      })
    } catch (error: any) {
      // Update sync record with error
      await prisma.brokerSync.update({
        where: { id: sync.id },
        data: {
          status: 'error',
          errorMessage: error.message,
          completedAt: new Date(),
        },
      })

      return NextResponse.json(
        { error: error.message || 'Failed to sync trades' },
        { status: 500 }
      )
    }
  } catch (error: any) {
    console.error('Error syncing broker account:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to sync broker account' },
      { status: 500 }
    )
  }
}

