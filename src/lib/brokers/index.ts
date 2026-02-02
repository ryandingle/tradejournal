import { BrokerIntegration, BrokerCredentials } from './base'
import { TradovateIntegration } from './tradovate'
import { DXTradeIntegration } from './dxtrade'
import { MetaTrader5Integration } from './metatrader5'
import { NinjaTraderIntegration } from './ninjatrader'
import { CTraderIntegration } from './ctrader'

export type BrokerType = 'tradovate' | 'dxtrade' | 'metatrader5' | 'ninjatrader' | 'ctrader'

export function createBrokerIntegration(
  broker: BrokerType,
  credentials: BrokerCredentials
): BrokerIntegration {
  switch (broker) {
    case 'tradovate':
      return new TradovateIntegration(credentials)
    case 'dxtrade':
      return new DXTradeIntegration(credentials)
    case 'metatrader5':
      return new MetaTrader5Integration(credentials)
    case 'ninjatrader':
      return new NinjaTraderIntegration(credentials)
    case 'ctrader':
      return new CTraderIntegration(credentials)
    default:
      throw new Error(`Unsupported broker: ${broker}`)
  }
}

export {
  TradovateIntegration,
  DXTradeIntegration,
  MetaTrader5Integration,
  NinjaTraderIntegration,
  CTraderIntegration,
}

