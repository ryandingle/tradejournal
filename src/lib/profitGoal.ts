import { prisma } from './db'

/**
 * Updates profit goals based on trades for a specific user
 * Recalculates achievedAmount and isAchieved for all active and past profit goals
 * Returns array of goal IDs that were newly achieved
 */
export async function updateProfitGoalsForUser(userId: string): Promise<string[]> {
  const newlyAchievedGoalIds: string[] = []
  
  try {
    // Get all profit goals for the user
    const profitGoals = await prisma.profitGoal.findMany({
      where: {
        userId,
      },
    })

    // Update each profit goal
    for (const goal of profitGoals) {
      const wasAchieved = goal.isAchieved
      
      // Build trade filter based on account
      const tradeWhere: any = {
        userId,
        exitDate: {
          gte: goal.startDate,
          lte: goal.endDate,
        },
        pnl: { not: null },
      }

      // Filter by account if goal is for a specific account
      if (goal.brokerAccountId !== null && goal.brokerAccountId !== undefined) {
        tradeWhere.brokerAccountId = goal.brokerAccountId
      } else if (goal.brokerAccountId === null) {
        // Goal is for manual trades (null account)
        tradeWhere.brokerAccountId = null
      }
      // If brokerAccountId is undefined, include all trades (no filter)

      // Get all closed trades within the goal period
      const tradesInPeriod = await prisma.trade.findMany({
        where: tradeWhere,
        select: { pnl: true },
      })

      // Calculate achieved amount
      const achievedAmount = tradesInPeriod.reduce((sum, trade) => sum + (trade.pnl || 0), 0)
      const isAchieved = achievedAmount >= goal.targetAmount

      // Check if goal was newly achieved
      if (!wasAchieved && isAchieved) {
        newlyAchievedGoalIds.push(goal.id)
      }

      // Update the goal
      await prisma.profitGoal.update({
        where: { id: goal.id },
        data: {
          achievedAmount,
          isAchieved,
        },
      })
    }
  } catch (error) {
    console.error(`Error updating profit goals for user ${userId}:`, error)
    // Don't throw - this is a background update
  }
  
  return newlyAchievedGoalIds
}

