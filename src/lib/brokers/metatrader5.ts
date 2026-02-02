import { BrokerIntegration, BrokerCredentials, BrokerTrade, BrokerAccountInfo } from './base'

export class MetaTrader5Integration extends BrokerIntegration {
  private apiUrl: string
  private accessToken?: string

  constructor(credentials: BrokerCredentials) {
    super(credentials)
    // MT5 API URL from credentials or default
    this.apiUrl = (credentials.apiUrl as string) || 'https://api.metatrader5.com'
  }

  async connect(): Promise<boolean> {
    try {
      const login = this.credentials.login as string
      const password = this.credentials.password as string
      const server = this.credentials.server as string

      // MT5 typically uses MQL5 REST API or custom broker API
      // This is a generic implementation - actual implementation depends on broker's API
      const response = await fetch(`${this.apiUrl}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          login,
          password,
          server,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to authenticate with MetaTrader 5')
      }

      const data = await response.json()
      this.accessToken = data.token || data.accessToken
      return true
    } catch (error) {
      console.error('MetaTrader 5 connection error:', error)
      // For MT5, we might need to use MQL5 bridge or broker-specific API
      // This is a placeholder implementation
      return false
    }
  }

  async disconnect(): Promise<void> {
    if (this.accessToken) {
      try {
        await fetch(`${this.apiUrl}/auth/logout`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${this.accessToken}`,
          },
        })
      } catch (error) {
        console.error('Error disconnecting from MetaTrader 5:', error)
      }
      this.accessToken = undefined
    }
  }

  async getAccountInfo(): Promise<BrokerAccountInfo> {
    if (!this.accessToken) {
      await this.connect()
    }

    try {
      const response = await fetch(`${this.apiUrl}/account/info`, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
        },
      })

      const account = await response.json()

      return {
        accountId: account.login.toString(),
        accountNumber: account.login.toString(),
        balance: account.balance,
        equity: account.equity,
        margin: account.margin,
        currency: account.currency,
      }
    } catch (error) {
      console.error('Error fetching MetaTrader 5 account info:', error)
      throw error
    }
  }

  async getTrades(startDate?: Date, endDate?: Date): Promise<BrokerTrade[]> {
    if (!this.accessToken) {
      await this.connect()
    }

    try {
      const params = new URLSearchParams()
      if (startDate) {
        params.append('from', startDate.toISOString())
      }
      if (endDate) {
        params.append('to', endDate.toISOString())
      }

      const response = await fetch(`${this.apiUrl}/history/deals?${params}`, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
        },
      })

      const deals = await response.json()

      // Group deals into trades (MT5 deals are individual transactions)
      const tradesMap = new Map<number, BrokerTrade>()

      deals.forEach((deal: any) => {
        const positionId = deal.position_id || deal.order

        if (!tradesMap.has(positionId)) {
          tradesMap.set(positionId, {
            id: deal.ticket.toString(),
            symbol: deal.symbol,
            instrument: this.getInstrumentType(deal.symbol),
            direction: (deal.type === 0 || deal.type === 'Buy') ? 'Long' : 'Short',
            entryDate: new Date(deal.time * 1000),
            entryPrice: deal.price,
            quantity: deal.volume,
            positionSize: deal.volume * deal.price,
            commission: deal.commission || 0,
            fees: deal.swap || 0,
            pnl: deal.profit,
            notes: deal.comment,
          })
        } else {
          const trade = tradesMap.get(positionId)!
          // Update exit if this is a closing deal
          if (deal.entry === 1) { // 1 = out, 0 = in
            trade.exitDate = new Date(deal.time * 1000)
            trade.exitPrice = deal.price
          }
        }
      })

      return Array.from(tradesMap.values())
    } catch (error) {
      console.error('Error fetching MetaTrader 5 trades:', error)
      throw error
    }
  }

  async testConnection(): Promise<boolean> {
    try {
      await this.connect()
      await this.getAccountInfo()
      return true
    } catch (error) {
      return false
    }
  }

  private getInstrumentType(symbol: string): string {
    // MT5 typically deals with Forex
    if (symbol.includes('/') || symbol.length === 6) {
      return 'Forex'
    }
    return 'Forex'
  }
}

