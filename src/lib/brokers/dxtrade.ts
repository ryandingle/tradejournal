import { BrokerIntegration, BrokerCredentials, BrokerTrade, BrokerAccountInfo } from './base'

export class DXTradeIntegration extends BrokerIntegration {
  private apiUrl = 'https://api.dxtrade.com/api'
  private sessionToken?: string

  async connect(): Promise<boolean> {
    try {
      const username = this.credentials.username as string
      const password = this.credentials.password as string
      const server = this.credentials.server as string || 'demo'

      const response = await fetch(`${this.apiUrl}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username,
          password,
          server,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to authenticate with DXTrade')
      }

      const data = await response.json()
      this.sessionToken = data.token
      return true
    } catch (error) {
      console.error('DXTrade connection error:', error)
      return false
    }
  }

  async disconnect(): Promise<void> {
    if (this.sessionToken) {
      try {
        await fetch(`${this.apiUrl}/auth/logout`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${this.sessionToken}`,
          },
        })
      } catch (error) {
        console.error('Error disconnecting from DXTrade:', error)
      }
      this.sessionToken = undefined
    }
  }

  async getAccountInfo(): Promise<BrokerAccountInfo> {
    if (!this.sessionToken) {
      await this.connect()
    }

    const accountId = this.credentials.accountId as string

    try {
      const response = await fetch(`${this.apiUrl}/accounts/${accountId}`, {
        headers: {
          'Authorization': `Bearer ${this.sessionToken}`,
        },
      })

      const account = await response.json()

      return {
        accountId: account.id.toString(),
        accountNumber: account.number,
        balance: account.balance,
        equity: account.equity,
        margin: account.margin,
        currency: account.currency,
      }
    } catch (error) {
      console.error('Error fetching DXTrade account info:', error)
      throw error
    }
  }

  async getTrades(startDate?: Date, endDate?: Date): Promise<BrokerTrade[]> {
    if (!this.sessionToken) {
      await this.connect()
    }

    const accountId = this.credentials.accountId as string

    try {
      const params = new URLSearchParams({
        accountId: accountId,
      })

      if (startDate) {
        params.append('from', startDate.toISOString())
      }
      if (endDate) {
        params.append('to', endDate.toISOString())
      }

      const response = await fetch(`${this.apiUrl}/trades?${params}`, {
        headers: {
          'Authorization': `Bearer ${this.sessionToken}`,
        },
      })

      const trades = await response.json()

      return trades.map((trade: any) => ({
        id: trade.id.toString(),
        symbol: trade.symbol,
        instrument: this.getInstrumentType(trade.symbol),
        direction: trade.type === 'BUY' ? 'Long' : 'Short',
        entryDate: new Date(trade.openTime),
        exitDate: trade.closeTime ? new Date(trade.closeTime) : undefined,
        entryPrice: trade.openPrice,
        exitPrice: trade.closePrice,
        quantity: trade.volume,
        positionSize: trade.volume * trade.openPrice,
        stopLoss: trade.stopLoss,
        takeProfit: trade.takeProfit,
        commission: trade.commission || 0,
        fees: trade.swap || 0,
        pnl: trade.profit,
        pnlPercent: trade.profitPercent,
        notes: trade.comment,
      }))
    } catch (error) {
      console.error('Error fetching DXTrade trades:', error)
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
    // DXTrade typically deals with Forex
    if (symbol.includes('/')) {
      return 'Forex'
    }
    return 'Forex'
  }
}

