"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Wallet, ArrowRight } from "lucide-react"
import Link from "next/link"
import { formatCurrency } from "@/lib/utils"
import { useSession } from "next-auth/react"

interface BalanceCardProps {
  selectedAccount?: string | null
}

export function BalanceCard({ selectedAccount }: BalanceCardProps) {
  const { data: session } = useSession()
  const [balance, setBalance] = useState<number | null>(null)
  const [accountName, setAccountName] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (session) {
      fetchBalance()
    }
  }, [session, selectedAccount])

  const fetchBalance = async () => {
    try {
      setLoading(true)
      // If an account is selected, fetch that account's balance
      if (selectedAccount && selectedAccount !== "null") {
        const response = await fetch(`/api/brokers/${selectedAccount}/balance`)
        if (response.ok) {
          const data = await response.json()
          setBalance(data.balance)
          // Fetch account name
          const accountResponse = await fetch(`/api/brokers/${selectedAccount}`)
          if (accountResponse.ok) {
            const accountData = await accountResponse.json()
            setAccountName(accountData.name)
          }
        }
      } else if (selectedAccount === "null") {
        // Show 0 for manual trades (no account)
        setBalance(0)
        setAccountName("Manual Trades")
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
          setBalance(totalBalance)
          setAccountName("All Accounts")
        }
      }
    } catch (error) {
      console.error("Error fetching balance:", error)
    } finally {
      setLoading(false)
    }
  }


  if (!session) {
    return null
  }

  return (
    <Card className="group hover:shadow-xl transition-all duration-300 cursor-pointer">
      <Link href="/accounts">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center space-x-2">
                <Wallet className="h-5 w-5" />
                <span>Account Balance</span>
              </CardTitle>
              <CardDescription>
                {accountName ? `${accountName} balance` : "Your trading account balance"}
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
          {loading ? (
            <div className="text-2xl font-bold">Loading...</div>
          ) : (
            <div className="text-3xl font-bold">
              {formatCurrency(balance || 0)}
            </div>
          )}
        </CardContent>
      </Link>
    </Card>
  )
}

