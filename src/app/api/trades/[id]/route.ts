import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/db'
import { updateAccountBalanceFromTrades } from '@/lib/accountBalance'
import { updateProfitGoalsForUser } from '@/lib/profitGoal'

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

    const trade = await prisma.trade.findFirst({
      where: { 
        id: params.id,
        userId: session.user.id,
      },
      include: {
        tags: {
          include: {
            tag: true,
          },
        },
      },
    })

    if (!trade) {
      return NextResponse.json({ error: 'Trade not found' }, { status: 404 })
    }

    return NextResponse.json(trade)
  } catch (error) {
    console.error('Error fetching trade:', error)
    return NextResponse.json(
      { error: 'Failed to fetch trade' },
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

    // Verify ownership
    const existing = await prisma.trade.findFirst({
      where: { 
        id: params.id,
        userId: session.user.id,
      },
    })

    if (!existing) {
      return NextResponse.json(
        { error: 'Trade not found' },
        { status: 404 }
      )
    }

    const body = await request.json()
    const {
      symbol,
      instrument,
      direction,
      entryDate,
      exitDate,
      entryPrice,
      exitPrice,
      quantity,
      positionSize,
      stopLoss,
      takeProfit,
      commission,
      fees,
      strategy,
      setup,
      timeframe,
      notes,
      screenshot,
      tagIds,
    } = body

    // Calculate P&L if exit price is provided
    let pnl = null
    let pnlPercent = null
    if (exitPrice && entryPrice) {
      const priceDiff = direction === 'Long' 
        ? exitPrice - entryPrice 
        : entryPrice - exitPrice
      
      // For futures, we need to account for contract multiplier
      const futuresMultipliers: Record<string, number> = {
        // E-mini contracts
        ES: 50,   // E-mini S&P 500
        NQ: 20,   // E-mini NASDAQ
        YM: 5,    // E-mini Dow
        RTY: 50,  // E-mini Russell 2000
        // E-micro contracts
        MES: 5,   // E-micro S&P 500
        MNQ: 2,   // E-micro NASDAQ
        MYM: 0.5, // E-micro Dow
        MGC: 10,  // E-micro Gold
        // Energy
        CL: 1000, // Crude Oil
        NG: 10000, // Natural Gas
        // Metals
        GC: 100,  // Gold (regular)
        SI: 5000, // Silver
        // Bonds
        ZB: 1000, // 30-Year Treasury Bond
        ZN: 1000, // 10-Year Treasury Note
        ZF: 1000, // 5-Year Treasury Note
        // Currency
        EUR: 125000, // Euro FX
        GBP: 62500,  // British Pound
        JPY: 12500000, // Japanese Yen
      }
      
      let multiplier = 1
      if (instrument === 'Futures') {
        // First, try to get multiplier from symbol lookup
        const symbolUpper = symbol?.toUpperCase() || ''
        
        // Try full symbol first (e.g., "MGCG6" -> check "MGCG6", then "MGC", then "GC")
        let foundMultiplier = futuresMultipliers[symbolUpper]
        
        if (!foundMultiplier && symbolUpper.length >= 3) {
          // Try 3-letter prefix for mini contracts (e.g., "MGC" from "MGCG6")
          const prefix3 = symbolUpper.substring(0, 3)
          foundMultiplier = futuresMultipliers[prefix3]
        }
        
        if (!foundMultiplier && symbolUpper.length >= 2) {
          // Try 2-letter prefix (e.g., "GC" from "GCG6")
          const prefix2 = symbolUpper.substring(0, 2)
          foundMultiplier = futuresMultipliers[prefix2]
        }
        
        if (foundMultiplier) {
          multiplier = foundMultiplier
        } else if (positionSize && quantity && entryPrice && quantity > 0 && entryPrice > 0) {
          // Fallback: derive from position size if available
          const derivedMultiplier = positionSize / (quantity * entryPrice)
          // Only use if it's a reasonable value (between 0.1 and 1000000)
          if (derivedMultiplier >= 0.1 && derivedMultiplier <= 1000000) {
            multiplier = derivedMultiplier
          }
        }
      } else if (instrument === 'Forex' && quantity) {
        // Forex: 1 lot = 100,000 units
        multiplier = 100000
      }
      
      pnl = priceDiff * quantity * multiplier - (commission || 0) - (fees || 0)
      pnlPercent = (priceDiff / entryPrice) * 100
    }

    // Calculate risk/reward
    let riskReward = null
    let riskAmount = null
    if (stopLoss && takeProfit && entryPrice) {
      const risk = Math.abs(entryPrice - stopLoss)
      const reward = Math.abs(takeProfit - entryPrice)
      if (risk > 0) {
        riskReward = reward / risk
        riskAmount = risk * quantity
      }
    }

    // Delete existing tags
    await prisma.tradeTag.deleteMany({
      where: { tradeId: params.id },
    })

    // Get the old trade to check if brokerAccountId changed
    const oldTrade = await prisma.trade.findUnique({
      where: { id: params.id },
      select: { brokerAccountId: true },
    })

    // Build data object conditionally for brokerAccountId
    // If undefined, don't include it (Prisma will keep existing value)
    // If null, explicitly set to null (manual trade)
    // If a string, set to that account ID
    const updateData: any = {
      symbol,
      instrument,
      direction,
      entryDate: new Date(entryDate),
      exitDate: exitDate ? new Date(exitDate) : null,
      entryPrice,
      exitPrice: exitPrice || null,
      quantity,
      positionSize,
      stopLoss: stopLoss || null,
      takeProfit: takeProfit || null,
      commission: commission || 0,
      fees: fees || 0,
      pnl,
      pnlPercent,
      riskReward,
      riskAmount,
      strategy: strategy || null,
      setup: setup || null,
      timeframe: timeframe || null,
      notes: notes || '',
      screenshot: screenshot || null,
      tags: tagIds && tagIds.length > 0 ? {
        create: tagIds.map((tagId: string) => ({
          tagId,
        })),
      } : undefined,
    }

    // Only include brokerAccountId if it's explicitly set (not undefined)
    // undefined = "all" (don't assign to any account, but not manual)
    // null = manual trade
    // string = specific account ID
    if (brokerAccountId !== undefined) {
      updateData.brokerAccountId = brokerAccountId
    }

    const updatedTrade = await prisma.trade.update({
      where: { id: params.id },
      data: updateData,
      include: {
        tags: {
          include: {
            tag: true,
          },
        },
      },
    })

    // Update account balance if trade has P&L and is associated with an account
    // Skip balance update if skipBalanceUpdate flag is set (e.g., during CSV import)
    const skipBalanceUpdate = body.skipBalanceUpdate === true
    if (!skipBalanceUpdate) {
      // Update both old and new accounts if account changed
      const accountsToUpdate = new Set<string>()
      if (brokerAccountId && pnl !== null) {
        accountsToUpdate.add(brokerAccountId)
      }
      if (oldTrade?.brokerAccountId && oldTrade.brokerAccountId !== brokerAccountId) {
        accountsToUpdate.add(oldTrade.brokerAccountId)
      }

      for (const accountId of accountsToUpdate) {
        try {
          await updateAccountBalanceFromTrades(accountId)
        } catch (error) {
          console.error(`Error updating balance for account ${accountId}:`, error)
          // Don't fail the trade update if balance update fails
        }
      }
    }

    // Update profit goals if trade has P&L
    if (pnl !== null) {
      try {
        await updateProfitGoalsForUser(session.user.id)
      } catch (error) {
        console.error('Error updating profit goals:', error)
        // Don't fail the trade update if profit goal update fails
      }
    }

    return NextResponse.json(updatedTrade)
  } catch (error) {
    console.error('Error updating trade:', error)
    return NextResponse.json(
      { error: 'Failed to update trade' },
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
    const existing = await prisma.trade.findFirst({
      where: { 
        id: params.id,
        userId: session.user.id,
      },
    })

    if (!existing) {
      return NextResponse.json(
        { error: 'Trade not found' },
        { status: 404 }
      )
    }

    // Get the trade before deleting to update account balance and profit goals
    const tradeToDelete = await prisma.trade.findUnique({
      where: { id: params.id },
      select: {
        brokerAccountId: true,
        pnl: true,
      },
    })

    await prisma.trade.delete({
      where: { id: params.id },
    })

    // Update account balance if trade was associated with an account and had P&L
    if (tradeToDelete?.brokerAccountId && tradeToDelete.pnl !== null) {
      try {
        await updateAccountBalanceFromTrades(tradeToDelete.brokerAccountId)
      } catch (error) {
        console.error('Error updating account balance after trade deletion:', error)
        // Don't fail the deletion if balance update fails
      }
    }

    // Update profit goals if trade had P&L
    if (tradeToDelete?.pnl !== null) {
      try {
        await updateProfitGoalsForUser(session.user.id)
      } catch (error) {
        console.error('Error updating profit goals after trade deletion:', error)
        // Don't fail the deletion if profit goal update fails
      }
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting trade:', error)
    return NextResponse.json(
      { error: 'Failed to delete trade' },
      { status: 500 }
    )
  }
}

