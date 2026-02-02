import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/db'
import { calculateTradeDuration } from '@/lib/utils'
import { updateAccountBalanceFromTrades } from '@/lib/accountBalance'
import { updateProfitGoalsForUser } from '@/lib/profitGoal'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const searchParams = request.nextUrl.searchParams
    const symbol = searchParams.get('symbol')
    const strategy = searchParams.get('strategy')
    const direction = searchParams.get('direction')
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')
    const brokerTradeId = searchParams.get('brokerTradeId')
    const brokerAccountId = searchParams.get('brokerAccountId')

    const where: any = {
      userId: session.user.id,
    }
    if (symbol) where.symbol = { contains: symbol, mode: 'insensitive' }
    if (strategy) where.strategy = strategy
    if (direction) where.direction = direction
    if (startDate || endDate) {
      where.entryDate = {}
      if (startDate) where.entryDate.gte = new Date(startDate)
      if (endDate) where.entryDate.lte = new Date(endDate)
    }
    if (brokerTradeId) {
      // Use exact match for brokerTradeId - handle both string and number inputs
      const tradeIdStr = String(brokerTradeId).trim()
      where.brokerTradeId = tradeIdStr
      console.log(`[API] Querying trades with brokerTradeId: "${tradeIdStr}" (type: ${typeof tradeIdStr}), brokerAccountId: ${brokerAccountId || 'not provided'}`)
      console.log(`[API] Full where clause:`, JSON.stringify(where, null, 2))
    }
    // Only filter by brokerAccountId if it's explicitly provided
    // If not provided, don't filter by account (to find trades across all accounts)
    if (brokerAccountId !== undefined && brokerAccountId !== null) {
      // Handle 'null' string as actual null
      if (brokerAccountId === 'null') {
        where.brokerAccountId = null
      } else {
        where.brokerAccountId = brokerAccountId
      }
    }
    // If brokerAccountId is not in query params, don't add it to where clause (query all accounts)

    // Pagination - for duplicate checks, we need to get all matches, not just first page
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || (brokerTradeId ? '1000' : '100')) // Higher limit for duplicate checks
    const skip = (page - 1) * limit

    // Get total count for pagination
    const total = await prisma.trade.count({ where })

    const trades = await prisma.trade.findMany({
      where,
      include: {
        tags: {
          include: {
            tag: true,
          },
        },
        brokerAccount: {
          select: {
            id: true,
            name: true,
            broker: true,
            accountId: true,
          },
        },
      },
      orderBy: {
        entryDate: 'desc',
      },
      skip,
      take: limit,
    })

    // Add duration and trade type to each trade
    const tradesWithDuration = trades.map(trade => {
      const duration = calculateTradeDuration(trade.entryDate, trade.exitDate)
      return {
        ...trade,
        duration: duration ? {
          durationMs: duration.durationMs,
          durationHours: duration.durationHours,
          durationDays: duration.durationDays,
          tradeType: duration.tradeType,
          formatted: duration.formatted,
        } : null,
      }
    })

    // Debug logging for duplicate checks
    if (brokerTradeId) {
      console.log(`[API] Query where clause:`, JSON.stringify(where, null, 2))
      console.log(`[API] Found ${trades.length} trades (total count: ${total}) with brokerTradeId "${brokerTradeId}" and account "${brokerAccountId || 'not provided'}"`)
      if (trades.length > 0) {
        console.log(`[API] Sample trade IDs: ${trades.slice(0, 3).map(t => t.id).join(', ')}`)
        console.log(`[API] Sample brokerTradeIds: ${trades.slice(0, 3).map(t => t.brokerTradeId).join(', ')}`)
        console.log(`[API] Sample brokerAccountIds: ${trades.slice(0, 3).map(t => t.brokerAccountId).join(', ')}`)
      } else if (total === 0) {
        // If no trades found, check if there are ANY trades with this brokerTradeId (regardless of account)
        console.log(`[API] No trades found with brokerTradeId "${brokerTradeId}" and account filter. Checking without account filter...`)
        // If no trades found, check if there are any trades with this brokerTradeId at all (without account filter)
        const tradesWithoutAccount = await prisma.trade.findMany({
          where: {
            userId: session.user.id,
            brokerTradeId: String(brokerTradeId).trim(),
          },
          select: {
            id: true,
            brokerTradeId: true,
            brokerAccountId: true,
          },
          take: 5,
        })
        console.log(`[API] Found ${tradesWithoutAccount.length} trades with brokerTradeId "${brokerTradeId}" (without account filter)`)
        if (tradesWithoutAccount.length > 0) {
          console.log(`[API] These trades have brokerAccountIds: ${tradesWithoutAccount.map(t => t.brokerAccountId).join(', ')}`)
          console.log(`[API] Querying for account: ${brokerAccountId || 'null'}`)
        }
      }
    }
    
    // Return paginated response
    return NextResponse.json({
      trades: tradesWithDuration,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    })
  } catch (error) {
    console.error('Error fetching trades:', error)
    return NextResponse.json(
      { error: 'Failed to fetch trades' },
      { status: 500 }
    )
  }
}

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
      brokerAccountId,
      brokerTradeId, // Original trade ID from broker (for duplicate detection)
      allAccounts, // Flag to create trade for all accounts
      skipBalanceUpdate, // Flag to skip balance update (e.g., during CSV import)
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

    // Calculate risk/reward if stop loss and take profit are provided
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

    // Helper function to create trade data object
    const createTradeData = (accountId: string | null) => {
      const data: any = {
        userId: session.user.id,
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
        brokerTradeId: brokerTradeId ? String(brokerTradeId).trim() : null, // Save brokerTradeId for duplicate detection
        tags: tagIds && tagIds.length > 0 ? {
          create: tagIds.map((tagId: string) => ({
            tagId,
          })),
        } : undefined,
      }

      // Set brokerAccountId if provided
      if (accountId !== undefined) {
        data.brokerAccountId = accountId
      }

      return data
    }

    // If allAccounts is true, create a trade for each broker account
    if (allAccounts) {
      // Fetch all broker accounts for the user
      const brokerAccounts = await prisma.brokerAccount.findMany({
        where: {
          userId: session.user.id,
        },
        select: {
          id: true,
        },
      })

      if (brokerAccounts.length === 0) {
        return NextResponse.json(
          { error: 'No broker accounts found. Please create an account first.' },
          { status: 400 }
        )
      }

      // Create trades for all accounts
      const createdTrades = await Promise.all(
        brokerAccounts.map(account =>
          prisma.trade.create({
            data: createTradeData(account.id),
            include: {
              tags: {
                include: {
                  tag: true,
                },
              },
            },
          })
        )
      )

      // Update account balances for all accounts (skip if flag is set)
      const accountIds = brokerAccounts.map(acc => acc.id)
      if (pnl !== null && !skipBalanceUpdate) {
        await Promise.all(
          accountIds.map(accountId =>
            updateAccountBalanceFromTrades(accountId).catch(error => {
              console.error(`Error updating account balance for ${accountId}:`, error)
            })
          )
        )
      }

      // Update profit goals
      if (pnl !== null) {
        try {
          await updateProfitGoalsForUser(session.user.id)
        } catch (error) {
          console.error('Error updating profit goals:', error)
        }
      }

      return NextResponse.json({
        trades: createdTrades,
        count: createdTrades.length,
        message: `Trade created for ${createdTrades.length} account(s)`,
      })
    }

    // Single trade creation (existing logic)
    const tradeData = createTradeData(brokerAccountId)
    const trade = await prisma.trade.create({
      data: tradeData,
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
    if (brokerAccountId && pnl !== null && !skipBalanceUpdate) {
      try {
        await updateAccountBalanceFromTrades(brokerAccountId)
      } catch (error) {
        console.error('Error updating account balance:', error)
        // Don't fail the trade creation if balance update fails
      }
    }

    // Update profit goals if trade has P&L
    if (pnl !== null) {
      try {
        await updateProfitGoalsForUser(session.user.id)
      } catch (error) {
        console.error('Error updating profit goals:', error)
        // Don't fail the trade creation if profit goal update fails
      }
    }

    return NextResponse.json(trade)
  } catch (error) {
    console.error('Error creating trade:', error)
    return NextResponse.json(
      { error: 'Failed to create trade' },
      { status: 500 }
    )
  }
}

