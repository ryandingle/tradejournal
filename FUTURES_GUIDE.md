# Understanding Quantity vs Position Size for Futures

## Quick Explanation

When trading futures, it's important to understand the difference between **Quantity** and **Position Size**:

### Quantity
- **Definition**: The number of futures contracts
- **Example**: 2 contracts, 5 contracts, 10 contracts
- **For ES (E-mini S&P 500)**: If you buy 2 contracts, Quantity = 2

### Position Size
- **Definition**: The total notional value (dollar value) of your position
- **Calculation**: Number of Contracts × Contract Multiplier × Price
- **For ES (E-mini S&P 500)**: 
  - Contract Multiplier = $50 per point
  - If ES is trading at 4000 and you buy 2 contracts:
  - Position Size = 2 contracts × $50 × 4000 = **$400,000**

## Examples by Instrument

### E-mini S&P 500 (ES)
- **Contract Multiplier**: $50 per point
- **Quantity**: 2 contracts
- **Price**: 4000
- **Position Size**: 2 × $50 × 4000 = **$400,000**

### E-mini NASDAQ (NQ)
- **Contract Multiplier**: $20 per point
- **Quantity**: 3 contracts
- **Price**: 12000
- **Position Size**: 3 × $20 × 12000 = **$720,000**

### Crude Oil (CL)
- **Contract Multiplier**: $1,000 per point (1,000 barrels × $1/barrel)
- **Quantity**: 1 contract
- **Price**: $75
- **Position Size**: 1 × $1,000 × 75 = **$75,000**

### Gold (GC)
- **Contract Multiplier**: $100 per point (100 troy ounces × $1/ounce)
- **Quantity**: 2 contracts
- **Price**: $2000
- **Position Size**: 2 × $100 × 2000 = **$400,000**

## Why This Matters

1. **Risk Management**: Position size helps you understand your total exposure
2. **Margin Requirements**: Brokers require margin based on position size
3. **P&L Calculation**: Your profit/loss is calculated based on the contract multiplier and price movement

## Common Contract Multipliers

| Symbol | Name | Multiplier |
|--------|------|------------|
| ES | E-mini S&P 500 | $50 per point |
| NQ | E-mini NASDAQ | $20 per point |
| YM | E-mini Dow | $5 per point |
| CL | Crude Oil | $1,000 per point |
| GC | Gold | $100 per point |
| SI | Silver | $5,000 per point |
| ZB | 30-Year Treasury Bond | $1,000 per point |
| ZN | 10-Year Treasury Note | $1,000 per point |

## In the Trade Journal

When entering a futures trade:

1. **Quantity**: Enter the number of contracts (e.g., 2)
2. **Position Size**: Enter the total notional value
   - You can calculate this manually, or
   - The system will auto-calculate if you provide entry price and quantity

## Auto-Calculation

The trade journal can automatically calculate position size if you provide:
- Entry Price
- Quantity
- Contract Multiplier (if known)

For now, you'll need to calculate position size manually using the formula:
**Position Size = Quantity × Contract Multiplier × Entry Price**

