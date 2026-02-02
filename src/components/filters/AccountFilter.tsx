"use client"

import { useEffect, useState } from "react"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Label } from "@/components/ui/label"

interface BrokerAccount {
  id: string
  name: string
  broker: string
  accountId: string
  createdAt: string
}

interface AccountFilterProps {
  value: string | null
  onChange: (value: string | null) => void
  label?: string
  preserveAll?: boolean // If true, pass "all" as string instead of null
}

export function AccountFilter({ value, onChange, label = "Account", preserveAll = false }: AccountFilterProps) {
  const [accounts, setAccounts] = useState<BrokerAccount[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchAccounts()
  }, [])

  const fetchAccounts = async () => {
    try {
      const response = await fetch("/api/brokers")
      if (response.ok) {
        const data = await response.json()
        // Sort by createdAt to maintain import order (oldest first = first imported)
        const sorted = data.sort((a: BrokerAccount, b: BrokerAccount) => 
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        )
        setAccounts(sorted)
      }
    } catch (error) {
      console.error("Error fetching broker accounts:", error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="space-y-2">
        <Label>{label}</Label>
        <Select disabled>
          <SelectTrigger>
            <SelectValue placeholder="Loading..." />
          </SelectTrigger>
        </Select>
      </div>
    )
  }

  // Ensure value is always a string (default to "all" if null/undefined)
  const selectValue = value || "all"

  const handleValueChange = (newValue: string) => {
    // If preserveAll is true, pass "all" as string; otherwise convert to null
    if (preserveAll) {
      // When preserveAll is true, pass the string value directly (including "all")
      onChange(newValue)
    } else {
      // When preserveAll is false, convert "all" to null
      const value: string | null = newValue === "all" ? null : newValue
      onChange(value)
    }
  }

  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <Select value={selectValue} onValueChange={handleValueChange}>
        <SelectTrigger>
          <SelectValue placeholder="All Accounts" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Accounts</SelectItem>
          {accounts.map((account) => (
            <SelectItem key={account.id} value={account.id}>
              {account.name} ({account.broker} - {account.accountId})
            </SelectItem>
          ))}
          <SelectItem value="null">No Account (Manual Trades)</SelectItem>
        </SelectContent>
      </Select>
    </div>
  )
}

