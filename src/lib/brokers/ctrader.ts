import { BrokerIntegration, BrokerCredentials, BrokerTrade, BrokerAccountInfo } from './base'

export class CTraderIntegration extends BrokerIntegration {
  private apiUrl: string
  private accessToken?: string

  constructor(credentials: BrokerCredentials) {
    super(credentials)
    // cTrader API URL - broker-specific
    this.apiUrl = (credentials.apiUrl as string) || 'https://openapi.ctrader.com'
  }

  async connect(): Promise<boolean> {
    try {
      const clientId = this.credentials.clientId as string
      const clientSecret = this.credentials.clientSecret as string

      // cTrader uses OAuth2
      const response = await fetch(`${this.apiUrl}/oauth/token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          grant_type: 'client_credentials',
          client_id: clientId,
          client_secret: clientSecret,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to authenticate with cTrader')
      }

      const data = await response.json()
      this.accessToken = data.access_token
      return true
    } catch (error) {
      console.error('cTrader connection error:', error)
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
        accountId: account.accountId.toString(),
        accountNumber: account.accountNumber,
        balance: account.balance,
        equity: account.equity,
        margin: account.margin,
        currency: account.currency,
      }
    } catch (error) {
      console.error('Error fetching cTrader account info:', error)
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
        params.append('from', startDate.toISOString())
      }
      if (endDate) {
        params.append('to', endDate.toISOString())
      }

      const response = await fetch(`${this.apiUrl}/positions?${params}`, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
        },
      })

      const positions = await response.json()

      return positions.map((position: any) => ({
        id: position.positionId.toString(),
        symbol: position.symbolName,
        instrument: this.getInstrumentType(position.symbolName),
        direction: position.tradeSide === 'BUY' ? 'Long' : 'Short',
        entryDate: new Date(position.openTime),
        exitDate: position.closeTime ? new Date(position.closeTime) : undefined,
        entryPrice: position.openPrice,
        exitPrice: position.closePrice,
        quantity: position.volume,
        positionSize: position.volume * position.openPrice,
        stopLoss: position.stopLoss,
        takeProfit: position.takeProfit,
        commission: position.commission || 0,
        fees: position.swap || 0,
        pnl: position.profit,
        pnlPercent: position.profitPercent,
        notes: position.comment,
      }))
    } catch (error) {
      console.error('Error fetching cTrader trades:', error)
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
    // cTrader typically deals with Forex and CFDs
    if (symbol.includes('/') || symbol.length === 6) {
      return 'Forex'
    }
    return 'Forex'
  }
}

