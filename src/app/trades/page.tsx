"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { useToast } from "@/hooks/use-toast"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { TradeForm } from "@/components/trades/TradeForm"
import { AccountFilter } from "@/components/filters/AccountFilter"
import { DateRangeFilter } from "@/components/filters/DateRangeFilter"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Plus, Edit, Trash2, Eye, ChevronLeft, ChevronRight } from "lucide-react"
import { formatCurrency, formatPercent, formatDate, TradeDuration } from "@/lib/utils"
import { TradingViewChart } from "@/components/trades/TradingViewChart"
import { TradezellaReplay } from "@/components/trades/TradezellaReplay"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

interface Trade {
  id: string
  symbol: string
  instrument: string
  direction: string
  entryDate: string
  exitDate?: string
  entryPrice: number
  exitPrice?: number
  quantity: number
  positionSize: number
  pnl?: number
  pnlPercent?: number
  commission?: number
  fees?: number
  strategy?: string
  setup?: string
  timeframe?: string
  notes?: string
  tags: Array<{ tag: { name: string; color?: string } }>
  duration?: TradeDuration | null
  brokerAccount?: {
    id: string
    name: string
    broker: string
    accountId: string
  } | null
}

export default function TradesPage() {
  const { toast } = useToast()
  const [trades, setTrades] = useState<Trade[]>([])
  const [loading, setLoading] = useState(true)
  const [formOpen, setFormOpen] = useState(false)
  const [editingTrade, setEditingTrade] = useState<Trade | null>(null)
  const [viewingTrade, setViewingTrade] = useState<Trade | null>(null)
  const [deleteTrade, setDeleteTrade] = useState<Trade | null>(null)
  const [selectedAccount, setSelectedAccount] = useState<string | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalTrades, setTotalTrades] = useState(0)
  const [tradesPerPage, setTradesPerPage] = useState(20)
  const [filters, setFilters] = useState({
    symbol: "",
    strategy: "",
    direction: "",
  })
  const [startDate, setStartDate] = useState<Date | null>(null)
  const [endDate, setEndDate] = useState<Date | null>(null)

  useEffect(() => {
    // Reset to first page when filters, account, date range, or per-page changes
    setCurrentPage(1)
  }, [filters, selectedAccount, startDate, endDate, tradesPerPage])

  useEffect(() => {
    fetchTrades()
  }, [filters, selectedAccount, currentPage, tradesPerPage, startDate, endDate])

  // Listen for trade updates from CSV import or other sources
  useEffect(() => {
    const handleTradeUpdate = () => {
      // Reset to first page when refreshing from external updates
      setCurrentPage(1)
      fetchTrades()
    }

    // Listen for custom event
    window.addEventListener('trades-updated', handleTradeUpdate)

    return () => {
      window.removeEventListener('trades-updated', handleTradeUpdate)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []) // Empty deps - we want this to run once and fetchTrades is stable

  const fetchTrades = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      if (filters.symbol) params.append("symbol", filters.symbol)
      if (filters.strategy) params.append("strategy", filters.strategy)
      if (filters.direction) params.append("direction", filters.direction)
      if (selectedAccount && selectedAccount !== "all") {
        if (selectedAccount === "null") {
          params.append("brokerAccountId", "null")
        } else {
          params.append("brokerAccountId", selectedAccount)
        }
      }
      if (startDate) {
        params.append("startDate", startDate.toISOString().split("T")[0])
      }
      if (endDate) {
        params.append("endDate", endDate.toISOString().split("T")[0])
      }
      params.append("page", currentPage.toString())
      params.append("limit", tradesPerPage.toString())

      const response = await fetch(`/api/trades?${params}`)
      const data = await response.json()
      
      // Handle paginated response
      if (data.trades && Array.isArray(data.trades)) {
        setTrades(data.trades)
        setTotalTrades(data.total || data.trades.length)
      } else if (Array.isArray(data)) {
        // Fallback for non-paginated response
        setTrades(data)
        setTotalTrades(data.length)
      } else {
        setTrades([])
        setTotalTrades(0)
      }
    } catch (error) {
      console.error("Error fetching trades:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteConfirm = async () => {
    if (!deleteTrade) return

    try {
      const response = await fetch(`/api/trades/${deleteTrade.id}`, {
        method: "DELETE",
      })

      if (response.ok) {
        toast({
          variant: "success",
          title: "Success!",
          description: "Trade deleted successfully",
        })
        fetchTrades()
        setDeleteTrade(null)
      } else {
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to delete trade. Please try again.",
        })
      }
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "An error occurred while deleting the trade.",
      })
    }
  }

  const handleEdit = (trade: Trade) => {
    setEditingTrade(trade)
    setFormOpen(true)
  }

  const handleFormSuccess = () => {
    fetchTrades()
    setFormOpen(false)
    setEditingTrade(null)
  }

  if (loading) {
    return (
      <div className="text-center py-12 animate-fade-in">
        <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        <p className="mt-4 text-muted-foreground">Loading...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Trades</h1>
          <p className="text-muted-foreground">Manage and track your trading activity</p>
        </div>
        <Button onClick={() => {
          setEditingTrade(null)
          setFormOpen(true)
        }}>
          <Plus className="h-4 w-4 mr-2" />
          Add Trade
        </Button>
      </div>

      {/* Filters */}
      <Card className="animate-slide-up">
        <CardHeader>
          <CardTitle>Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
            <div className="space-y-2">
              <Label htmlFor="symbol">Symbol</Label>
              <Input
                id="symbol"
                placeholder="Search by symbol..."
                value={filters.symbol}
                onChange={(e) => setFilters({ ...filters, symbol: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="strategy">Strategy</Label>
              <Input
                id="strategy"
                placeholder="Filter by strategy..."
                value={filters.strategy}
                onChange={(e) => setFilters({ ...filters, strategy: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="direction">Direction</Label>
              <Select
                value={filters.direction || "all"}
                onValueChange={(value) => setFilters({ ...filters, direction: value === "all" ? "" : value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All directions" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="Long">Long</SelectItem>
                  <SelectItem value="Short">Short</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <AccountFilter 
                value={selectedAccount || "all"} 
                onChange={(accountId) => {
                  setSelectedAccount(accountId)
                  setCurrentPage(1) // Reset to first page when filter changes
                }} 
                label="Account"
              />
            </div>
            <DateRangeFilter
              startDate={startDate}
              endDate={endDate}
              onStartDateChange={(date) => {
                setStartDate(date)
                setCurrentPage(1)
              }}
              onEndDateChange={(date) => {
                setEndDate(date)
                setCurrentPage(1)
              }}
              onClear={() => {
                setStartDate(null)
                setEndDate(null)
                setCurrentPage(1)
              }}
            />
          </div>
        </CardContent>
      </Card>

      {/* Trades Table */}
      <Card>
        <CardContent className="p-0">
          {trades.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-muted-foreground mb-4">No trades found.</p>
              <Button onClick={() => setFormOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Your First Trade
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Symbol</TableHead>
                  <TableHead>Account</TableHead>
                  <TableHead>Instrument</TableHead>
                  <TableHead>Direction</TableHead>
                  <TableHead>Entry Date</TableHead>
                  <TableHead>Entry Price</TableHead>
                  <TableHead>Quantity</TableHead>
                  <TableHead>Exit Date</TableHead>
                  <TableHead>Exit Price</TableHead>
                  <TableHead>P&L</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {trades.map((trade) => (
                  <TableRow key={trade.id}>
                    <TableCell className="font-medium">{trade.symbol}</TableCell>
                    <TableCell>
                      {trade.brokerAccount ? (
                        <span className="text-xs px-2 py-1 bg-purple-500/20 text-purple-300 rounded-full border border-purple-500/30">
                          {trade.brokerAccount.name}
                        </span>
                      ) : (
                        <span className="text-xs px-2 py-1 bg-secondary text-muted-foreground rounded-full border border-border">
                          Manual
                        </span>
                      )}
                    </TableCell>
                    <TableCell>{trade.instrument}</TableCell>
                    <TableCell>{trade.direction}</TableCell>
                    <TableCell>{formatDate(trade.entryDate)}</TableCell>
                    <TableCell>{formatCurrency(trade.entryPrice)}</TableCell>
                    <TableCell>{trade.quantity}</TableCell>
                    <TableCell>{trade.exitDate ? formatDate(trade.exitDate) : "-"}</TableCell>
                    <TableCell>{trade.exitPrice ? formatCurrency(trade.exitPrice) : "-"}</TableCell>
                    <TableCell>
                      {trade.pnl !== null && trade.pnl !== undefined ? (
                        <span className={`transition-colors duration-300 ${trade.pnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                          {formatCurrency(trade.pnl)}
                        </span>
                      ) : (
                        "-"
                      )}
                    </TableCell>
                    <TableCell>
                      {trade.exitPrice ? (
                        <span className="text-xs px-2 py-1 bg-green-500/20 text-green-400 rounded-full border border-green-500/30">
                          Closed
                        </span>
                      ) : (
                        <span className="text-xs px-2 py-1 bg-blue-500/20 text-blue-400 rounded-full border border-blue-500/30">
                          Open
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setViewingTrade(trade)}
                          title="View"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleEdit(trade)}
                          title="Edit"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setDeleteTrade(trade)}
                          title="Delete"
                          className="text-red-400 hover:text-red-300 transition-colors duration-300"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Pagination */}
      {totalTrades > 0 && (
        <Card>
          <CardContent className="py-4">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="text-sm text-muted-foreground">
                  Showing {(currentPage - 1) * tradesPerPage + 1} to {Math.min(currentPage * tradesPerPage, totalTrades)} of {totalTrades} {totalTrades === 1 ? 'trade' : 'trades'}
                </div>
                <div className="flex items-center gap-2">
                  <Label htmlFor="perPage" className="text-sm text-muted-foreground whitespace-nowrap">
                    Per page:
                  </Label>
                  <Select
                    value={tradesPerPage.toString()}
                    onValueChange={(value) => setTradesPerPage(parseInt(value))}
                  >
                    <SelectTrigger className="w-20">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="10">10</SelectItem>
                      <SelectItem value="20">20</SelectItem>
                      <SelectItem value="50">50</SelectItem>
                      <SelectItem value="100">100</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              {totalTrades > tradesPerPage && (
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                    disabled={currentPage === 1}
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                  </Button>
                  <div className="text-sm font-medium">
                    Page {currentPage} of {Math.ceil(totalTrades / tradesPerPage)}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(prev => Math.min(Math.ceil(totalTrades / tradesPerPage), prev + 1))}
                    disabled={currentPage >= Math.ceil(totalTrades / tradesPerPage)}
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      <TradeForm
        trade={editingTrade}
        open={formOpen}
        onOpenChange={setFormOpen}
        onSuccess={handleFormSuccess}
      />

      {/* View Trade Modal */}
      <Dialog open={!!viewingTrade} onOpenChange={(open) => !open && setViewingTrade(null)}>
        <DialogContent className="max-w-[95vw] w-full max-h-[95vh] overflow-y-auto p-6">
          <DialogHeader>
            <DialogTitle>Trade Details - {viewingTrade?.symbol}</DialogTitle>
            <DialogDescription>
              View complete information, charts, and replay for this trade
            </DialogDescription>
          </DialogHeader>
          {viewingTrade && (
            <Tabs defaultValue="details" className="w-full h-full">
              <TabsList className="grid w-full grid-cols-3 mb-4">
                <TabsTrigger value="details">Details</TabsTrigger>
                <TabsTrigger value="chart">Chart</TabsTrigger>
                <TabsTrigger value="replay">Replay</TabsTrigger>
              </TabsList>
              
              <TabsContent value="details" className="space-y-4 mt-4 min-h-[400px]">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Symbol</p>
                  <p className="font-medium">{viewingTrade.symbol}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Account</p>
                  <p className="font-medium">
                    {viewingTrade.brokerAccount ? viewingTrade.brokerAccount.name : "Manual"}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Instrument</p>
                  <p className="font-medium">{viewingTrade.instrument}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Direction</p>
                  <p className="font-medium">{viewingTrade.direction}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Entry Date</p>
                  <p className="font-medium">{formatDate(viewingTrade.entryDate)}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Entry Price</p>
                  <p className="font-medium">{formatCurrency(viewingTrade.entryPrice)}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Quantity</p>
                  <p className="font-medium">{viewingTrade.quantity}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Position Size</p>
                  <p className="font-medium">{formatCurrency(viewingTrade.positionSize)}</p>
                </div>
                {viewingTrade.exitDate && (
                  <div>
                    <p className="text-sm text-muted-foreground">Exit Date</p>
                    <p className="font-medium">{formatDate(viewingTrade.exitDate)}</p>
                  </div>
                )}
                {viewingTrade.exitPrice && (
                  <div>
                    <p className="text-sm text-muted-foreground">Exit Price</p>
                    <p className="font-medium">{formatCurrency(viewingTrade.exitPrice)}</p>
                  </div>
                )}
                {viewingTrade.pnl !== null && viewingTrade.pnl !== undefined && (
                  <div>
                    <p className="text-sm text-muted-foreground">P&L</p>
                    <p className={`font-medium text-lg transition-colors duration-300 ${viewingTrade.pnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {formatCurrency(viewingTrade.pnl)} ({formatPercent(viewingTrade.pnlPercent || 0)})
                    </p>
                  </div>
                )}
                {viewingTrade.duration && (
                  <div>
                    <p className="text-sm text-muted-foreground">Duration</p>
                    <p className="font-medium">
                      <span className="px-2 py-1 rounded text-xs bg-purple-100 text-purple-700">
                        {viewingTrade.duration.tradeType}
                      </span>
                      <span className="ml-2">{viewingTrade.duration.formatted}</span>
                    </p>
                  </div>
                )}
                {viewingTrade.strategy && (
                  <div>
                    <p className="text-sm text-muted-foreground">Strategy</p>
                    <p className="font-medium">{viewingTrade.strategy}</p>
                  </div>
                )}
                {viewingTrade.setup && (
                  <div>
                    <p className="text-sm text-muted-foreground">Setup</p>
                    <p className="font-medium">{viewingTrade.setup}</p>
                  </div>
                )}
                {viewingTrade.timeframe && (
                  <div>
                    <p className="text-sm text-muted-foreground">Timeframe</p>
                    <p className="font-medium">{viewingTrade.timeframe}</p>
                  </div>
                )}
              </div>
              {viewingTrade.tags && viewingTrade.tags.length > 0 && (
                <div>
                  <p className="text-sm text-muted-foreground mb-2">Tags</p>
                  <div className="flex flex-wrap gap-2">
                    {viewingTrade.tags.map((tradeTag, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-1 text-xs rounded-full bg-secondary text-secondary-foreground"
                        style={tradeTag.tag.color ? { backgroundColor: tradeTag.tag.color + '20', color: tradeTag.tag.color } : {}}
                      >
                        {tradeTag.tag.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {viewingTrade.notes && (
                <div>
                  <p className="text-sm text-muted-foreground mb-2">Notes</p>
                  <p className="text-sm">{viewingTrade.notes}</p>
                </div>
              )}
              </TabsContent>

              <TabsContent value="chart" className="mt-4 min-h-[600px]">
                <TradingViewChart
                  symbol={viewingTrade.symbol}
                  entryDate={viewingTrade.entryDate}
                  exitDate={viewingTrade.exitDate || undefined}
                  entryPrice={viewingTrade.entryPrice}
                  exitPrice={viewingTrade.exitPrice || undefined}
                  direction={viewingTrade.direction as "Long" | "Short"}
                />
              </TabsContent>

              <TabsContent value="replay" className="mt-4 min-h-[700px]">
                <TradezellaReplay
                  symbol={viewingTrade.symbol}
                  entryDate={viewingTrade.entryDate}
                  exitDate={viewingTrade.exitDate || undefined}
                  entryPrice={viewingTrade.entryPrice}
                  exitPrice={viewingTrade.exitPrice || undefined}
                  direction={viewingTrade.direction as "Long" | "Short"}
                  quantity={viewingTrade.quantity}
                  instrument={viewingTrade.instrument}
                  commission={viewingTrade.commission || 0}
                  fees={viewingTrade.fees || 0}
                  stopLoss={viewingTrade.stopLoss || undefined}
                  takeProfit={viewingTrade.takeProfit || undefined}
                  pnl={viewingTrade.pnl || undefined}
                  grossPnL={(viewingTrade.pnl || 0) + (viewingTrade.commission || 0) + (viewingTrade.fees || 0)}
                />
              </TabsContent>
            </Tabs>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setViewingTrade(null)}>
              Close
            </Button>
            {viewingTrade && (
              <Button onClick={() => {
                setViewingTrade(null)
                handleEdit(viewingTrade)
              }}>
                <Edit className="h-4 w-4 mr-2" />
                Edit
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Modal */}
      <Dialog open={!!deleteTrade} onOpenChange={(open) => !open && setDeleteTrade(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Trade</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this trade? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          {deleteTrade && (
            <div className="py-4">
              <p className="text-sm">
                <span className="font-medium">{deleteTrade.symbol}</span> - {deleteTrade.direction} trade from {formatDate(deleteTrade.entryDate)}
              </p>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTrade(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteConfirm}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

