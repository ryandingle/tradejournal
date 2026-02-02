"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { useToast } from "@/hooks/use-toast"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { BrokerConnectionForm } from "@/components/brokers/BrokerConnectionForm"
import { Plus, RefreshCw, Trash2, TestTube, CheckCircle, XCircle } from "lucide-react"
import { formatDateTime } from "@/lib/utils"

interface BrokerAccount {
  id: string
  name: string
  broker: string
  accountId: string
  accountNumber?: string
  isActive: boolean
  syncEnabled: boolean
  lastSyncAt?: string
  _count: {
    trades: number
  }
}

export default function BrokersPage() {
  const [accounts, setAccounts] = useState<BrokerAccount[]>([])
  const [loading, setLoading] = useState(true)
  const [formOpen, setFormOpen] = useState(false)
  const [editingAccount, setEditingAccount] = useState<BrokerAccount | null>(null)
  const [syncing, setSyncing] = useState<string | null>(null)

  useEffect(() => {
    fetchAccounts()
  }, [])

  const fetchAccounts = async () => {
    try {
      const response = await fetch("/api/brokers")
      const data = await response.json()
      setAccounts(data)
    } catch (error) {
      console.error("Error fetching accounts:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleSync = async (accountId: string) => {
    setSyncing(accountId)
    try {
      const response = await fetch(`/api/brokers/${accountId}/sync`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({}),
      })

      const data = await response.json()

      if (data.success) {
        alert(
          `Sync completed!\nImported: ${data.tradesImported}\nUpdated: ${data.tradesUpdated}`
        )
        fetchAccounts()
      } else {
        alert(`Sync failed: ${data.error}`)
      }
    } catch (error: any) {
      alert(`Error syncing: ${error.message}`)
    } finally {
      setSyncing(null)
    }
  }

  const handleDelete = async (accountId: string) => {
    if (!confirm("Are you sure you want to delete this broker connection?")) {
      return
    }

    try {
      const response = await fetch(`/api/brokers/${accountId}`, {
        method: "DELETE",
      })

      if (response.ok) {
        toast({
          variant: "success",
          title: "Success!",
          description: "Broker account deleted successfully",
        })
        fetchAccounts()
      } else {
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to delete broker account. Please try again.",
        })
      }
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "An error occurred while deleting the broker account.",
      })
    }
  }

  const handleTest = async (accountId: string) => {
    try {
      const response = await fetch(`/api/brokers/${accountId}/test`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      })

      const data = await response.json()

      if (data.success) {
        alert("Connection test successful!")
      } else {
        alert(`Connection test failed: ${data.error}`)
      }
    } catch (error: any) {
      alert(`Error testing connection: ${error.message}`)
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
          <h1 className="text-3xl font-bold">Broker Connections</h1>
          <p className="text-muted-foreground">
            Connect your trading accounts to automatically sync trades
          </p>
        </div>
        <Button onClick={() => {
          setEditingAccount(null)
          setFormOpen(true)
        }}>
          <Plus className="h-4 w-4 mr-2" />
          Connect Broker
        </Button>
      </div>

      {accounts.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground mb-4">
              No broker connections yet. Connect your first broker to get started.
            </p>
            <Button onClick={() => setFormOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Connect Broker
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {accounts.map((account) => (
            <Card key={account.id}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle>{account.name}</CardTitle>
                    <CardDescription>
                      {getBrokerLabel(account.broker)}
                    </CardDescription>
                  </div>
                  <div className="flex items-center space-x-1">
                    {account.isActive ? (
                      <CheckCircle className="h-5 w-5 text-green-600" />
                    ) : (
                      <XCircle className="h-5 w-5 text-red-600" />
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-sm space-y-1">
                  <p>
                    <span className="text-muted-foreground">Account ID:</span>{" "}
                    {account.accountId}
                  </p>
                  {account.accountNumber && (
                    <p>
                      <span className="text-muted-foreground">Account #:</span>{" "}
                      {account.accountNumber}
                    </p>
                  )}
                  <p>
                    <span className="text-muted-foreground">Trades:</span>{" "}
                    {account._count.trades}
                  </p>
                  {account.lastSyncAt && (
                    <p>
                      <span className="text-muted-foreground">Last Sync:</span>{" "}
                      {formatDateTime(account.lastSyncAt)}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleSync(account.id)}
                    disabled={syncing === account.id}
                  >
                    <RefreshCw
                      className={`h-4 w-4 mr-2 ${syncing === account.id ? "animate-spin" : ""}`}
                    />
                    Sync
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleTest(account.id)}
                  >
                    <TestTube className="h-4 w-4 mr-2" />
                    Test
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setEditingAccount(account)
                      setFormOpen(true)
                    }}
                  >
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => handleDelete(account.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <BrokerConnectionForm
        open={formOpen}
        onOpenChange={setFormOpen}
        onSuccess={() => {
          fetchAccounts()
          setFormOpen(false)
        }}
        brokerAccount={editingAccount}
      />
    </div>
  )
}

