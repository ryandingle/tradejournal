"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { useToast } from "@/hooks/use-toast"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { formatDate } from "@/lib/utils"
import { AccountFilter } from "@/components/filters/AccountFilter"

interface ProfitGoal {
  id: string
  startDate: string
  endDate: string
  targetAmount: number
  achievedAmount: number
  isAchieved: boolean
  notes?: string
  brokerAccountId?: string | null
}

interface ProfitGoalFormProps {
  goal?: ProfitGoal | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export function ProfitGoalForm({ goal, open, onOpenChange, onSuccess }: ProfitGoalFormProps) {
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [selectedAccount, setSelectedAccount] = useState<string>("all")
  const [formData, setFormData] = useState({
    startDate: "",
    endDate: "",
    targetAmount: "",
    notes: "",
  })

  useEffect(() => {
    if (goal) {
      setFormData({
        startDate: new Date(goal.startDate).toISOString().split("T")[0],
        endDate: new Date(goal.endDate).toISOString().split("T")[0],
        targetAmount: goal.targetAmount.toString(),
        notes: goal.notes || "",
      })
      // Set selected account from goal
      if (goal.brokerAccountId) {
        setSelectedAccount(goal.brokerAccountId)
      } else {
        setSelectedAccount("all")
      }
    } else {
      // Set default 2-week period starting today
      const today = new Date()
      const twoWeeksLater = new Date(today)
      twoWeeksLater.setDate(twoWeeksLater.getDate() + 14)
      
      setFormData({
        startDate: today.toISOString().split("T")[0],
        endDate: twoWeeksLater.toISOString().split("T")[0],
        targetAmount: "",
        notes: "",
      })
    }
  }, [goal, open])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    const url = goal ? `/api/profit-goals/${goal.id}` : "/api/profit-goals"
    const method = goal ? "PUT" : "POST"

    try {
      // If "all" is selected, we'll handle it in the API to create goals for all accounts
      const bodyData: any = {
        startDate: formData.startDate,
        endDate: formData.endDate,
        targetAmount: parseFloat(formData.targetAmount),
        notes: formData.notes || null,
      }

      // Add allAccounts flag if "all" is selected, otherwise set brokerAccountId
      if (selectedAccount === "all") {
        bodyData.allAccounts = true
      } else if (selectedAccount === "null") {
        bodyData.brokerAccountId = null
      } else if (selectedAccount && selectedAccount !== "all") {
        bodyData.brokerAccountId = selectedAccount
      }

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(bodyData),
      })

      if (response.ok) {
        const result = await response.json()
        
        // If multiple goals were created (allAccounts), show a message
        if (result.goals && result.count) {
          toast({
            variant: "success",
            title: "Success!",
            description: `Profit goal created successfully for ${result.count} account(s)!`,
          })
        } else {
          toast({
            variant: "success",
            title: "Success!",
            description: goal ? "Profit goal updated successfully" : "Profit goal created successfully",
          })
        }
        onSuccess()
        onOpenChange(false)
      } else {
        const errorData = await response.json()
        toast({
          variant: "destructive",
          title: "Error",
          description: errorData.error || "Failed to save profit goal. Please try again.",
        })
      }
    } catch (error) {
      console.error("Error saving profit goal:", error)
      toast({
        variant: "destructive",
        title: "Error",
        description: "An unexpected error occurred while saving the profit goal.",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{goal ? "Edit Profit Goal" : "Create Profit Goal"}</DialogTitle>
          <DialogDescription>
            {goal
              ? "Edit your 2-week profit goal."
              : "Set a profit goal for the next 2 weeks. Consistency score will be based on achieving these goals."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="account" className="text-right">
              Account *
            </Label>
            <div className="col-span-3">
              <AccountFilter
                value={selectedAccount}
                onChange={(accountId) => setSelectedAccount(accountId || "all")}
                preserveAll={true}
              />
              <p className="text-xs text-muted-foreground mt-1">
                Select which account this profit goal applies to
              </p>
            </div>
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="startDate" className="text-right">
              Start Date *
            </Label>
            <Input
              id="startDate"
              type="date"
              value={formData.startDate}
              onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
              className="col-span-3"
              required
            />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="endDate" className="text-right">
              End Date *
            </Label>
            <Input
              id="endDate"
              type="date"
              value={formData.endDate}
              onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
              className="col-span-3"
              required
            />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="targetAmount" className="text-right">
              Target ($) *
            </Label>
            <Input
              id="targetAmount"
              type="number"
              step="0.01"
              value={formData.targetAmount}
              onChange={(e) => setFormData({ ...formData, targetAmount: e.target.value })}
              placeholder="e.g., 1000.00"
              className="col-span-3"
              required
            />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="notes" className="text-right">
              Notes
            </Label>
            <Input
              id="notes"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Optional notes..."
              className="col-span-3"
            />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={loading}>
              {loading ? "Saving..." : goal ? "Update Goal" : "Create Goal"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

