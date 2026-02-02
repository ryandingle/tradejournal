import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount)
}

export function formatPercent(value: number): string {
  return `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`
}

export function formatDate(date: Date | string): string {
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export function formatDateTime(date: Date | string): string {
  return new Date(date).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export type TradeType = 'Scalp' | 'Day Trade' | 'Swing' | 'Position'

export interface TradeDuration {
  durationMs: number
  durationHours: number
  durationDays: number
  tradeType: TradeType
  formatted: string
}

export function calculateTradeDuration(entryDate: Date | string, exitDate: Date | string | null): TradeDuration | null {
  if (!exitDate) return null

  const entry = new Date(entryDate)
  const exit = new Date(exitDate)
  const durationMs = exit.getTime() - entry.getTime()
  const durationHours = durationMs / (1000 * 60 * 60)
  const durationDays = durationHours / 24

  let tradeType: TradeType
  let formatted: string

  if (durationHours < 1) {
    // Less than 1 hour - Scalp
    const minutes = Math.floor(durationMs / (1000 * 60))
    tradeType = 'Scalp'
    formatted = `${minutes} min`
  } else if (durationHours < 4) {
    // 1-4 hours - Scalp/Day Trade
    tradeType = 'Scalp'
    formatted = `${durationHours.toFixed(1)} hrs`
  } else if (durationDays < 1) {
    // Same day but > 4 hours - Day Trade
    tradeType = 'Day Trade'
    formatted = `${durationHours.toFixed(1)} hrs`
  } else if (durationDays < 5) {
    // 1-5 days - Swing Trade
    tradeType = 'Swing'
    formatted = `${durationDays.toFixed(1)} days`
  } else {
    // > 5 days - Position Trade
    tradeType = 'Position'
    formatted = `${durationDays.toFixed(1)} days`
  }

  return {
    durationMs,
    durationHours,
    durationDays,
    tradeType,
    formatted,
  }
}

