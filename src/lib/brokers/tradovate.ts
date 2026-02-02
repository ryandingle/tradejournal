import { BrokerIntegration, BrokerCredentials, BrokerTrade, BrokerAccountInfo, SyncResult } from './base'

export class TradovateIntegration extends BrokerIntegration {
  private apiUrl = 'https://demo.tradovate.com/api/v1'
  private accessToken?: string

  async connect(): Promise<boolean> {
    try {
      const username = this.credentials.username as string
      const password = this.credentials.password as string
      const appId = this.credentials.appId as string
      const appSecret = this.credentials.appSecret as string

      // Authenticate and get access token
      const response = await fetch(`${this.apiUrl}/auth/accessTokenRequest`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: username,
          password: password,
          appId: appId,
          appSecret: appSecret,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to authenticate with Tradovate')
      }

      const data = await response.json()
      this.accessToken = data.accessToken
      return true
    } catch (error) {
      console.error('Tradovate connection error:', error)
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
        console.error('Error disconnecting from Tradovate:', error)
      }
      this.accessToken = undefined
    }
  }

  async getAccountInfo(): Promise<BrokerAccountInfo> {
    if (!this.accessToken) {
      await this.connect()
    }

    const accountId = this.credentials.accountId as string

    try {
      const response = await fetch(`${this.apiUrl}/account/list`, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
        },
      })

      const accounts = await response.json()
      const account = accounts.find((a: any) => a.id === parseInt(accountId))

      if (!account) {
        throw new Error('Account not found')
      }

      return {
        accountId: account.id.toString(),
        accountNumber: account.name,
        balance: account.balance,
        equity: account.equity,
        margin: account.margin,
        currency: account.currency,
      }
    } catch (error) {
      console.error('Error fetching Tradovate account info:', error)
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
        params.append('startTime', startDate.toISOString())
      }
      if (endDate) {
        params.append('endTime', endDate.toISOString())
      }

      const response = await fetch(`${this.apiUrl}/fill/list?${params}`, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
        },
      })

      const fills = await response.json()

      // Group fills into trades
      const tradesMap = new Map<string, BrokerTrade>()

      fills.forEach((fill: any) => {
        const tradeKey = `${fill.contractId}-${fill.orderId}`
        
        if (!tradesMap.has(tradeKey)) {
          tradesMap.set(tradeKey, {
            id: fill.id.toString(),
            symbol: fill.contractSymbol || fill.contractName,
            instrument: this.getInstrumentType(fill.contractName),
            direction: fill.side === 'Buy' ? 'Long' : 'Short',
            entryDate: new Date(fill.time),
            entryPrice: fill.price,
            quantity: Math.abs(fill.quantity),
            positionSize: Math.abs(fill.quantity * fill.price),
            commission: fill.fee || 0,
            fees: 0,
            pnl: fill.realizedPnl,
            pnlPercent: fill.realizedPnlPercent,
          })
        } else {
          const trade = tradesMap.get(tradeKey)!
          // Update exit if this is a closing fill
          if (fill.quantity < 0 && trade.direction === 'Long' || 
              fill.quantity > 0 && trade.direction === 'Short') {
            trade.exitDate = new Date(fill.time)
            trade.exitPrice = fill.price
          }
        }
      })

      return Array.from(tradesMap.values())
    } catch (error) {
      console.error('Error fetching Tradovate trades:', error)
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

  private getInstrumentType(contractName: string): string {
    if (contractName.includes('ES') || contractName.includes('NQ') || contractName.includes('YM')) {
      return 'Futures'
    }
    return 'Futures'
  }
}

