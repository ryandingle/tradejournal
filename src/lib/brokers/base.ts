export interface BrokerCredentials {
  [key: string]: string | number | boolean
}

export interface BrokerTrade {
  id: string
  symbol: string
  instrument: string
  direction: 'Long' | 'Short'
  entryDate: Date
  exitDate?: Date
  entryPrice: number
  exitPrice?: number
  quantity: number
  positionSize: number
  stopLoss?: number
  takeProfit?: number
  commission: number
  fees: number
  pnl?: number
  pnlPercent?: number
  strategy?: string
  setup?: string
  timeframe?: string
  notes?: string
}

export interface BrokerAccountInfo {
  accountId: string
  accountNumber?: string
  balance?: number
  equity?: number
  margin?: number
  currency?: string
}

export interface SyncResult {
  success: boolean
  tradesImported: number
  tradesUpdated: number
  errors: string[]
}

export abstract class BrokerIntegration {
  protected credentials: BrokerCredentials

  constructor(credentials: BrokerCredentials) {
    this.credentials = credentials
  }

  abstract connect(): Promise<boolean>
  abstract disconnect(): Promise<void>
  abstract getAccountInfo(): Promise<BrokerAccountInfo>
  abstract getTrades(startDate?: Date, endDate?: Date): Promise<BrokerTrade[]>
  abstract testConnection(): Promise<boolean>

  protected normalizeTrade(brokerTrade: any): BrokerTrade {
    // Base normalization - can be overridden by specific brokers
    return brokerTrade
  }
}

