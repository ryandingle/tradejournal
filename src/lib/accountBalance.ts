import { prisma } from './db'

/**
 * Recalculates and updates the balance for a broker account based on all closed trades
 * Current Balance = Initial Balance + Sum of all P&L from closed trades
 */
export async function updateAccountBalanceFromTrades(brokerAccountId: string): Promise<void> {
  try {
    // Get the account with its initial balance
    const account = await prisma.brokerAccount.findUnique({
      where: { id: brokerAccountId },
      select: {
        id: true,
        initialBalance: true,
      },
    })

    if (!account) {
      console.error(`Account ${brokerAccountId} not found`)
      return
    }

    // Get all closed trades for this account
    const closedTrades = await prisma.trade.findMany({
      where: {
        brokerAccountId,
        exitDate: { not: null },
        pnl: { not: null },
      },
      select: {
        pnl: true,
      },
    })

    // Calculate total P&L from all closed trades
    const totalPnL = closedTrades.reduce((sum, trade) => sum + (trade.pnl || 0), 0)

    // Current balance = initial balance + total P&L
    const currentBalance = account.initialBalance + totalPnL

    // Update account balance
    await prisma.brokerAccount.update({
      where: { id: brokerAccountId },
      data: {
        balance: currentBalance,
      },
    })
  } catch (error) {
    console.error(`Error updating balance for account ${brokerAccountId}:`, error)
    throw error
  }
}

/**
 * Recalculates balance for all accounts of a user
 */
export async function updateAllAccountBalances(userId: string): Promise<void> {
  try {
    const accounts = await prisma.brokerAccount.findMany({
      where: { userId },
      select: { id: true },
    })

    for (const account of accounts) {
      await updateAccountBalanceFromTrades(account.id)
    }
  } catch (error) {
    console.error(`Error updating balances for user ${userId}:`, error)
    throw error
  }
}

