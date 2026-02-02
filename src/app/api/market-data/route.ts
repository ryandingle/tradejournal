import { NextRequest, NextResponse } from "next/server";

// Supported data providers
const DATA_PROVIDERS = {
  ALPHA_VANTAGE: "alpha_vantage",
  POLYGON: "polygon",
  YAHOO_FINANCE: "yahoo_finance",
  IEX_CLOUD: "iex_cloud",
} as const;

interface MarketDataPoint {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
}

/**
 * Fetch market data from Alpha Vantage (free tier available)
 */
async function fetchAlphaVantage(
  symbol: string,
  startDate: Date,
  endDate: Date,
  interval: string
): Promise<MarketDataPoint[]> {
  const apiKey = process.env.ALPHA_VANTAGE_API_KEY;
  if (!apiKey) {
    throw new Error("Alpha Vantage API key not configured");
  }

  // Map our intervals to Alpha Vantage intervals
  const intervalMap: Record<string, string> = {
    "1m": "1min",
    "5m": "5min",
    "15m": "15min",
    "30m": "30min",
    "1h": "60min",
    "1d": "daily",
  };

  const avInterval = intervalMap[interval] || "15min";
  const functionName =
    avInterval === "daily" ? "TIME_SERIES_DAILY" : "TIME_SERIES_INTRADAY";

  const url = `https://www.alphavantage.co/query?function=${functionName}&symbol=${symbol}&interval=${avInterval}&apikey=${apiKey}&outputsize=full`;

  try {
    const response = await fetch(url);
    const data = await response.json();

    if (data["Error Message"] || data["Note"]) {
      throw new Error(data["Error Message"] || "API rate limit or error");
    }

    const timeSeriesKey =
      avInterval === "daily"
        ? "Time Series (Daily)"
        : `Time Series (${avInterval})`;

    const timeSeries = data[timeSeriesKey];
    if (!timeSeries) {
      throw new Error("No time series data found");
    }

    const candles: MarketDataPoint[] = [];
    const startTime = startDate.getTime() / 1000;
    const endTime = endDate.getTime() / 1000;

    for (const [dateStr, values] of Object.entries(timeSeries)) {
      const timestamp = new Date(dateStr).getTime() / 1000;
      if (timestamp >= startTime && timestamp <= endTime) {
        const v = values as any;
        candles.push({
          time: timestamp,
          open: parseFloat(v["1. open"]),
          high: parseFloat(v["2. high"]),
          low: parseFloat(v["3. low"]),
          close: parseFloat(v["4. close"]),
          volume: parseFloat(v["5. volume"]),
        });
      }
    }

    return candles.sort((a, b) => a.time - b.time);
  } catch (error) {
    console.error("Alpha Vantage error:", error);
    throw error;
  }
}

/**
 * Fetch market data from Polygon.io (requires API key)
 */
async function fetchPolygon(
  symbol: string,
  startDate: Date,
  endDate: Date,
  interval: string
): Promise<MarketDataPoint[]> {
  const apiKey = process.env.POLYGON_API_KEY;
  if (!apiKey) {
    throw new Error("Polygon API key not configured");
  }

  const intervalMap: Record<string, string> = {
    "1m": "minute",
    "5m": "minute",
    "15m": "minute",
    "30m": "minute",
    "1h": "hour",
    "1d": "day",
  };

  const multiplier =
    interval === "1m"
      ? 1
      : interval === "5m"
      ? 5
      : interval === "15m"
      ? 15
      : interval === "30m"
      ? 30
      : 1;
  const timespan = intervalMap[interval] || "minute";

  const startStr = startDate.toISOString().split("T")[0];
  const endStr = endDate.toISOString().split("T")[0];

  const url = `https://api.polygon.io/v2/aggs/ticker/${symbol}/range/${multiplier}/${timespan}/${startStr}/${endStr}?adjusted=true&sort=asc&apikey=${apiKey}`;

  try {
    const response = await fetch(url);
    const data = await response.json();

    if (data.status !== "OK") {
      throw new Error(data.error || "Polygon API error");
    }

    return (data.results || []).map((bar: any) => ({
      time: bar.t / 1000, // Convert milliseconds to seconds
      open: bar.o,
      high: bar.h,
      low: bar.l,
      close: bar.c,
      volume: bar.v,
    }));
  } catch (error) {
    console.error("Polygon error:", error);
    throw error;
  }
}

/**
 * Fetch market data from Yahoo Finance (free, no API key needed)
 */
async function fetchYahooFinance(
  symbol: string,
  startDate: Date,
  endDate: Date,
  interval: string
): Promise<MarketDataPoint[]> {
  // Yahoo Finance uses different interval formats
  const intervalMap: Record<string, string> = {
    "1m": "1m",
    "5m": "5m",
    "15m": "15m",
    "30m": "30m",
    "1h": "1h",
    "1d": "1d",
  };

  const period1 = Math.floor(startDate.getTime() / 1000);
  const period2 = Math.floor(endDate.getTime() / 1000);
  const yfInterval = intervalMap[interval] || "15m";

  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${symbol}?period1=${period1}&period2=${period2}&interval=${yfInterval}`;

  try {
    const response = await fetch(url);
    const data = await response.json();

    if (!data.chart || !data.chart.result || data.chart.result.length === 0) {
      throw new Error("No data from Yahoo Finance");
    }

    const result = data.chart.result[0];
    const timestamps = result.timestamp || [];
    const quotes = result.indicators?.quote?.[0];

    if (!quotes) {
      throw new Error("No quote data available");
    }

    const candles: MarketDataPoint[] = [];
    for (let i = 0; i < timestamps.length; i++) {
      if (
        quotes.open[i] &&
        quotes.high[i] &&
        quotes.low[i] &&
        quotes.close[i]
      ) {
        candles.push({
          time: timestamps[i],
          open: quotes.open[i],
          high: quotes.high[i],
          low: quotes.low[i],
          close: quotes.close[i],
          volume: quotes.volume[i],
        });
      }
    }

    return candles;
  } catch (error) {
    console.error("Yahoo Finance error:", error);
    throw error;
  }
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const symbol = searchParams.get("symbol");
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    const interval = searchParams.get("interval") || "15m";
    const provider = searchParams.get("provider") || "yahoo_finance"; // Default to Yahoo Finance (free)

    if (!symbol || !startDate || !endDate) {
      return NextResponse.json(
        { error: "Symbol, startDate, and endDate are required" },
        { status: 400 }
      );
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    let candles: MarketDataPoint[] = [];

    try {
      switch (provider) {
        case DATA_PROVIDERS.ALPHA_VANTAGE:
          candles = await fetchAlphaVantage(symbol, start, end, interval);
          break;
        case DATA_PROVIDERS.POLYGON:
          candles = await fetchPolygon(symbol, start, end, interval);
          break;
        case DATA_PROVIDERS.YAHOO_FINANCE:
        default:
          candles = await fetchYahooFinance(symbol, start, end, interval);
          break;
      }

      return NextResponse.json({
        success: true,
        data: candles,
        provider,
        count: candles.length,
      });
    } catch (error: any) {
      // If API fails, return empty array (component will use generated data as fallback)
      console.error(`Error fetching from ${provider}:`, error.message);
      return NextResponse.json({
        success: false,
        error: error.message,
        data: [],
        provider,
      });
    }
  } catch (error: any) {
    console.error("Market data API error:", error);
    return NextResponse.json(
      { error: "Failed to fetch market data", details: error.message },
      { status: 500 }
    );
  }
}
