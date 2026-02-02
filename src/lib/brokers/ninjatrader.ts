import { BrokerIntegration, BrokerCredentials, BrokerTrade, BrokerAccountInfo } from './base'

export class NinjaTraderIntegration extends BrokerIntegration {
  private apiUrl: string
  private accessToken?: string

  constructor(credentials: BrokerCredentials) {
    super(credentials)
    // NinjaTrader API URL - typically broker-specific
    this.apiUrl = (credentials.apiUrl as string) || 'https://api.ninjatrader.com'
  }

  async connect(): Promise<boolean> {
    try {
      const apiKey = this.credentials.apiKey as string
      const apiSecret = this.credentials.apiSecret as string

      // NinjaTrader uses OAuth or API key authentication
      const response = await fetch(`${this.apiUrl}/oauth/token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          grant_type: 'client_credentials',
          client_id: apiKey,
          client_secret: apiSecret,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to authenticate with NinjaTrader')
      }

      const data = await response.json()
      this.accessToken = data.access_token
      return true
    } catch (error) {
      console.error('NinjaTrader connection error:', error)
      return false
    }
  }

  async disconnect(): Promise<void> {
    if (this.accessToken) {
      this.accessToken = undefined
    }
  }

  async getAccountInfo(): Promise<BrokerAccountInfo> {
    if (!this.accessToken) {
      await this.connect()
    }

    const accountId = this.credentials.accountId as string

    try {
      const response = await fetch(`${this.apiUrl}/accounts/${accountId}`, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
        },
      })

      const account = await response.json()

      return {
        accountId: account.id.toString(),
        accountNumber: account.accountNumber,
        balance: account.cashBalance,
        equity: account.equity,
        margin: account.marginUsed,
        currency: account.currency || 'USD',
      }
    } catch (error) {
      console.error('Error fetching NinjaTrader account info:', error)
      throw error
    }
  }

  async getTrades(startDate?: Date, endDate?: Date): Promise<BrokerTrade[]> {
    if (!this.accessToken) {
      await this.connect()
    }

    const accountId = this.credentials.accountId as string

    try {
      const params = new URLSearchParams({
        accountId: accountId,
      })

      if (startDate) {
        params.append('startDate', startDate.toISOString())
      }
      if (endDate) {
        params.append('endDate', endDate.toISOString())
      }

      const response = await fetch(`${this.apiUrl}/executions?${params}`, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
        },
      })

      const executions = await response.json()

      // Group executions into trades
      const tradesMap = new Map<string, BrokerTrade>()

      executions.forEach((execution: any) => {
        const tradeKey = `${execution.instrument}-${execution.orderId}`

        if (!tradesMap.has(tradeKey)) {
          tradesMap.set(tradeKey, {
            id: execution.id.toString(),
            symbol: execution.instrument,
            instrument: this.getInstrumentType(execution.instrument),
            direction: execution.side === 'Buy' ? 'Long' : 'Short',
            entryDate: new Date(execution.time),
            entryPrice: execution.price,
            quantity: execution.quantity,
            positionSize: execution.quantity * execution.price,
            commission: execution.commission || 0,
            fees: 0,
            pnl: execution.realizedPnl,
            pnlPercent: execution.realizedPnlPercent,
          })
        } else {
          const trade = tradesMap.get(tradeKey)!
          // Update exit if this is a closing execution
          if ((execution.side === 'Sell' && trade.direction === 'Long') ||
              (execution.side === 'Buy' && trade.direction === 'Short')) {
            trade.exitDate = new Date(execution.time)
            trade.exitPrice = execution.price
          }
        }
      })

      return Array.from(tradesMap.values())
    } catch (error) {
      console.error('Error fetching NinjaTrader trades:', error)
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

  private getInstrumentType(instrument: string): string {
    // NinjaTrader typically deals with Futures
    if (instrument.includes('ES') || instrument.includes('NQ') || instrument.includes('YM')) {
      return 'Futures'
    }
    return 'Futures'
  }
}

