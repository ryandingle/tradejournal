"use client"

import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"
import { usePathname, useRouter } from "next/navigation"
import { useToast } from "@/hooks/use-toast"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { useState, useEffect } from "react"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { parseCSVLine } from "@/lib/csvParser"

interface BrokerAccount {
  id: string
  name: string
  broker: string
  accountId: string
}

export function Header() {
  const { toast } = useToast()
  const pathname = usePathname()
  const router = useRouter()
  const [importTradesOpen, setImportTradesOpen] = useState(false)
  const [csvFile, setCsvFile] = useState<File | null>(null)
  const [duplicateHandling, setDuplicateHandling] = useState<"skip" | "update" | "import-all">("skip")
  const [brokerAccounts, setBrokerAccounts] = useState<BrokerAccount[]>([])
  const [showAccountMapping, setShowAccountMapping] = useState(false)
  const [csvAccounts, setCsvAccounts] = useState<string[]>([])
  const [parsedTrades, setParsedTrades] = useState<any[]>([])
  const [accountMapping, setAccountMapping] = useState<Record<string, string>>({})
  const [importSummary, setImportSummary] = useState<{
    success: number
    updated: number
    skipped: number
    errors: number
    total: number
  } | null>(null)

  useEffect(() => {
    if (importTradesOpen) {
      fetchBrokerAccounts()
    }
  }, [importTradesOpen])

  const fetchBrokerAccounts = async () => {
    try {
      const response = await fetch("/api/brokers")
      if (response.ok) {
        const accounts = await response.json()
        setBrokerAccounts(accounts)
        return accounts
      }
    } catch (error) {
      console.error("Error fetching broker accounts:", error)
    }
    return []
  }

  const fetchBrokerAccountsForMapping = async (): Promise<BrokerAccount[]> => {
    try {
      const response = await fetch("/api/brokers")
      if (response.ok) {
        return await response.json()
      }
    } catch (error) {
      console.error("Error fetching broker accounts for mapping:", error)
    }
    return []
  }

  if (pathname === "/login") {
    return null
  }

  const getPageTitle = () => {
    const titles: Record<string, string> = {
      "/": "Dashboard",
      "/trades": "Trades",
      "/analytics": "Analytics",
      "/calendar": "Calendar",
      "/journal": "Journal",
      "/accounts": "Accounts",
      "/profit-goals": "Profit Goals",
      "/brokers": "Brokers",
    }
    return titles[pathname] || "Dashboard"
  }

  const parseDate = (dateStr: string): string => {
    if (!dateStr) return new Date().toISOString()
    
    // Try parsing various date formats
    // Format: "1/6/26" or "01/06/2026 18:06:27"
    try {
      // Handle "1/6/26" format
      if (dateStr.includes("/") && !dateStr.includes(":")) {
        const parts = dateStr.split("/")
        if (parts.length === 3) {
          const month = parseInt(parts[0])
          const day = parseInt(parts[1])
          let year = parseInt(parts[2])
          // Handle 2-digit year
          if (year < 100) {
            year += 2000
          }
          return new Date(year, month - 1, day).toISOString()
        }
      }
      
      // Handle "01/06/2026 18:06:27" format
      if (dateStr.includes(":") && dateStr.includes("/")) {
        const datePart = dateStr.split(" ")[0]
        const parts = datePart.split("/")
        if (parts.length === 3) {
          const month = parseInt(parts[0])
          const day = parseInt(parts[1])
          const year = parseInt(parts[2])
          return new Date(year, month - 1, day).toISOString()
        }
      }
      
      // Try ISO format or standard date parsing
      const parsed = new Date(dateStr)
      if (!isNaN(parsed.getTime())) {
        return parsed.toISOString()
      }
    } catch (e) {
      console.error("Date parsing error:", e)
    }
    
    return new Date().toISOString()
  }

  const determineInstrument = (productDesc: string, contract: string): string => {
    const desc = (productDesc || "").toLowerCase()
    const symbol = (contract || "").toUpperCase()
    
    // Check for E-micro, E-mini, or regular futures patterns
    if (desc.includes("e-micro") || desc.includes("micro")) {
      return "Futures"
    }
    if (desc.includes("e-mini") || desc.includes("mini")) {
      return "Futures"
    }
    if (desc.includes("gold") || desc.includes("silver") || desc.includes("copper") || 
        desc.includes("platinum") || desc.includes("palladium")) {
      return "Futures"
    }
    if (desc.includes("nasdaq") || desc.includes("s&p") || 
        desc.includes("dow") || desc.includes("russell")) {
      return "Futures"
    }
    if (desc.includes("treasury") || desc.includes("bond") || desc.includes("note")) {
      return "Futures"
    }
    if (desc.includes("crude") || desc.includes("oil") || desc.includes("natural gas")) {
      return "Futures"
    }
    if (desc.includes("forex") || desc.includes("fx") || symbol.length === 6 && symbol.match(/^[A-Z]{6}$/)) {
      return "Forex"
    }
    if (desc.includes("crypto") || desc.includes("bitcoin") || desc.includes("ethereum")) {
      return "Crypto"
    }
    
    // Check symbol patterns for futures (contracts with expiration codes like GCG6, NQH6, MGCG6)
    // Futures contracts typically have 2-4 letter prefix + expiration code
    if (symbol.match(/^[A-Z]{2,4}[A-Z0-9]{1,2}$/) && symbol.length >= 3) {
      return "Futures"
    }
    
    // Default based on symbol patterns
    if (symbol.length <= 4 && !symbol.match(/\d/) && !symbol.match(/^[A-Z]{2,4}[A-Z0-9]/)) {
      return "Stock"
    }
    
    return "Futures" // Default for futures contracts
  }

  const parseCSV = async (file: File) => {
    try {
      const text = await file.text()
      // Split by newlines, handling both \n and \r\n
      const lines = text.split(/\r?\n/).filter((line) => line.trim())
      
      if (lines.length < 2) {
        throw new Error("CSV file must have at least a header row and one data row")
      }

      // Parse header line handling quoted values
      const headers = parseCSVLine(lines[0]).map((h) => h.trim().replace(/^"|"$/g, ""))
      const accountColumn = headers.find(h => 
        h.toLowerCase().includes("account") || h === "Account"
      )

      // Extract unique accounts from CSV with their names
      // Account column might contain account name (e.g., "PAAPEX***") or account ID
      // We'll use the value as both name and ID initially, then try to extract ID if possible
      const accountsMap = new Map<string, { name: string; id: string }>()
      if (accountColumn) {
        const accountIndex = headers.indexOf(accountColumn)
        for (let i = 1; i < lines.length; i++) {
          if (!lines[i].trim()) continue // Skip empty lines
          try {
            const values = parseCSVLine(lines[i])
            if (values[accountIndex] && accountIndex >= 0 && accountIndex < values.length) {
              const accountValue = values[accountIndex].trim().replace(/^"|"$/g, "")
              if (accountValue) {
                // Use the account value as the name
                // Try to extract account ID (numbers at the end or a specific pattern)
                // For now, use the full value as both name and ID
                // The account name is like "PAAPEX***" - we'll use this as the name
                // and try to find a numeric ID if available, otherwise use the name as ID
                const accountName = accountValue
                // Try to extract numeric ID from the name (e.g., if it's "PAAPEX123", extract "123")
                // Or if there's a separate Account ID column, use that
                const accountIdColumn = headers.find(h => 
                  h.toLowerCase().includes("account id") || 
                  h.toLowerCase().includes("accountid") ||
                  h.toLowerCase() === "account id"
                )
                let accountId = accountValue
                if (accountIdColumn) {
                  const accountIdIndex = headers.indexOf(accountIdColumn)
                  if (values[accountIdIndex]) {
                    accountId = values[accountIdIndex].trim().replace(/^"|"$/g, "")
                  }
                } else {
                  // Try to extract numeric ID from account name
                  const numericMatch = accountValue.match(/\d+/)
                  if (numericMatch) {
                    accountId = numericMatch[0]
                  }
                }
                
                accountsMap.set(accountValue, { name: accountName, id: accountId })
              }
            }
          } catch (err) {
            console.warn(`Error parsing line ${i + 1}:`, err)
            // Continue with next line
          }
        }
      }

      return { 
        headers, 
        lines, 
        accounts: Array.from(accountsMap.keys()), 
        accountsMap: accountsMap,
        accountColumn 
      }
    } catch (error) {
      console.error("Error in parseCSV:", error)
      throw error
    }
  }

  const handleImportTrades = async () => {
    if (!csvFile) {
      toast({
        variant: "warning",
        title: "No file selected",
        description: "Please select a CSV file to import",
      })
      return
    }

    try {
      const { headers, lines, accounts, accountsMap, accountColumn } = await parseCSV(csvFile)

      // Check if this is a Tradovate fills format
      const isTradovateFormat = headers.some(h => 
        h.includes("Fill ID") || h.includes("B/S") || h.includes("Contract")
      )

      let trades: any[] = []
      const tradesByAccount: Record<string, any[]> = {}

      if (isTradovateFormat) {
        // Handle Tradovate fills format - need to pair Buy/Sell
        const fills: any[] = []
        
        // Also extract accounts from fills and add to accountsMap if not already present
        const accountIdColumn = headers.find(h => 
          h.toLowerCase().includes("account id") || 
          h.toLowerCase().includes("accountid") ||
          h.toLowerCase() === "account id"
        )
        
        for (let i = 1; i < lines.length; i++) {
          const line = lines[i]
          if (!line.trim()) continue // Skip empty lines
          
          try {
            // Parse CSV line handling quoted values
            const values = parseCSVLine(line)
            
            const fill: any = {}
            headers.forEach((header, index) => {
              // Remove quotes from values
              const value = (values[index] || "").trim().replace(/^"|"$/g, "")
              fill[header] = value
            })

          const action = fill["B/S"] || fill["b/s"] || fill["Action"] || ""
          const contract = fill["Contract"] || fill["contract"] || ""
          const quantity = parseFloat(fill["Quantity"] || fill["quantity"] || fill["_qty"] || "0")
          const price = parseFloat(fill["Price"] || fill["price"] || fill["_price"] || "0")
          const date = fill["Date"] || fill["date"] || fill["_tradeDate"] || ""
          const timestamp = fill["Timestamp"] || fill["timestamp"] || fill["_timestamp"] || ""
          const commission = parseFloat(fill["commission"] || fill["Commission"] || "0")
          const productDesc = fill["Product Description"] || fill["Product Description"] || fill["Product"] || ""
          const account = fill["Account"] || fill["account"] || fill["_accountId"] || ""
          const fillId = fill["Fill ID"] || fill["fillid"] || fill["_id"] || ""

          // Extract account info and add to accountsMap if not already present
          if (account && !accountsMap.has(account)) {
            let accountId = account
            // Try to get account ID from separate column if available
            if (accountIdColumn) {
              const accountIdIndex = headers.indexOf(accountIdColumn)
              if (values[accountIdIndex]) {
                accountId = values[accountIdIndex].trim().replace(/^"|"$/g, "")
              }
            } else {
              // Try to extract numeric ID from account name
              const numericMatch = account.match(/\d+/)
              if (numericMatch) {
                accountId = numericMatch[0]
              }
            }
            accountsMap.set(account, { name: account, id: accountId })
          }

          if (contract && quantity > 0 && price > 0) {
            fills.push({
              action: action.trim().toLowerCase(),
              contract,
              quantity,
              price,
              date: timestamp || date,
              commission,
              productDesc,
              account,
              fillId,
            })
          }
          } catch (err) {
            console.warn(`Error parsing fill on line ${i + 1}:`, err)
            // Continue with next line
          }
        }

        // Pair Buy and Sell fills to create complete trades, grouped by account AND contract
        // This ensures mini contracts (like MGCG6) are handled separately from regular contracts (GCG6)
        const openPositionsByAccount: Map<string, Map<string, any[]>> = new Map()
        
        // Sort fills by date to ensure proper FIFO matching
        fills.sort((a, b) => {
          const dateA = new Date(a.date).getTime()
          const dateB = new Date(b.date).getTime()
          return dateA - dateB
        })
        
        for (const fill of fills) {
          const accountKey = fill.account || "default"
          // Use full contract symbol as key (e.g., "GCG6" vs "MGCG6" are different)
          const contractKey = fill.contract
          
          if (!openPositionsByAccount.has(accountKey)) {
            openPositionsByAccount.set(accountKey, new Map())
          }
          
          const accountPositions = openPositionsByAccount.get(accountKey)!
          if (!accountPositions.has(contractKey)) {
            accountPositions.set(contractKey, [])
          }
          
          const positions = accountPositions.get(contractKey)!
          
          if (fill.action === "buy" || fill.action === "0") {
            // First, try to close any open short positions
            let remainingQty = fill.quantity
            
            // Find and close short positions first
            for (let i = 0; i < positions.length && remainingQty > 0; i++) {
              const openFill = positions[i]
              const isShort = openFill.quantity < 0 || openFill.action === "short"
              
              if (isShort) {
                const shortQty = Math.abs(openFill.quantity || openFill.originalQuantity || 0)
                const matchedQty = Math.min(remainingQty, shortQty)
                
                // Calculate position size with proper multiplier
                const contractSymbol = fill.contract.toUpperCase()
                const futuresMultipliers: Record<string, number> = {
                  ES: 50, NQ: 20, YM: 5, RTY: 50,
                  MES: 5, MNQ: 2, MYM: 0.5, MGC: 10,
                  CL: 1000, NG: 10000,
                  GC: 100, SI: 5000,
                  ZB: 1000, ZN: 1000, ZF: 1000,
                  EUR: 125000, GBP: 62500, JPY: 12500000,
                }
                
                let multiplier = 1
                if (futuresMultipliers[contractSymbol]) {
                  multiplier = futuresMultipliers[contractSymbol]
                } else if (contractSymbol.length >= 3) {
                  const prefix3 = contractSymbol.substring(0, 3)
                  multiplier = futuresMultipliers[prefix3] || 1
                }
                
                if (multiplier === 1 && contractSymbol.length >= 2) {
                  const prefix2 = contractSymbol.substring(0, 2)
                  multiplier = futuresMultipliers[prefix2] || 1
                }
                
                const calculatedPositionSize = matchedQty * multiplier * openFill.price
                
                // Create a complete trade (Short position closed)
                const trade = {
                  symbol: fill.contract,
                  instrument: determineInstrument(fill.productDesc, fill.contract),
                  direction: "Short",
                  entryDate: parseDate(openFill.date),
                  exitDate: parseDate(fill.date),
                  entryPrice: openFill.price,
                  exitPrice: fill.price,
                  quantity: matchedQty,
                  positionSize: calculatedPositionSize,
                  commission: (openFill.commission || 0) + (fill.commission || 0),
                  fees: 0,
                  strategy: "",
                  setup: "",
                  timeframe: "",
                  notes: `Imported from Tradovate - ${fill.productDesc || ""}`,
                  csvAccount: fill.account || "",
                  brokerTradeId: fill.fillId || openFill.fillId || undefined,
                }
                
                if (!tradesByAccount[fill.account || "default"]) {
                  tradesByAccount[fill.account || "default"] = []
                }
                tradesByAccount[fill.account || "default"].push(trade)
                trades.push(trade)
                
                // Update quantities
                const newShortQty = shortQty - matchedQty
                remainingQty -= matchedQty
                
                if (newShortQty <= 0) {
                  positions.splice(i, 1) // Remove if fully matched
                  i-- // Adjust index after removal
                } else {
                  // Update remaining short quantity
                  openFill.quantity = -newShortQty
                  openFill.originalQuantity = newShortQty
                }
              }
            }
            
            // If there's remaining buy quantity, it's a new long position
            if (remainingQty > 0) {
              positions.push({
                ...fill,
                quantity: remainingQty,
                originalQuantity: remainingQty,
                action: "buy",
              })
            }
          } else if (fill.action === "sell" || fill.action === "1") {
            // Match with open long positions (FIFO)
            let remainingQty = fill.quantity
            
            while (remainingQty > 0 && positions.length > 0) {
              const openFill = positions[0]
              // Skip short positions (they're handled when buy comes in)
              const isShort = openFill.quantity < 0 || openFill.action === "short"
              if (isShort) {
                // No long positions to match, break and add as short
                break
              }
              
              const matchedQty = Math.min(remainingQty, openFill.quantity)
              
              // Calculate position size with proper multiplier
              const contractSymbol = fill.contract.toUpperCase()
              const futuresMultipliers: Record<string, number> = {
                ES: 50, NQ: 20, YM: 5, RTY: 50,
                MES: 5, MNQ: 2, MYM: 0.5, MGC: 10,
                CL: 1000, NG: 10000,
                GC: 100, SI: 5000,
                ZB: 1000, ZN: 1000, ZF: 1000,
                EUR: 125000, GBP: 62500, JPY: 12500000,
              }
              
              let multiplier = 1
              // Try full symbol first (e.g., "MGCG6")
              if (futuresMultipliers[contractSymbol]) {
                multiplier = futuresMultipliers[contractSymbol]
              } else if (contractSymbol.length >= 3) {
                // Try 3-letter prefix for mini contracts (e.g., "MGC" from "MGCG6")
                const prefix3 = contractSymbol.substring(0, 3)
                multiplier = futuresMultipliers[prefix3] || 1
              }
              
              if (multiplier === 1 && contractSymbol.length >= 2) {
                // Try 2-letter prefix (e.g., "GC" from "GCG6" or "MGCG6")
                const prefix2 = contractSymbol.substring(0, 2)
                multiplier = futuresMultipliers[prefix2] || 1
              }
              
              const calculatedPositionSize = matchedQty * multiplier * openFill.price
              
              // Create a complete trade (Long position closed)
              const trade = {
                symbol: fill.contract,
                instrument: determineInstrument(fill.productDesc, fill.contract),
                direction: "Long",
                entryDate: parseDate(openFill.date),
                exitDate: parseDate(fill.date),
                entryPrice: openFill.price,
                exitPrice: fill.price,
                quantity: matchedQty,
                positionSize: calculatedPositionSize,
                commission: (openFill.commission || 0) + (fill.commission || 0),
                fees: 0,
                strategy: "",
                setup: "",
                timeframe: "",
                notes: `Imported from Tradovate - ${fill.productDesc || ""}`,
                csvAccount: fill.account || "",
                brokerTradeId: fill.fillId || openFill.fillId || undefined, // Use Fill ID as brokerTradeId for duplicate detection
              }
              
              if (!tradesByAccount[fill.account || "default"]) {
                tradesByAccount[fill.account || "default"] = []
              }
              tradesByAccount[fill.account || "default"].push(trade)
              trades.push(trade)
              
              // Update quantities
              openFill.quantity -= matchedQty
              remainingQty -= matchedQty
              
              if (openFill.quantity <= 0) {
                positions.shift() // Remove if fully matched
              }
            }
            
            // If there's remaining sell quantity, it's a short position (opening a short)
            if (remainingQty > 0) {
              // Store as negative quantity or mark as short
              positions.push({
                ...fill,
                quantity: -remainingQty, // Negative indicates short
                action: "short",
                originalQuantity: remainingQty,
              })
            }
          }
        }
        
        // Handle any remaining open positions (unclosed trades)
        for (const [accountKey, accountPositions] of openPositionsByAccount.entries()) {
          for (const [contract, positions] of accountPositions.entries()) {
            for (const openFill of positions) {
              const isShort = openFill.quantity < 0 || openFill.action === "short"
              const quantity = Math.abs(openFill.quantity || openFill.originalQuantity || 0)
              
              // Calculate position size with proper multiplier
              const contractSymbol = contract.toUpperCase()
              const futuresMultipliers: Record<string, number> = {
                ES: 50, NQ: 20, YM: 5, RTY: 50,
                MES: 5, MNQ: 2, MYM: 0.5, MGC: 10,
                CL: 1000, NG: 10000,
                GC: 100, SI: 5000,
                ZB: 1000, ZN: 1000, ZF: 1000,
                EUR: 125000, GBP: 62500, JPY: 12500000,
              }
              
              let multiplier = 1
              // Try full symbol first (e.g., "MGCG6")
              if (futuresMultipliers[contractSymbol]) {
                multiplier = futuresMultipliers[contractSymbol]
              } else if (contractSymbol.length >= 3) {
                // Try 3-letter prefix for mini contracts (e.g., "MGC" from "MGCG6")
                const prefix3 = contractSymbol.substring(0, 3)
                multiplier = futuresMultipliers[prefix3] || 1
              }
              
              if (multiplier === 1 && contractSymbol.length >= 2) {
                // Try 2-letter prefix (e.g., "GC" from "GCG6" or "MGCG6")
                const prefix2 = contractSymbol.substring(0, 2)
                multiplier = futuresMultipliers[prefix2] || 1
              }
              
              const calculatedPositionSize = quantity * multiplier * openFill.price
              
              const trade = {
                symbol: contract,
                instrument: determineInstrument(openFill.productDesc, contract),
                direction: isShort ? "Short" : "Long",
                entryDate: parseDate(openFill.date),
                exitDate: null,
                entryPrice: openFill.price,
                exitPrice: null,
                quantity: quantity,
                positionSize: calculatedPositionSize,
                commission: openFill.commission || 0,
                fees: 0,
                strategy: "",
                setup: "",
                timeframe: "",
                notes: `Open ${isShort ? "short" : "long"} position from Tradovate - ${openFill.productDesc || ""}`,
                csvAccount: openFill.account || "",
                brokerTradeId: openFill.fillId || undefined, // Use Fill ID as brokerTradeId for duplicate detection
              }
              if (!tradesByAccount[openFill.account || "default"]) {
                tradesByAccount[openFill.account || "default"] = []
              }
              tradesByAccount[openFill.account || "default"].push(trade)
              trades.push(trade)
            }
          }
        }
      } else {
        // Handle standard CSV format
        const headerMap = headers.map((h) => h.trim().toLowerCase().replace(/\s+/g, ""))

        for (let i = 1; i < lines.length; i++) {
          const line = lines[i]
          if (!line.trim()) continue // Skip empty lines
          
          try {
            // Parse CSV line handling quoted values
            const values = parseCSVLine(line)
            
            const trade: any = {}
            headerMap.forEach((header, index) => {
              // Remove quotes from values
              const value = (values[index] || "").trim().replace(/^"|"$/g, "")
              trade[header] = value
            })

          const mappedTrade = {
            symbol: trade.symbol || trade.ticker || "",
            instrument: trade.instrument || "Stock",
            direction: trade.direction || trade.side || "Long",
            entryDate: trade.entrydate || trade["entrydate"] || new Date().toISOString(),
            exitDate: trade.exitdate || trade["exitdate"] || null,
            entryPrice: parseFloat(trade.entryprice || trade["entryprice"] || "0"),
            exitPrice: trade.exitprice || trade["exitprice"] ? parseFloat(trade.exitprice || trade["exitprice"]) : null,
            quantity: parseFloat(trade.quantity || trade.qty || "0"),
            positionSize: parseFloat(trade.positionsize || trade["positionsize"] || "0"),
            commission: parseFloat(trade.commission || "0"),
            fees: parseFloat(trade.fees || "0"),
            strategy: trade.strategy || "",
            setup: trade.setup || "",
            timeframe: trade.timeframe || "",
            notes: trade.notes || "",
          }

          if (mappedTrade.symbol && mappedTrade.entryPrice > 0 && mappedTrade.quantity > 0) {
            trades.push(mappedTrade)
          }
          } catch (err) {
            console.warn(`Error parsing trade on line ${i + 1}:`, err)
            // Continue with next line
          }
        }
      }

      if (trades.length === 0) {
        alert("No valid trades found in CSV file. Please check that your CSV has the required columns.")
        return
      }

      // Auto-create accounts for any accounts found in CSV that don't exist
      const existingAccounts = await fetchBrokerAccountsForMapping()
      // Normalize account IDs to strings for comparison
      const existingAccountIds = new Set(existingAccounts.map(acc => String(acc.accountId || '').trim()).filter(Boolean))
      
      // Build account mapping from accountsMap
      const newAccountMapping: Record<string, string> = {}
      
      // Debug: Log accounts found in CSV
      console.log("Accounts found in CSV:", accountsMap ? Array.from(accountsMap.entries()) : [])
      console.log("Existing account IDs:", Array.from(existingAccountIds))
      
      // Get accounts to create from the accountsMap
      const accountsToCreate = accountsMap ? Array.from(accountsMap.entries())
        .filter(([key, accountInfo]) => {
          // Check if account doesn't exist by ID (accountId is the broker's account ID)
          const accountIdStr = String(accountInfo.id || '').trim()
          const shouldCreate = accountIdStr && !existingAccountIds.has(accountIdStr)
          if (shouldCreate) {
            console.log(`Will create account: ${accountInfo.name} (ID: ${accountInfo.id})`)
          } else if (accountIdStr) {
            console.log(`Account already exists: ${accountInfo.name} (ID: ${accountInfo.id})`)
          }
          return shouldCreate
        }) : []
      
      console.log(`Accounts to create: ${accountsToCreate.length}`)
      
      if (accountsToCreate.length > 0) {
        // Create missing accounts automatically
        for (const [key, accountInfo] of accountsToCreate) {
          try {
            console.log(`Creating account: ${accountInfo.name} (ID: ${accountInfo.id})`)
            const response = await fetch("/api/brokers", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                name: accountInfo.name || `Tradovate Account ${accountInfo.id}`,
                broker: "tradovate",
                accountId: accountInfo.id,
                accountNumber: accountInfo.id,
                credentials: {}, // No credentials for imported accounts
                syncEnabled: false,
                initialBalance: 0, // Default initial balance
              }),
            })
            
            if (response.ok) {
              const accountResult = await response.json()
              // Check if it's an existing account (status 200) or newly created (status 201)
              const accountId = accountResult.id
              console.log(`Account result: ${accountResult.name} (ID: ${accountId}), status: ${response.status}`)
              // Map the CSV account value to the broker account ID (existing or new)
              newAccountMapping[key] = accountId
            } else {
              const errorData = await response.json().catch(() => ({}))
              console.error(`Failed to create account ${accountInfo.id}:`, errorData)
            }
          } catch (error) {
            console.error(`Error creating account ${accountInfo.id}:`, error)
          }
        }
        
        // Refresh broker accounts list AFTER creating accounts
        await fetchBrokerAccounts()
        // Re-fetch existing accounts to include newly created ones
        const updatedAccounts = await fetchBrokerAccountsForMapping()
        existingAccounts.push(...updatedAccounts.filter(newAcc => 
          !existingAccounts.some(existing => existing.id === newAcc.id)
        ))
      }
      
      // Refresh existing accounts list after creating new ones to ensure we have the latest data
      const finalExistingAccounts = await fetchBrokerAccountsForMapping()
      
      // Build mapping for existing accounts (including newly created ones)
      if (accountsMap) {
        for (const [csvAccountValue, accountInfo] of accountsMap.entries()) {
          // Skip if already mapped (from newly created accounts)
          if (newAccountMapping[csvAccountValue]) {
            console.log(`[Account Mapping] Already mapped from new account: ${csvAccountValue} -> ${newAccountMapping[csvAccountValue]}`)
            continue
          }
          
          // First check by account ID (the broker's account ID, not our internal ID)
          // Normalize both to strings for comparison
          const accountIdToFind = String(accountInfo.id || '').trim()
          const existingById = finalExistingAccounts.find(acc => String(acc.accountId || '').trim() === accountIdToFind)
          if (existingById) {
            console.log(`[Account Mapping] Found existing account by ID: ${accountInfo.id} -> ${existingById.id} (name: ${existingById.name})`)
            newAccountMapping[csvAccountValue] = existingById.id
          } else {
            // Then check by account name (case-insensitive)
            const existingByName = finalExistingAccounts.find(acc => 
              acc.name.toLowerCase() === accountInfo.name.toLowerCase()
            )
            if (existingByName) {
              console.log(`[Account Mapping] Found existing account by name: ${accountInfo.name} -> ${existingByName.id} (accountId: ${existingByName.accountId})`)
              newAccountMapping[csvAccountValue] = existingByName.id
            } else {
              console.warn(`[Account Mapping] Could not find existing account for: ${accountInfo.name} (ID: ${accountInfo.id})`)
            }
          }
        }
      }
      
      console.log(`[Account Mapping] Final mapping:`, newAccountMapping)
      
      // Use the new mapping (it already includes both newly created and existing accounts)
      const finalMapping = newAccountMapping

      // If multiple accounts found, show mapping dialog
      if (accounts.length > 1) {
        setCsvAccounts(accounts)
        setParsedTrades(trades)
        setAccountMapping(finalMapping)
        setShowAccountMapping(true)
        return
      }

      // Single account or no account column - proceed with import
      // For single account, auto-map it if it exists or was just created
      if (accounts.length === 1 && accounts[0]) {
        const csvAccountValue = accounts[0]
        if (!finalMapping[csvAccountValue]) {
          // Try to find matching account
          const accountInfo = accountsMap?.get(csvAccountValue)
          if (accountInfo) {
            const matchingAccount = updatedAccounts.find(acc => 
              acc.accountId === accountInfo.id || acc.name.toLowerCase() === accountInfo.name.toLowerCase()
            )
            if (matchingAccount) {
              finalMapping[csvAccountValue] = matchingAccount.id
            }
          }
        }
      }
      
      await importTradesWithMapping(trades, finalMapping)
    } catch (error) {
      console.error("Error parsing CSV:", error)
      toast({
        variant: "destructive",
        title: "Error",
        description: "Error parsing CSV file. Please check the format.",
      })
    }
  }

  const checkForDuplicate = async (trade: any, brokerAccountId: string | null): Promise<string | null> => {
    // Check for duplicate based on key fields, considering broker account
    // CRITICAL: Only check duplicates within the same broker account
    try {
      const params = new URLSearchParams({
        limit: '1000', // Higher limit to ensure we get all matches for duplicate checks
      })
      
      // For brokerTradeId, don't filter by account or symbol - brokerTradeId should be unique per user
      // This handles cases where account was recreated with different ID
      if (trade.brokerTradeId) {
        const tradeIdStr = String(trade.brokerTradeId).trim()
        params.append('brokerTradeId', tradeIdStr)
        // Don't add symbol or account filters - brokerTradeId should be unique
        console.log(`[Duplicate Check] Checking by brokerTradeId ONLY (no account/symbol filter): "${tradeIdStr}" (type: ${typeof trade.brokerTradeId})`)
      } else {
        // Fallback: use symbol and other fields, but still filter by account for non-brokerTradeId matches
        params.append('symbol', trade.symbol)
        if (brokerAccountId) {
          params.append('brokerAccountId', brokerAccountId)
        } else {
          params.append('brokerAccountId', 'null')
        }
        // Also filter by direction for better matching
        params.append('direction', trade.direction)
        // Also filter by entry date to narrow down results
        if (trade.entryDate) {
          const entryDate = new Date(trade.entryDate)
          const startDate = new Date(entryDate)
          startDate.setHours(0, 0, 0, 0)
          const endDate = new Date(entryDate)
          endDate.setHours(23, 59, 59, 999)
          params.append('startDate', startDate.toISOString())
          params.append('endDate', endDate.toISOString())
        }
        console.log(`[Duplicate Check] Checking by fields: symbol=${trade.symbol}, direction=${trade.direction}, date=${trade.entryDate}, account: ${brokerAccountId || 'null'}`)
      }
      
      const queryUrl = `/api/trades?${params.toString()}`
      console.log(`[Duplicate Check] Query URL: ${queryUrl}`)
      const response = await fetch(queryUrl)
      if (response.ok) {
        const responseData = await response.json()
        console.log(`[Duplicate Check] Raw API response:`, responseData)
        // The API returns { trades: [], total: N } format
        const existingTrades = Array.isArray(responseData) ? responseData : (responseData.trades || [])
        console.log(`[Duplicate Check] Found ${existingTrades.length} existing trades matching criteria`)
        console.log(`[Duplicate Check] API response total: ${responseData.total || 'N/A'}, trades array length: ${existingTrades.length}`)
        
        // If no trades found, try a broader query to see if ANY trades exist with this brokerTradeId
        if (existingTrades.length === 0 && trade.brokerTradeId) {
          console.log(`[Duplicate Check] No trades found. Checking if ANY trades exist with brokerTradeId "${trade.brokerTradeId}"...`)
          const allTradesResponse = await fetch(`/api/trades?limit=1000&brokerTradeId=${trade.brokerTradeId}`)
          if (allTradesResponse.ok) {
            const allTradesData = await allTradesResponse.json()
            const allTrades = Array.isArray(allTradesData) ? allTradesData : (allTradesData.trades || [])
            console.log(`[Duplicate Check] Found ${allTrades.length} trades with brokerTradeId "${trade.brokerTradeId}" (without any filters)`)
            if (allTrades.length > 0) {
              console.log(`[Duplicate Check] Sample trades:`, allTrades.slice(0, 3).map((t: any) => ({
                id: t.id,
                brokerTradeId: t.brokerTradeId,
                brokerAccountId: t.brokerAccountId,
                symbol: t.symbol,
              })))
            }
          }
        }
        
        // Additional debugging: log the actual response structure
        if (existingTrades.length === 0 && responseData.total > 0) {
          console.warn(`[Duplicate Check] WARNING: API says total=${responseData.total} but trades array is empty!`)
          console.log(`[Duplicate Check] Full API response:`, JSON.stringify(responseData, null, 2))
        }
        
        // Log first few existing trades for debugging
        if (existingTrades.length > 0) {
          console.log(`[Duplicate Check] Sample existing trades:`, existingTrades.slice(0, 3).map((t: any) => ({
            id: t.id,
            brokerTradeId: t.brokerTradeId,
            brokerAccountId: t.brokerAccountId,
            symbol: t.symbol,
          })))
        }
        
        let duplicate: any = null
        
        if (trade.brokerTradeId) {
          // Check by brokerTradeId - brokerTradeId should be unique per user, so account doesn't matter
          const tradeTradeId = String(trade.brokerTradeId).trim()
          console.log(`[Duplicate Check] Looking for brokerTradeId: "${tradeTradeId}" in ${existingTrades.length} trades`)
          
          duplicate = existingTrades.find((t: any) => {
            // Must match brokerTradeId exactly (convert both to string for comparison)
            const tTradeId = t.brokerTradeId ? String(t.brokerTradeId).trim() : null
            const isMatch = tTradeId === tradeTradeId
            if (isMatch) {
              console.log(`[Duplicate Check] ✅ Match found! Trade ID: ${t.id}, brokerTradeId: "${tTradeId}", account: ${t.brokerAccountId}`)
            }
            return isMatch
          })
          
          if (duplicate) {
            console.log(`[Duplicate Check] ✅ Found duplicate by brokerTradeId: ${duplicate.id}, brokerTradeId: ${trade.brokerTradeId}, account: ${duplicate.brokerAccountId}`)
            return duplicate.id
          } else {
            console.log(`[Duplicate Check] ❌ No duplicate found by brokerTradeId: ${trade.brokerTradeId}, checked ${existingTrades.length} trades`)
            if (existingTrades.length > 0) {
              console.log(`[Duplicate Check] Existing trades have brokerTradeIds: ${existingTrades.slice(0, 5).map((t: any) => `"${t.brokerTradeId}"`).join(', ')}`)
            } else {
              console.log(`[Duplicate Check] ⚠️ No trades found in database with brokerTradeId "${tradeTradeId}"`)
            }
          }
        } else {
          // Fallback: check by matching key fields (already filtered by account in API query)
          duplicate = existingTrades.find((t: any) => {
            // Normalize symbol for comparison (case-insensitive, trim whitespace)
            const sameSymbol = String(t.symbol || '').trim().toUpperCase() === String(trade.symbol || '').trim().toUpperCase()
            const sameDirection = t.direction === trade.direction
            const sameEntryDate = new Date(t.entryDate).toISOString().split('T')[0] === new Date(trade.entryDate).toISOString().split('T')[0]
            const sameEntryPrice = Math.abs((t.entryPrice || 0) - (trade.entryPrice || 0)) < 0.01
            const sameQuantity = Math.abs((t.quantity || 0) - (trade.quantity || 0)) < 0.01
            // Double-check brokerAccountId match (should already be filtered by API)
            const sameBrokerAccount = brokerAccountId 
              ? t.brokerAccountId === brokerAccountId
              : !t.brokerAccountId
            
            const isMatch = sameSymbol && sameDirection && sameEntryDate && sameEntryPrice && sameQuantity && sameBrokerAccount
            if (isMatch) {
              console.log(`[Duplicate Check] ✅ Found duplicate by fields: ${t.id}, symbol: ${t.symbol}, date: ${t.entryDate}`)
            }
            return isMatch
          })
          
          if (duplicate) {
            return duplicate.id
          } else {
            console.log(`[Duplicate Check] ❌ No duplicate found by fields, checked ${existingTrades.length} trades`)
          }
        }
        
        // If no duplicate found by brokerTradeId and we have brokerTradeId, 
        // try querying by other fields as fallback (in case existing trades don't have brokerTradeId)
        if (!duplicate && trade.brokerTradeId && existingTrades.length === 0) {
          console.log(`[Duplicate Check] No trades found by brokerTradeId, trying fallback query by other fields...`)
          // Query by symbol, direction, entryDate, entryPrice, quantity, and account
          const fallbackParams = new URLSearchParams({
            symbol: trade.symbol,
            direction: trade.direction,
            limit: '1000',
          })
          
          if (brokerAccountId) {
            fallbackParams.append('brokerAccountId', brokerAccountId)
          } else {
            fallbackParams.append('brokerAccountId', 'null')
          }
          
          // Add date range filter
          if (trade.entryDate) {
            const entryDate = new Date(trade.entryDate)
            const startDate = new Date(entryDate)
            startDate.setHours(0, 0, 0, 0)
            const endDate = new Date(entryDate)
            endDate.setHours(23, 59, 59, 999)
            fallbackParams.append('startDate', startDate.toISOString())
            fallbackParams.append('endDate', endDate.toISOString())
          }
          
          const fallbackUrl = `/api/trades?${fallbackParams.toString()}`
          console.log(`[Duplicate Check] Fallback query URL: ${fallbackUrl}`)
          const fallbackResponse = await fetch(fallbackUrl)
          if (fallbackResponse.ok) {
            const fallbackData = await fallbackResponse.json()
            const fallbackTrades = Array.isArray(fallbackData) ? fallbackData : (fallbackData.trades || [])
            console.log(`[Duplicate Check] Fallback query found ${fallbackTrades.length} trades`)
            
            // Check for exact match by symbol, direction, entryDate, entryPrice, quantity
            const fallbackDuplicate = fallbackTrades.find((t: any) => {
              const sameSymbol = String(t.symbol || '').trim().toUpperCase() === String(trade.symbol || '').trim().toUpperCase()
              const sameDirection = t.direction === trade.direction
              const sameEntryDate = new Date(t.entryDate).toISOString().split('T')[0] === new Date(trade.entryDate).toISOString().split('T')[0]
              const sameEntryPrice = Math.abs((t.entryPrice || 0) - (trade.entryPrice || 0)) < 0.01
              const sameQuantity = Math.abs((t.quantity || 0) - (trade.quantity || 0)) < 0.01
              const sameBrokerAccount = brokerAccountId 
                ? t.brokerAccountId === brokerAccountId
                : !t.brokerAccountId
              
              return sameSymbol && sameDirection && sameEntryDate && sameEntryPrice && sameQuantity && sameBrokerAccount
            })
            
            if (fallbackDuplicate) {
              console.log(`[Duplicate Check] ✅ Found duplicate by fallback query: ${fallbackDuplicate.id}`)
              return fallbackDuplicate.id
            }
          }
        }
        console.log(`[Duplicate Check] No duplicate found`)
      } else {
        console.error(`[Duplicate Check] API error: ${response.status} ${response.statusText}`)
      }
    } catch (error) {
      console.error("Error checking for duplicate:", error)
    }
    return null
  }

  const importTradesWithMapping = async (tradesToImport: any[], mapping: Record<string, string>) => {
    let successCount = 0
    let errorCount = 0
    let skippedCount = 0
    let updatedCount = 0
    const affectedAccountIds = new Set<string>() // Track accounts that need balance recalculation
    const importedTradeKeys = new Set<string>() // Track trades imported in this batch to detect duplicates within batch

    // Helper function to create a unique key for duplicate detection
    const getTradeKey = (trade: any, brokerAccountId: string | null) => {
      if (trade.brokerTradeId) {
        return `${brokerAccountId || 'null'}:${trade.brokerTradeId}`
      }
      // Fallback: use symbol, direction, entryDate, entryPrice, quantity
      const entryDateStr = new Date(trade.entryDate).toISOString().split('T')[0]
      return `${brokerAccountId || 'null'}:${trade.symbol}:${trade.direction}:${entryDateStr}:${trade.entryPrice}:${trade.quantity}`
    }

    for (const trade of tradesToImport) {
      try {
        // Map CSV account to broker account ID FIRST (needed for duplicate check)
        const csvAccount = trade.csvAccount || "default"
        const brokerAccountId = mapping[csvAccount] || null

        // Check for duplicates within the import batch first
        const tradeKey = getTradeKey(trade, brokerAccountId)
        if (importedTradeKeys.has(tradeKey) && duplicateHandling !== "import-all") {
          if (duplicateHandling === "skip") {
            skippedCount++
            continue
          }
          // For "update", we still need to check the database
        }

        // Check for duplicates in database if handling is not "import-all"
        // Pass brokerAccountId so duplicates are only checked within the same account
        let duplicateId: string | null = null
        if (duplicateHandling !== "import-all") {
          // First check in-memory (within this import batch)
          const inMemoryDuplicate = Array.from(importedTradeKeys).find(key => key === tradeKey)
          if (inMemoryDuplicate) {
            console.log(`[Import] Found duplicate in import batch: ${tradeKey}`)
            if (duplicateHandling === "skip") {
              skippedCount++
              continue
            }
          }
          
          // Check database - for brokerTradeId, we don't filter by account since brokerTradeId should be unique
          duplicateId = await checkForDuplicate(trade, trade.brokerTradeId ? null : brokerAccountId)
          
          // If no duplicate found by brokerTradeId and trade has brokerTradeId, 
          // also check by other fields in case existing trades don't have brokerTradeId saved
          if (!duplicateId && trade.brokerTradeId) {
            console.log(`[Import] No duplicate found by brokerTradeId, checking by other fields as fallback...`)
            // Create a trade object without brokerTradeId to check by other fields
            const tradeWithoutBrokerId = { ...trade, brokerTradeId: undefined }
            duplicateId = await checkForDuplicate(tradeWithoutBrokerId, brokerAccountId)
            if (duplicateId) {
              console.log(`[Import] ✅ Found duplicate by other fields (existing trade may not have brokerTradeId): ${duplicateId}`)
            }
          }
          
          console.log(`[Import] Trade duplicate check result: ${duplicateId ? `✅ Found duplicate: ${duplicateId}` : '❌ No duplicate found'}, handling: ${duplicateHandling}`)
          console.log(`[Import] Trade details: symbol=${trade.symbol}, brokerTradeId=${trade.brokerTradeId || 'none'}, account=${brokerAccountId || 'null'}, tradeKey=${tradeKey}`)
        }

        const tradeData = {
          ...trade,
          brokerAccountId: brokerAccountId || undefined,
          skipBalanceUpdate: true, // Skip balance update during import, we'll recalculate at the end
        }
        delete tradeData.csvAccount

        if (duplicateId && duplicateHandling === "skip") {
          console.log(`[Import] Skipping duplicate trade: ${duplicateId}`)
          skippedCount++
          importedTradeKeys.add(tradeKey) // Add to set to prevent re-checking
          continue
        }

        if (duplicateId && duplicateHandling === "update") {
          // Update existing trade
          console.log(`[Import] Updating existing trade: ${duplicateId}`)
          const response = await fetch(`/api/trades/${duplicateId}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...tradeData, skipBalanceUpdate: true }),
          })

          if (response.ok) {
            updatedCount++
            importedTradeKeys.add(tradeKey) // Track this trade key to prevent duplicates
            // Track account for balance recalculation (only if trade has P&L)
            if (brokerAccountId && tradeData.pnl !== null && tradeData.pnl !== undefined) {
              affectedAccountIds.add(brokerAccountId)
            }
          } else {
            errorCount++
            const errorData = await response.json().catch(() => ({}))
            console.error("Failed to update trade:", errorData)
          }
        } else {
          // Create new trade
          console.log(`[Import] Creating new trade: symbol=${trade.symbol}, brokerTradeId=${trade.brokerTradeId || 'none'}, account=${brokerAccountId || 'null'}`)
          const response = await fetch("/api/trades", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(tradeData),
          })

          if (response.ok) {
            successCount++
            importedTradeKeys.add(tradeKey) // Track this trade key to prevent duplicates
            // Track account for balance recalculation (only if trade has P&L)
            if (brokerAccountId && tradeData.pnl !== null && tradeData.pnl !== undefined) {
              affectedAccountIds.add(brokerAccountId)
            }
          } else {
            errorCount++
            const errorData = await response.json().catch(() => ({}))
            console.error("Failed to import trade:", errorData)
          }
        }
      } catch (error) {
        errorCount++
        console.error("Error importing trade:", error)
      }
    }

    // Recalculate balances for all affected accounts once after import is complete
    // This ensures correct balance even if duplicates were imported
    if (affectedAccountIds.size > 0) {
      try {
        await Promise.all(
          Array.from(affectedAccountIds).map(async (accountId) => {
            try {
              const response = await fetch(`/api/brokers/${accountId}/balance`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ recalculate: true }),
              })
              if (!response.ok) {
                console.error(`Failed to recalculate balance for account ${accountId}`)
              }
            } catch (error) {
              console.error(`Error recalculating balance for account ${accountId}:`, error)
            }
          })
        )
      } catch (error) {
        console.error("Error recalculating account balances:", error)
      }
    }

    const message = [
      `Import complete!`,
      `Successfully imported: ${successCount}`,
      updatedCount > 0 ? `Updated: ${updatedCount}` : null,
      skippedCount > 0 ? `Skipped (duplicates): ${skippedCount}` : null,
      errorCount > 0 ? `Errors: ${errorCount}` : null,
    ].filter(Boolean).join('\n')
    
    // Log detailed summary
    console.log(`[Import Summary] ========================================`)
    console.log(`[Import Summary] Total trades in CSV: ${tradesToImport.length}`)
    console.log(`[Import Summary] Successfully imported: ${successCount}`)
    console.log(`[Import Summary] Updated existing: ${updatedCount}`)
    console.log(`[Import Summary] Skipped (duplicates): ${skippedCount}`)
    console.log(`[Import Summary] Errors: ${errorCount}`)
    console.log(`[Import Summary] Accounts affected: ${Array.from(affectedAccountIds).join(', ') || 'none'}`)
    console.log(`[Import Summary] ========================================`)
    console.log(`[Import Summary] Check the console logs above for detailed duplicate detection information`)
    
    toast({
      variant: successCount > 0 || updatedCount > 0 ? "success" : skippedCount > 0 ? "warning" : "destructive",
      title: "Import Complete",
      description: `${successCount} imported, ${updatedCount} updated, ${skippedCount} skipped, ${errorCount} errors. ${skippedCount > 0 ? 'Duplicates were skipped.' : ''} Check console (F12) for details.`,
      duration: 10000, // Show for 10 seconds
    })
    
    setImportTradesOpen(false)
    setShowAccountMapping(false)
    setCsvFile(null)
    setParsedTrades([])
    setCsvAccounts([])
    setAccountMapping({})
    setDuplicateHandling("skip")
    
    // Dispatch event to refresh trades table if on trades page
    window.dispatchEvent(new Event('trades-updated'))
    
    // Use router refresh instead of page reload - this will re-fetch data without full page reload
    if (pathname === "/trades") {
      // Refresh the current page data without full page reload
      router.refresh()
    } else {
      // Navigate to trades page
      router.push("/trades")
    }
  }

  const handleAccountMappingChange = (csvAccount: string, brokerAccountId: string) => {
    setAccountMapping(prev => ({ ...prev, [csvAccount]: brokerAccountId }))
  }

  const handleAccountMappingConfirm = async () => {
    // Check if all accounts are mapped (unless user selected "none")
    const unmapped = csvAccounts.filter(acc => !accountMapping[acc] && accountMapping[acc] !== "none")
    if (unmapped.length > 0) {
      toast({
        variant: "warning",
        title: "Account mapping required",
        description: `Please map all accounts. Unmapped: ${unmapped.join(", ")}`,
      })
      return
    }

    await importTradesWithMapping(parsedTrades, accountMapping)
  }

  return (
    <header className="fixed top-0 left-64 right-0 h-16 bg-[#1e1338] border-b border-purple-900/50 z-40 shadow-lg backdrop-blur-sm transition-all duration-300 animate-slide-down">
      <div className="h-full px-6 flex items-center justify-between">
        <h1 className="text-xl font-semibold text-white animate-fade-in">
          {getPageTitle()}
        </h1>
        <div className="flex items-center space-x-4">
          <Dialog open={importTradesOpen} onOpenChange={setImportTradesOpen}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="h-4 w-4 mr-2" />
                Import Trades
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>Import Trades from CSV</DialogTitle>
                <DialogDescription>
                  Upload a CSV file to import multiple trades at once.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="csv-file">CSV File</Label>
                  <Input
                    id="csv-file"
                    type="file"
                    accept=".csv"
                    onChange={(e) => setCsvFile(e.target.files?.[0] || null)}
                  />
                  <p className="text-xs text-muted-foreground">
                    CSV should include columns: symbol, instrument, direction, entryDate, exitDate, entryPrice, exitPrice, quantity, positionSize, commission, fees, strategy, setup, timeframe, notes
                  </p>
                </div>
                <div className="space-y-2">
                  <Label>Duplicate Handling</Label>
                  <Select
                    value={duplicateHandling}
                    onValueChange={(value: "skip" | "update" | "import-all") => setDuplicateHandling(value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="skip">Skip duplicates</SelectItem>
                      <SelectItem value="update">Update existing trades</SelectItem>
                      <SelectItem value="import-all">Import all (allow duplicates)</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    {duplicateHandling === "skip" && "Trades matching symbol, direction, entry date, entry price, and quantity will be skipped."}
                    {duplicateHandling === "update" && "Existing trades will be updated with new data from CSV."}
                    {duplicateHandling === "import-all" && "All trades will be imported, even if duplicates exist."}
                  </p>
                </div>
                <div className="flex justify-end space-x-2">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setImportTradesOpen(false)
                      setCsvFile(null)
                      setDuplicateHandling("skip")
                    }}
                  >
                    Cancel
                  </Button>
                  <Button onClick={handleImportTrades} disabled={!csvFile}>
                    Import
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </header>
  )
}
