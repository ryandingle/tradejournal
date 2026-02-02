"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { useToast } from "@/hooks/use-toast"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { AccountFilter } from "@/components/filters/AccountFilter"
import { ProfitGoalForm } from "@/components/profit-goals/ProfitGoalForm"
import { formatCurrency, formatDate } from "@/lib/utils"
import { Plus, Target, Edit, Trash2, TrendingUp, Calendar } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

interface ProfitGoal {
  id: string
  startDate: string
  endDate: string
  targetAmount: number
  achievedAmount: number
  isAchieved: boolean
  notes?: string
  brokerAccountId?: string | null
  brokerAccount?: {
    id: string
    name: string
    broker: string
    accountId: string
  } | null
}

interface BrokerAccount {
  id: string
  name: string
  broker: string
  accountId: string
  balance: number
}

export default function ProfitGoalsPage() {
  const { toast } = useToast()
  const [goals, setGoals] = useState<ProfitGoal[]>([])
  const [accounts, setAccounts] = useState<BrokerAccount[]>([])
  const [selectedAccount, setSelectedAccount] = useState<string | null>("all")
  const [loading, setLoading] = useState(true)
  const [formOpen, setFormOpen] = useState(false)
  const [editingGoal, setEditingGoal] = useState<ProfitGoal | null>(null)
  const [deleteGoal, setDeleteGoal] = useState<ProfitGoal | null>(null)
  const [accountBalances, setAccountBalances] = useState<Record<string, number>>({})

  useEffect(() => {
    fetchAccounts()
    fetchGoals()
  }, [])

  useEffect(() => {
    fetchGoals()
    fetchAccountBalances()
  }, [selectedAccount])

  const fetchAccounts = async () => {
    try {
      const response = await fetch("/api/brokers")
      if (response.ok) {
        const data = await response.json()
        setAccounts(data)
      }
    } catch (error) {
      console.error("Error fetching accounts:", error)
    }
  }

  const fetchAccountBalances = async () => {
    try {
      const balances: Record<string, number> = {}
      
      if (selectedAccount && selectedAccount !== "all" && selectedAccount !== "null") {
        const response = await fetch(`/api/brokers/${selectedAccount}/balance`)
        if (response.ok) {
          const data = await response.json()
          balances[selectedAccount] = data.balance
        }
      } else if (selectedAccount === "all") {
        const response = await fetch("/api/brokers")
        if (response.ok) {
          const accounts = await response.json()
          for (const account of accounts) {
            const balanceResponse = await fetch(`/api/brokers/${account.id}/balance`)
            if (balanceResponse.ok) {
              const balanceData = await balanceResponse.json()
              balances[account.id] = balanceData.balance || 0
            }
          }
        }
      }
      
      setAccountBalances(balances)
    } catch (error) {
      console.error("Error fetching account balances:", error)
    }
  }

  const fetchGoals = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      if (selectedAccount && selectedAccount !== "all") {
        if (selectedAccount === "null") {
          params.append("brokerAccountId", "null")
        } else {
          params.append("brokerAccountId", selectedAccount)
        }
      }
      
      const response = await fetch(`/api/profit-goals?${params.toString()}`)
      if (response.ok) {
        const data = await response.json()
        // Recalculate achieved amount based on selected account
        const goalsWithAccountFilter = await Promise.all(
          data.map(async (goal: ProfitGoal) => {
            // If an account is selected, recalculate achieved amount for that account
            if (selectedAccount && selectedAccount !== "all" && selectedAccount !== "null") {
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
        setGoals(goalsWithAccountFilter.sort((a, b) => 
          new Date(b.startDate).getTime() - new Date(a.startDate).getTime()
        ))
      }
    } catch (error) {
      console.error("Error fetching profit goals:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteGoal) return

    try {
      const response = await fetch(`/api/profit-goals/${deleteGoal.id}`, {
        method: "DELETE",
      })

      if (response.ok) {
        toast({
          variant: "success",
          title: "Success!",
          description: "Profit goal deleted successfully",
        })
        fetchGoals()
        setDeleteGoal(null)
      } else {
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to delete profit goal. Please try again.",
        })
      }
    } catch (error) {
      console.error("Error deleting profit goal:", error)
      toast({
        variant: "destructive",
        title: "Error",
        description: "An error occurred while deleting the profit goal.",
      })
    }
  }

  const handleFormSuccess = () => {
    fetchGoals()
    setFormOpen(false)
    setEditingGoal(null)
  }

  const getAccountBalance = () => {
    if (selectedAccount && selectedAccount !== "all" && selectedAccount !== "null") {
      return accountBalances[selectedAccount] || 0
    } else if (selectedAccount === "all") {
      return Object.values(accountBalances).reduce((sum, balance) => sum + balance, 0)
    }
    return 0
  }

  const getAccountName = () => {
    if (selectedAccount && selectedAccount !== "all" && selectedAccount !== "null") {
      const account = accounts.find(a => a.id === selectedAccount)
      return account?.name || "Account"
    } else if (selectedAccount === "null") {
      return "Manual Trades"
    }
    return "All Accounts"
  }

  if (loading) {
    return (
      <div className="text-center py-12 animate-fade-in">
        <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        <p className="mt-4 text-muted-foreground">Loading...</p>
      </div>
    )
  }

  const now = new Date()
  const currentGoals = goals.filter(
    (g) => new Date(g.startDate) <= now && new Date(g.endDate) >= now
  )
  const pastGoals = goals.filter((g) => new Date(g.endDate) < now)
  const upcomingGoals = goals.filter((g) => new Date(g.startDate) > now)

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Profit Goals</h1>
          <p className="text-muted-foreground">Set and track your profit goals per account</p>
        </div>
        <Button onClick={() => {
          setEditingGoal(null)
          setFormOpen(true)
        }}>
          <Plus className="h-4 w-4 mr-2" />
          Create Goal
        </Button>
      </div>

      {/* Account Filter */}
      <Card className="animate-slide-up">
        <CardHeader>
          <CardTitle>Filter by Account</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="w-64">
            <AccountFilter 
              value={selectedAccount || "all"} 
              onChange={(accountId) => {
                setSelectedAccount(accountId)
              }} 
            />
          </div>
          {accountBalances && (
            <div className="mt-4 p-4 bg-secondary/50 rounded-lg">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Account Balance</span>
                <span className="text-lg font-semibold">{formatCurrency(getAccountBalance())}</span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">{getAccountName()}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Current Goals */}
      {currentGoals.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-2xl font-semibold flex items-center gap-2">
            <Calendar className="h-6 w-6" />
            Current Goals
          </h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {currentGoals.map((goal) => {
              const progress = goal.targetAmount > 0 
                ? Math.min(100, (goal.achievedAmount / goal.targetAmount) * 100)
                : 0
              const remaining = Math.max(0, goal.targetAmount - goal.achievedAmount)
              
              return (
                <Card key={goal.id} className="animate-scale-in">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg flex items-center gap-2 flex-wrap">
                        <Target className="h-5 w-5" />
                        Goal
                        {goal.brokerAccount && (
                          <span className="text-xs bg-purple-500/20 text-purple-300 px-2 py-1 rounded border border-purple-500/30 ml-2">
                            {goal.brokerAccount.name}
                          </span>
                        )}
                        {goal.brokerAccountId === null && (
                          <span className="text-xs bg-secondary text-muted-foreground px-2 py-1 rounded border border-border ml-2">
                            Manual Trades
                          </span>
                        )}
                        {!goal.brokerAccount && goal.brokerAccountId === undefined && (
                          <span className="text-xs bg-blue-500/20 text-blue-300 px-2 py-1 rounded border border-blue-500/30 ml-2">
                            All Accounts
                          </span>
                        )}
                      </CardTitle>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setEditingGoal(goal)
                            setFormOpen(true)
                          }}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setDeleteGoal(goal)}
                          className="text-red-400 hover:text-red-300"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    <CardDescription>
                      {formatDate(goal.startDate)} - {formatDate(goal.endDate)}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div>
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-sm text-muted-foreground">Target</span>
                          <span className="text-sm font-semibold">{formatCurrency(goal.targetAmount)}</span>
                        </div>
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-sm text-muted-foreground">Achieved</span>
                          <span className={`text-sm font-semibold ${goal.achievedAmount >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                            {formatCurrency(goal.achievedAmount)}
                          </span>
                        </div>
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-sm text-muted-foreground">Remaining</span>
                          <span className={`text-sm font-semibold ${remaining > 0 ? 'text-orange-400' : 'text-green-400'}`}>
                            {formatCurrency(remaining)}
                          </span>
                        </div>
                      </div>
                      
                      <div className="space-y-2">
                        <div className="flex justify-between text-xs text-muted-foreground">
                          <span>Progress</span>
                          <span>{progress.toFixed(1)}%</span>
                        </div>
                        <div className="w-full bg-secondary rounded-full h-3">
                          <div
                            className={`h-3 rounded-full transition-all duration-300 ${
                              goal.isAchieved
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

                      {goal.notes && (
                        <div className="pt-2 border-t border-border">
                          <p className="text-xs text-muted-foreground">{goal.notes}</p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </div>
      )}

      {/* Upcoming Goals */}
      {upcomingGoals.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-2xl font-semibold flex items-center gap-2">
            <TrendingUp className="h-6 w-6" />
            Upcoming Goals
          </h2>
          <Card className="animate-slide-up">
            <Table>
              <TableHeader>
                  <TableRow>
                    <TableHead>Period</TableHead>
                    <TableHead>Account</TableHead>
                    <TableHead>Target</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Notes</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
              </TableHeader>
              <TableBody>
                {upcomingGoals.map((goal) => (
                  <TableRow key={goal.id}>
                    <TableCell>
                      {formatDate(goal.startDate)} - {formatDate(goal.endDate)}
                    </TableCell>
                    <TableCell>
                      {goal.brokerAccount ? (
                        <span className="text-xs px-2 py-1 bg-purple-500/20 text-purple-300 rounded-full border border-purple-500/30">
                          {goal.brokerAccount.name}
                        </span>
                      ) : goal.brokerAccountId === null ? (
                        <span className="text-xs px-2 py-1 bg-secondary text-muted-foreground rounded-full border border-border">
                          Manual Trades
                        </span>
                      ) : (
                        <span className="text-xs px-2 py-1 bg-blue-500/20 text-blue-300 rounded-full border border-blue-500/30">
                          All Accounts
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="font-semibold">
                      {formatCurrency(goal.targetAmount)}
                    </TableCell>
                    <TableCell>
                      <span className="text-xs px-2 py-1 bg-blue-500/20 text-blue-400 rounded-full border border-blue-500/30">
                        Upcoming
                      </span>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {goal.notes || "-"}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setEditingGoal(goal)
                            setFormOpen(true)
                          }}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setDeleteGoal(goal)}
                          className="text-red-400 hover:text-red-300"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </div>
      )}

      {/* Past Goals */}
      {pastGoals.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-2xl font-semibold">Past Goals</h2>
          <Card className="animate-slide-up">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Period</TableHead>
                  <TableHead>Account</TableHead>
                  <TableHead>Target</TableHead>
                  <TableHead>Achieved</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Notes</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pastGoals.map((goal) => (
                  <TableRow key={goal.id}>
                    <TableCell>
                      {formatDate(goal.startDate)} - {formatDate(goal.endDate)}
                    </TableCell>
                    <TableCell>
                      {goal.brokerAccount ? (
                        <span className="text-xs px-2 py-1 bg-purple-500/20 text-purple-300 rounded-full border border-purple-500/30">
                          {goal.brokerAccount.name}
                        </span>
                      ) : goal.brokerAccountId === null ? (
                        <span className="text-xs px-2 py-1 bg-secondary text-muted-foreground rounded-full border border-border">
                          Manual Trades
                        </span>
                      ) : (
                        <span className="text-xs px-2 py-1 bg-blue-500/20 text-blue-300 rounded-full border border-blue-500/30">
                          All Accounts
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="font-semibold">
                      {formatCurrency(goal.targetAmount)}
                    </TableCell>
                    <TableCell className={goal.achievedAmount >= 0 ? 'text-green-400' : 'text-red-400'}>
                      {formatCurrency(goal.achievedAmount)}
                    </TableCell>
                    <TableCell>
                      {goal.isAchieved ? (
                        <span className="text-xs px-2 py-1 bg-green-500/20 text-green-400 rounded-full border border-green-500/30">
                          Achieved
                        </span>
                      ) : (
                        <span className="text-xs px-2 py-1 bg-red-500/20 text-red-400 rounded-full border border-red-500/30">
                          Missed
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {goal.notes || "-"}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setEditingGoal(goal)
                            setFormOpen(true)
                          }}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setDeleteGoal(goal)}
                          className="text-red-400 hover:text-red-300"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </div>
      )}

      {/* No Goals */}
      {goals.length === 0 && (
        <Card className="animate-slide-up">
          <CardContent className="py-12 text-center">
            <Target className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-lg font-semibold mb-2">No Profit Goals</h3>
            <p className="text-muted-foreground mb-4">
              Create your first profit goal to start tracking your consistency!
            </p>
            <Button onClick={() => setFormOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Create Goal
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Forms and Dialogs */}
      <ProfitGoalForm
        goal={editingGoal}
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open)
          if (!open) setEditingGoal(null)
        }}
        onSuccess={handleFormSuccess}
      />

      <Dialog open={!!deleteGoal} onOpenChange={(open) => !open && setDeleteGoal(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Profit Goal</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this profit goal? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteGoal(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

