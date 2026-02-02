"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { formatCurrency, formatDate } from "@/lib/utils"
import { Plus, Target, TrendingUp, TrendingDown, ArrowRight } from "lucide-react"
import { ProfitGoalForm } from "./ProfitGoalForm"
import Link from "next/link"

interface ProfitGoal {
  id: string
  startDate: string
  endDate: string
  targetAmount: number
  achievedAmount: number
  isAchieved: boolean
  notes?: string
}

interface ProfitGoalCardProps {
  selectedAccount?: string | null
}

export function ProfitGoalCard({ selectedAccount }: ProfitGoalCardProps) {
  const [goals, setGoals] = useState<ProfitGoal[]>([])
  const [accountBalance, setAccountBalance] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchGoals()
    fetchAccountBalance()
  }, [selectedAccount])

  const fetchGoals = async () => {
    try {
      const response = await fetch("/api/profit-goals")
      if (response.ok) {
        const data = await response.json()
        // Recalculate achieved amount based on selected account
        const goalsWithAccountFilter = await Promise.all(
          data.map(async (goal: ProfitGoal) => {
            // If an account is selected, recalculate achieved amount for that account
            if (selectedAccount && selectedAccount !== "null") {
              const params = new URLSearchParams()
              params.append("brokerAccountId", selectedAccount)
              params.append("startDate", goal.startDate)
              params.append("endDate", goal.endDate)
              
              const tradesResponse = await fetch(`/api/trades?${params.toString()}`)
              if (tradesResponse.ok) {
                const tradesData = await tradesResponse.json()
                const trades = Array.isArray(tradesData) ? tradesData : (tradesData.trades || [])
                const closedTrades = trades.filter((t: any) => 
                  t.exitDate && 
                  t.pnl !== null && 
                  new Date(t.exitDate) >= new Date(goal.startDate) &&
                  new Date(t.exitDate) <= new Date(goal.endDate)
                )
                const achievedAmount = closedTrades.reduce((sum: number, t: any) => sum + (t.pnl || 0), 0)
                return {
                  ...goal,
                  achievedAmount,
                  isAchieved: achievedAmount >= goal.targetAmount,
                }
              }
            } else if (selectedAccount === "null") {
              // Filter for trades without account
              const params = new URLSearchParams()
              params.append("brokerAccountId", "null")
              params.append("startDate", goal.startDate)
              params.append("endDate", goal.endDate)
              
              const tradesResponse = await fetch(`/api/trades?${params.toString()}`)
              if (tradesResponse.ok) {
                const tradesData = await tradesResponse.json()
                const trades = Array.isArray(tradesData) ? tradesData : (tradesData.trades || [])
                const closedTrades = trades.filter((t: any) => 
                  t.exitDate && 
                  t.pnl !== null && 
                  new Date(t.exitDate) >= new Date(goal.startDate) &&
                  new Date(t.exitDate) <= new Date(goal.endDate)
                )
                const achievedAmount = closedTrades.reduce((sum: number, t: any) => sum + (t.pnl || 0), 0)
                return {
                  ...goal,
                  achievedAmount,
                  isAchieved: achievedAmount >= goal.targetAmount,
                }
              }
            }
            // For "all" accounts, use the original goal data
            return goal
          })
        )
        setGoals(goalsWithAccountFilter)
      }
    } catch (error) {
      console.error("Error fetching profit goals:", error)
    } finally {
      setLoading(false)
    }
  }

  const fetchAccountBalance = async () => {
    try {
      // If an account is selected, fetch that account's balance
      if (selectedAccount && selectedAccount !== "null") {
        const response = await fetch(`/api/brokers/${selectedAccount}/balance`)
        if (response.ok) {
          const data = await response.json()
          setAccountBalance(data.balance)
        }
      } else if (selectedAccount === "null") {
        // Show 0 for manual trades (no account)
        setAccountBalance(0)
      } else {
        // null means "All Accounts" - sum all account balances
        const response = await fetch("/api/brokers")
        if (response.ok) {
          const accounts = await response.json()
          let totalBalance = 0
          for (const account of accounts) {
            const balanceResponse = await fetch(`/api/brokers/${account.id}/balance`)
            if (balanceResponse.ok) {
              const balanceData = await balanceResponse.json()
              totalBalance += balanceData.balance || 0
            }
          }
          setAccountBalance(totalBalance)
        } else {
          // If no accounts exist, show 0
          setAccountBalance(0)
        }
      }
    } catch (error) {
      console.error("Error fetching account balance:", error)
      // On error, set to 0
      setAccountBalance(0)
    }
  }


  // Get current/upcoming goal
  const now = new Date()
  const currentGoal = goals.find(
    (g) => new Date(g.startDate) <= now && new Date(g.endDate) >= now
  )
  const upcomingGoal = goals.find((g) => new Date(g.startDate) > now)
  const latestGoal = goals[0] // Most recent

  const displayGoal = currentGoal || upcomingGoal || latestGoal

  if (loading) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <p className="text-muted-foreground">Loading profit goals...</p>
        </CardContent>
      </Card>
    )
  }

  if (!displayGoal) {
    return (
      <Card className="group hover:shadow-xl transition-all duration-300 cursor-pointer">
        <Link href="/profit-goals">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Profit Goal</CardTitle>
                <CardDescription>Set a 2-week profit goal</CardDescription>
              </div>
              <Button size="sm" variant="ghost" className="opacity-0 group-hover:opacity-100 transition-opacity">
                <ArrowRight className="h-4 w-4 mr-2" />
                Setup
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground text-center py-8">
              No profit goals set. Create one to track your consistency!
            </p>
          </CardContent>
        </Link>
      </Card>
    )
  }

  const progress = displayGoal.targetAmount > 0 
    ? Math.min(100, (displayGoal.achievedAmount / displayGoal.targetAmount) * 100)
    : 0
  const remaining = Math.max(0, displayGoal.targetAmount - displayGoal.achievedAmount)
  const isCurrent = currentGoal?.id === displayGoal.id
  const isPast = new Date(displayGoal.endDate) < now

  return (
    <Card className="group hover:shadow-xl transition-all duration-300 cursor-pointer">
      <Link href="/profit-goals">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5" />
                Profit Goal
                {isCurrent && (
                  <span className="text-xs bg-blue-500/20 text-blue-400 px-2 py-1 rounded border border-blue-500/30">
                    Current
                  </span>
                )}
                {isPast && displayGoal.isAchieved && (
                  <span className="text-xs bg-green-500/20 text-green-400 px-2 py-1 rounded border border-green-500/30">
                    Achieved
                  </span>
                )}
                {isPast && !displayGoal.isAchieved && (
                  <span className="text-xs bg-red-500/20 text-red-400 px-2 py-1 rounded border border-red-500/30">
                    Missed
                  </span>
                )}
              </CardTitle>
              <CardDescription>
                {formatDate(displayGoal.startDate)} - {formatDate(displayGoal.endDate)}
              </CardDescription>
            </div>
            <Button
              size="sm"
              variant="ghost"
              className="opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <ArrowRight className="h-4 w-4 mr-2" />
              Manage
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {accountBalance !== null && (
              <div className="pb-2 border-b">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Account Balance</span>
                  <span className="text-sm font-semibold">{formatCurrency(accountBalance)}</span>
                </div>
              </div>
            )}
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm text-muted-foreground">Target</span>
                <span className="text-sm font-semibold">{formatCurrency(displayGoal.targetAmount)}</span>
              </div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm text-muted-foreground">Achieved</span>
                <span className={`text-sm font-semibold transition-colors duration-300 ${displayGoal.achievedAmount >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                  {formatCurrency(displayGoal.achievedAmount)}
                </span>
              </div>
              {!isPast && (
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm text-muted-foreground">Remaining</span>
                  <span className={`text-sm font-semibold transition-colors duration-300 ${remaining > 0 ? 'text-orange-400' : 'text-green-400'}`}>
                    {formatCurrency(remaining)}
                  </span>
                </div>
              )}
            </div>
            
            <div className="space-y-2">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Progress</span>
                <span>{progress.toFixed(1)}%</span>
              </div>
              <div className="w-full bg-secondary rounded-full h-3">
                <div
                  className={`h-3 rounded-full transition-all duration-300 ${
                    displayGoal.isAchieved
                      ? "bg-green-400"
                      : progress >= 75
                      ? "bg-yellow-400"
                      : progress >= 50
                      ? "bg-orange-400"
                      : "bg-red-400"
                  }`}
                  style={{ width: `${Math.min(100, progress)}%` }}
                />
              </div>
            </div>

            {displayGoal.notes && (
              <div className="pt-2 border-t">
                <p className="text-xs text-muted-foreground">{displayGoal.notes}</p>
              </div>
            )}
          </div>
        </CardContent>
      </Link>
    </Card>
  )
}

