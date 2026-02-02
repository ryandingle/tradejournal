"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { useToast } from "@/hooks/use-toast"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { AccountFilter } from "@/components/filters/AccountFilter"
import { Trade } from "@prisma/client"

interface TradeFormProps {
  trade?: Trade | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export function TradeForm({ trade, open, onOpenChange, onSuccess }: TradeFormProps) {
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [selectedAccount, setSelectedAccount] = useState<string>("all")
  const [formData, setFormData] = useState({
    symbol: "",
    instrument: "Stock",
    direction: "Long",
    entryDate: new Date().toISOString().split("T")[0],
    exitDate: "",
    entryPrice: "",
    exitPrice: "",
    quantity: "",
    positionSize: "",
    stopLoss: "",
    takeProfit: "",
    commission: "0",
    fees: "0",
    strategy: "",
    setup: "",
    timeframe: "",
    notes: "",
    screenshot: "",
  })

  useEffect(() => {
    if (trade) {
      setFormData({
        symbol: trade.symbol,
        instrument: trade.instrument,
        direction: trade.direction,
        entryDate: new Date(trade.entryDate).toISOString().split("T")[0],
        exitDate: trade.exitDate ? new Date(trade.exitDate).toISOString().split("T")[0] : "",
        entryPrice: trade.entryPrice.toString(),
        exitPrice: trade.exitPrice?.toString() || "",
        quantity: trade.quantity.toString(),
        positionSize: trade.positionSize.toString(),
        stopLoss: trade.stopLoss?.toString() || "",
        takeProfit: trade.takeProfit?.toString() || "",
        commission: trade.commission.toString(),
        fees: trade.fees.toString(),
        strategy: trade.strategy || "",
        setup: trade.setup || "",
        timeframe: trade.timeframe || "",
        notes: trade.notes || "",
        screenshot: trade.screenshot || "",
      })
      // Set selected account from trade
      if ('brokerAccountId' in trade && trade.brokerAccountId) {
        setSelectedAccount(trade.brokerAccountId)
      } else {
        // If brokerAccountId is explicitly null, it's a manual trade
        // Otherwise, default to "all" (which means no specific account, but not manual)
        setSelectedAccount(trade.brokerAccountId === null ? "null" : "all")
      }
    } else {
      // Reset form
      setFormData({
        symbol: "",
        instrument: "Stock",
        direction: "Long",
        entryDate: new Date().toISOString().split("T")[0],
        exitDate: "",
        entryPrice: "",
        exitPrice: "",
        quantity: "",
        positionSize: "",
        stopLoss: "",
        takeProfit: "",
        commission: "0",
        fees: "0",
        strategy: "",
        setup: "",
        timeframe: "",
        notes: "",
        screenshot: "",
      })
      setSelectedAccount("all")
    }
  }, [trade, open])

  // Futures contract multipliers lookup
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

  // Auto-calculate position size
  useEffect(() => {
    const quantity = parseFloat(formData.quantity) || 0
    const entryPrice = parseFloat(formData.entryPrice) || 0

    if (quantity > 0 && entryPrice > 0) {
      let calculatedPositionSize = 0

      if (formData.instrument === "Futures") {
        // For futures, try to get multiplier from symbol
        // Handle symbols like "GCG6" or "MGCG6" by extracting prefix
        const symbolUpper = formData.symbol.toUpperCase()
        
        // Try full symbol first, then 3-letter prefix (for mini contracts like MGC), then 2-letter prefix
        let multiplier = futuresMultipliers[symbolUpper]
        if (!multiplier && symbolUpper.length >= 3) {
          multiplier = futuresMultipliers[symbolUpper.substring(0, 3)]
        }
        if (!multiplier && symbolUpper.length >= 2) {
          multiplier = futuresMultipliers[symbolUpper.substring(0, 2)]
        }
        multiplier = multiplier || 1
        
        // Position Size = Quantity × Contract Multiplier × Price
        calculatedPositionSize = quantity * multiplier * entryPrice
      } else if (formData.instrument === "Stock" || formData.instrument === "Crypto") {
        // For stocks and crypto: Position Size = Quantity × Price
        calculatedPositionSize = quantity * entryPrice
      } else if (formData.instrument === "Forex") {
        // For forex: Position Size = Quantity × Price (usually in lots)
        // 1 standard lot = 100,000 units
        calculatedPositionSize = quantity * entryPrice * 100000
      } else {
        // For options and others: Quantity × Price
        calculatedPositionSize = quantity * entryPrice
      }

      // Only auto-update if position size field is empty or user hasn't manually changed it
      // This allows manual override
      const currentPositionSize = parseFloat(formData.positionSize) || 0
      const shouldAutoUpdate = !formData.positionSize || 
        Math.abs(currentPositionSize - calculatedPositionSize) < 0.01 ||
        Math.abs(currentPositionSize - (quantity * entryPrice)) < 0.01 // Allow update if it's just quantity*price (non-futures)
      
      if (shouldAutoUpdate && calculatedPositionSize > 0) {
        setFormData(prev => ({
          ...prev,
          positionSize: calculatedPositionSize.toFixed(2),
        }))
      }
    } else if (!formData.quantity || !formData.entryPrice) {
      // Clear position size if quantity or price is cleared
      if (formData.positionSize) {
        setFormData(prev => ({ ...prev, positionSize: "" }))
      }
    }
  }, [formData.quantity, formData.entryPrice, formData.instrument, formData.symbol])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const url = trade ? `/api/trades/${trade.id}` : "/api/trades"
      const method = trade ? "PUT" : "POST"

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...formData,
          entryPrice: parseFloat(formData.entryPrice),
          exitPrice: formData.exitPrice ? parseFloat(formData.exitPrice) : null,
          quantity: parseFloat(formData.quantity),
          positionSize: parseFloat(formData.positionSize),
          stopLoss: formData.stopLoss ? parseFloat(formData.stopLoss) : null,
          takeProfit: formData.takeProfit ? parseFloat(formData.takeProfit) : null,
          commission: parseFloat(formData.commission),
          fees: parseFloat(formData.fees),
          // Include brokerAccountId or allAccounts flag
          // "all" means create trade for all accounts
          // "null" means explicitly manual trade
          // Otherwise, specific account ID
          ...(selectedAccount === "null" 
            ? { brokerAccountId: null } 
            : selectedAccount === "all"
            ? { allAccounts: true } // Flag to create trade for all accounts
            : { brokerAccountId: selectedAccount }
          ),
        }),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || "Failed to save trade")
      }

      const result = await response.json()
      
      // If multiple trades were created (allAccounts), show a message
      if (result.trades && result.count) {
        toast({
          variant: "success",
          title: "Success!",
          description: `Trade created successfully for ${result.count} account(s)!`,
        })
      } else {
        toast({
          variant: "success",
          title: "Success!",
          description: trade ? "Trade updated successfully" : "Trade created successfully",
        })
      }

      // Dispatch event to refresh trades table
      window.dispatchEvent(new Event('trades-updated'))
      onSuccess()
      onOpenChange(false)
    } catch (error) {
      console.error("Error saving trade:", error)
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to save trade. Please try again.",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{trade ? "Edit Trade" : "Add New Trade"}</DialogTitle>
          <DialogDescription>
            Enter the details of your trade
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="symbol">Symbol *</Label>
              <Input
                id="symbol"
                value={formData.symbol}
                onChange={(e) => setFormData({ ...formData, symbol: e.target.value })}
                required
              />
            </div>
            <div>
              <Label htmlFor="instrument">Instrument *</Label>
              <Select
                value={formData.instrument}
                onValueChange={(value) => setFormData({ ...formData, instrument: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Stock">Stock</SelectItem>
                  <SelectItem value="Forex">Forex</SelectItem>
                  <SelectItem value="Crypto">Crypto</SelectItem>
                  <SelectItem value="Options">Options</SelectItem>
                  <SelectItem value="Futures">Futures</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <AccountFilter 
              value={selectedAccount || "all"} 
              onChange={(value) => setSelectedAccount(value || "all")}
              label="Account"
              preserveAll={true}
            />
            <p className="text-xs text-muted-foreground mt-1">
              Select which account this trade belongs to. "All Accounts" will create this trade for all your broker accounts.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="direction">Direction *</Label>
              <Select
                value={formData.direction}
                onValueChange={(value) => setFormData({ ...formData, direction: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Long">Long</SelectItem>
                  <SelectItem value="Short">Short</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="entryDate">Entry Date *</Label>
              <Input
                id="entryDate"
                type="date"
                value={formData.entryDate}
                onChange={(e) => setFormData({ ...formData, entryDate: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="entryPrice">Entry Price *</Label>
              <Input
                id="entryPrice"
                type="number"
                step="0.01"
                value={formData.entryPrice}
                onChange={(e) => setFormData({ ...formData, entryPrice: e.target.value })}
                required
              />
            </div>
            <div>
              <Label htmlFor="quantity">
                Quantity * 
                <span className="text-xs text-muted-foreground ml-2 font-normal">
                  ({formData.instrument === "Futures" ? "# of contracts" : "Shares/Units"})
                </span>
              </Label>
              <Input
                id="quantity"
                type="number"
                step="0.01"
                value={formData.quantity}
                onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                placeholder={formData.instrument === "Futures" ? "e.g., 2 contracts" : "e.g., 100 shares"}
                required
              />
              {formData.instrument === "Futures" && (
                <p className="text-xs text-muted-foreground mt-1">
                  Number of futures contracts
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="positionSize">
                Position Size * 
                <span className="text-xs text-muted-foreground ml-2 font-normal">(USD)</span>
              </Label>
              <Input
                id="positionSize"
                type="number"
                step="0.01"
                value={formData.positionSize}
                onChange={(e) => setFormData({ ...formData, positionSize: e.target.value })}
                placeholder="Total dollar value"
                required
              />
              {formData.instrument === "Futures" && (
                <p className="text-xs text-muted-foreground mt-1">
                  Auto-calculated: Contracts × Multiplier × Price
                  {formData.symbol && futuresMultipliers[formData.symbol.toUpperCase()] && (
                    <span className="ml-2">
                      ({formData.symbol.toUpperCase()}: ${futuresMultipliers[formData.symbol.toUpperCase()]}/point)
                    </span>
                  )}
                </p>
              )}
              {formData.instrument !== "Futures" && (
                <p className="text-xs text-muted-foreground mt-1">
                  Auto-calculated from quantity × price
                </p>
              )}
            </div>
            <div>
              <Label htmlFor="exitDate">Exit Date</Label>
              <Input
                id="exitDate"
                type="date"
                value={formData.exitDate}
                onChange={(e) => setFormData({ ...formData, exitDate: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="exitPrice">Exit Price</Label>
              <Input
                id="exitPrice"
                type="number"
                step="0.01"
                value={formData.exitPrice}
                onChange={(e) => setFormData({ ...formData, exitPrice: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="timeframe">Timeframe</Label>
              <Select
                value={formData.timeframe}
                onValueChange={(value) => setFormData({ ...formData, timeframe: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select timeframe" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1m">1m</SelectItem>
                  <SelectItem value="5m">5m</SelectItem>
                  <SelectItem value="15m">15m</SelectItem>
                  <SelectItem value="30m">30m</SelectItem>
                  <SelectItem value="1h">1h</SelectItem>
                  <SelectItem value="4h">4h</SelectItem>
                  <SelectItem value="1d">1d</SelectItem>
                  <SelectItem value="1w">1w</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="stopLoss">Stop Loss</Label>
              <Input
                id="stopLoss"
                type="number"
                step="0.01"
                value={formData.stopLoss}
                onChange={(e) => setFormData({ ...formData, stopLoss: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="takeProfit">Take Profit</Label>
              <Input
                id="takeProfit"
                type="number"
                step="0.01"
                value={formData.takeProfit}
                onChange={(e) => setFormData({ ...formData, takeProfit: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="commission">Commission</Label>
              <Input
                id="commission"
                type="number"
                step="0.01"
                value={formData.commission}
                onChange={(e) => setFormData({ ...formData, commission: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="fees">Fees</Label>
              <Input
                id="fees"
                type="number"
                step="0.01"
                value={formData.fees}
                onChange={(e) => setFormData({ ...formData, fees: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="strategy">Strategy</Label>
              <Input
                id="strategy"
                value={formData.strategy}
                onChange={(e) => setFormData({ ...formData, strategy: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="setup">Setup</Label>
              <Input
                id="setup"
                value={formData.setup}
                onChange={(e) => setFormData({ ...formData, setup: e.target.value })}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="notes">Notes</Label>
            <textarea
              id="notes"
              className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Saving..." : trade ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

