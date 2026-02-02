"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { useToast } from "@/hooks/use-toast"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Plus, Edit, DollarSign, TrendingUp, TrendingDown, BarChart3 } from "lucide-react"
import { formatCurrency, formatPercent } from "@/lib/utils"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

interface BrokerAccount {
  id: string
  name: string
  broker: string
  accountId: string
  accountNumber?: string
  initialBalance: number
  balance: number
  isActive: boolean
  createdAt: string
  _count: {
    trades: number
  }
}

interface AccountAnalytics {
  account: {
    id: string
    name: string
    balance: number
  }
  overview: {
    totalTrades: number
    openTrades: number
    winningTrades: number
    losingTrades: number
    winRate: number
    totalPnL: number
    avgWin: number
    avgLoss: number
    profitFactor: number
    largestWin: number
    largestLoss: number
    currentEquity: number
  }
}

export default function AccountsPage() {
  const [accounts, setAccounts] = useState<BrokerAccount[]>([])
  const [loading, setLoading] = useState(true)
  const [accountAnalytics, setAccountAnalytics] = useState<Record<string, AccountAnalytics>>({})
  const [balanceDialogOpen, setBalanceDialogOpen] = useState(false)
  const [editingAccount, setEditingAccount] = useState<BrokerAccount | null>(null)
  const [balanceValue, setBalanceValue] = useState("")
  const [createAccountOpen, setCreateAccountOpen] = useState(false)
  const [newAccount, setNewAccount] = useState({
    name: "",
    broker: "tradovate",
    accountId: "",
    accountNumber: "",
    balance: "0",
  })

  useEffect(() => {
    fetchAccounts()
  }, [])

  useEffect(() => {
    // Fetch analytics for each account
    accounts.forEach((account) => {
      fetchAccountAnalytics(account.id)
    })
  }, [accounts])

  const fetchAccounts = async () => {
    try {
      const response = await fetch("/api/brokers")
      if (response.ok) {
        const data = await response.json()
        // Sort by createdAt to maintain import order (oldest first)
        const sorted = data.sort((a: BrokerAccount, b: BrokerAccount) =>
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        )
        setAccounts(sorted)
      }
    } catch (error) {
      console.error("Error fetching accounts:", error)
    } finally {
      setLoading(false)
    }
  }

  const fetchAccountAnalytics = async (accountId: string) => {
    try {
      const response = await fetch(`/api/brokers/${accountId}/analytics`)
      if (response.ok) {
        const data = await response.json()
        setAccountAnalytics((prev) => ({
          ...prev,
          [accountId]: data,
        }))
      }
    } catch (error) {
      console.error(`Error fetching analytics for account ${accountId}:`, error)
    }
  }

  const handleUpdateBalance = async () => {
    if (!editingAccount) return

    try {
      const response = await fetch(`/api/brokers/${editingAccount.id}/balance`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          balance: parseFloat(balanceValue),
        }),
      })

      if (response.ok) {
        await fetchAccounts()
        await fetchAccountAnalytics(editingAccount.id)
        setBalanceDialogOpen(false)
        setEditingAccount(null)
        setBalanceValue("")
      } else {
        const errorData = await response.json()
        alert(`Failed to update balance: ${errorData.error}`)
      }
    } catch (error) {
      console.error("Error updating balance:", error)
      alert("An error occurred while updating balance")
    }
  }

  const handleCreateAccount = async () => {
    try {
      // First create the broker account (without credentials for manual accounts)
      const response = await fetch("/api/brokers", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: newAccount.name,
          broker: newAccount.broker,
          accountId: newAccount.accountId,
          accountNumber: newAccount.accountNumber || null,
          credentials: JSON.stringify({}), // Empty credentials for manual accounts
          syncEnabled: false, // Manual accounts don't sync
        }),
      })

      if (response.ok) {
        const account = await response.json()
        
        // Then update the balance
        if (parseFloat(newAccount.balance) > 0) {
          await fetch(`/api/brokers/${account.id}/balance`, {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
            initialBalance: parseFloat(newAccount.balance),
          }),
        })
        }

        await fetchAccounts()
        setCreateAccountOpen(false)
        setNewAccount({
          name: "",
          broker: "tradovate",
          accountId: "",
          accountNumber: "",
          balance: "0",
        })
      } else {
        const errorData = await response.json()
        alert(`Failed to create account: ${errorData.error}`)
      }
    } catch (error) {
      console.error("Error creating account:", error)
      alert("An error occurred while creating account")
    }
  }

  const getBrokerLabel = (broker: string) => {
    const labels: Record<string, string> = {
      tradovate: "Tradovate",
      dxtrade: "DXTrade",
      metatrader5: "MetaTrader 5",
      ninjatrader: "NinjaTrader",
      ctrader: "cTrader",
    }
    return labels[broker] || broker
  }

  if (loading) {
    return <div className="text-center py-12">Loading...</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Accounts</h1>
          <p className="text-muted-foreground">
            Manage your trading accounts and view performance metrics
          </p>
        </div>
        <Button onClick={() => setCreateAccountOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Account
        </Button>
      </div>

      {accounts.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground mb-4">
              No accounts yet. Add your first account to get started.
            </p>
            <Button onClick={() => setCreateAccountOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add Account
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {accounts.map((account) => {
            const analytics = accountAnalytics[account.id]
            return (
              <Card key={account.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle>{account.name}</CardTitle>
                      <CardDescription>
                        {getBrokerLabel(account.broker)} • {account.accountId}
                      </CardDescription>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setEditingAccount(account)
                        setBalanceValue(account.balance.toString())
                        setBalanceDialogOpen(true)
                      }}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Balance */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <Label className="text-sm text-muted-foreground">Balance</Label>
                      <DollarSign className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div className="text-2xl font-bold">{formatCurrency(account.balance)}</div>
                  </div>

                  {/* Analytics */}
                  {analytics ? (
                    <div className="space-y-3 pt-4 border-t">
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <p className="text-muted-foreground">Total P&L</p>
                          <p className={`font-semibold ${analytics.overview.totalPnL >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                            {formatCurrency(analytics.overview.totalPnL)}
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Win Rate</p>
                          <p className="font-semibold">{analytics.overview.winRate.toFixed(1)}%</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Total Trades</p>
                          <p className="font-semibold">{analytics.overview.totalTrades}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Open Positions</p>
                          <p className="font-semibold">{analytics.overview.openTrades}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Profit Factor</p>
                          <p className="font-semibold">{analytics.overview.profitFactor.toFixed(2)}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Current Equity</p>
                          <p className="font-semibold">{formatCurrency(analytics.overview.currentEquity)}</p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="pt-4 border-t">
                      <p className="text-sm text-muted-foreground text-center">Loading metrics...</p>
                    </div>
                  )}

                  {/* Trade Count */}
                  <div className="pt-2 border-t">
                    <p className="text-sm text-muted-foreground">
                      Total Trades: <span className="font-semibold">{account._count.trades}</span>
                    </p>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Balance Update Dialog */}
      <Dialog open={balanceDialogOpen} onOpenChange={setBalanceDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update Account Balance</DialogTitle>
            <DialogDescription>
              Update the initial balance for {editingAccount?.name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="balance">Initial Balance (USD)</Label>
              <div className="grid grid-cols-4 gap-2 mb-3">
                {[2000, 5000, 25000, 50000, 100000, 200000, 300000].map((amount) => (
                  <Button
                    key={amount}
                    variant="outline"
                    size="sm"
                    onClick={() => setBalanceValue(amount.toString())}
                    className={balanceValue === amount.toString() ? "bg-purple-100 border-purple-500" : ""}
                  >
                    ${(amount / 1000).toFixed(0)}k
                  </Button>
                ))}
              </div>
              <Input
                id="balance"
                type="number"
                step="0.01"
                value={balanceValue}
                onChange={(e) => setBalanceValue(e.target.value)}
                placeholder="Enter custom amount"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBalanceDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpdateBalance}>Update Balance</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create Account Dialog */}
      <Dialog open={createAccountOpen} onOpenChange={setCreateAccountOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New Account</DialogTitle>
            <DialogDescription>
              Create a new trading account. This account can be used for CSV imports.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name">Account Name *</Label>
              <Input
                id="name"
                value={newAccount.name}
                onChange={(e) => setNewAccount({ ...newAccount, name: e.target.value })}
                placeholder="e.g., Main Account, Copy Account"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="broker">Broker</Label>
              <Select
                value={newAccount.broker}
                onValueChange={(value) => setNewAccount({ ...newAccount, broker: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="tradovate">Tradovate</SelectItem>
                  <SelectItem value="dxtrade">DXTrade</SelectItem>
                  <SelectItem value="metatrader5">MetaTrader 5</SelectItem>
                  <SelectItem value="ninjatrader">NinjaTrader</SelectItem>
                  <SelectItem value="ctrader">cTrader</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="accountId">Account ID *</Label>
              <Input
                id="accountId"
                value={newAccount.accountId}
                onChange={(e) => setNewAccount({ ...newAccount, accountId: e.target.value })}
                placeholder="e.g., 12345"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="accountNumber">Account Number (Optional)</Label>
              <Input
                id="accountNumber"
                value={newAccount.accountNumber}
                onChange={(e) => setNewAccount({ ...newAccount, accountNumber: e.target.value })}
                placeholder="e.g., ACC-12345"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="balance">Initial Balance (USD)</Label>
              <div className="grid grid-cols-4 gap-2 mb-3">
                {[2000, 5000, 25000, 50000, 100000, 200000, 300000].map((amount) => (
                  <Button
                    key={amount}
                    variant="outline"
                    size="sm"
                    type="button"
                    onClick={() => setNewAccount({ ...newAccount, balance: amount.toString() })}
                    className={newAccount.balance === amount.toString() ? "bg-purple-100 border-purple-500" : ""}
                  >
                    ${(amount / 1000).toFixed(0)}k
                  </Button>
                ))}
              </div>
              <Input
                id="balance"
                type="number"
                step="0.01"
                value={newAccount.balance}
                onChange={(e) => setNewAccount({ ...newAccount, balance: e.target.value })}
                placeholder="Enter custom amount"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateAccountOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateAccount} disabled={!newAccount.name || !newAccount.accountId}>
              Create Account
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

