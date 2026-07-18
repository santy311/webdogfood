/**
 * Deterministic mock market data for the superFinance UI.
 * Generated with a seeded PRNG at module scope so server and client
 * render identical markup (no hydration mismatch).
 */

const seededRandom = (seed: number) => {
  let state = seed;
  return () => {
    state = (state * 9301 + 49297) % 233280;
    return state / 233280;
  };
};

const genSeries = (seed: number, count: number, start: number, drift: number, vol: number) => {
  const rand = seededRandom(seed);
  const series: number[] = [start];
  for (let i = 1; i < count; i += 1) {
    const prev = series[i - 1];
    series.push(Math.max(1, prev + drift + (rand() - 0.5) * vol));
  }
  return series;
};

const genSpark = (seed: number, up: boolean) =>
  genSeries(seed, 20, 50, up ? 0.9 : -0.9, 8);

export type TimeRange = "1W" | "1M" | "1Y";

export const INDEX_SERIES: Record<TimeRange, { points: number[]; labels: string[] }> = {
  "1W": {
    points: genSeries(11, 7 * 4, 5580, 3, 40),
    labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  },
  "1M": {
    points: genSeries(23, 30, 5410, 8, 65),
    labels: ["Jun 3", "Jun 10", "Jun 17", "Jun 24", "Jul 1"],
  },
  "1Y": {
    points: genSeries(47, 52, 4620, 21, 130),
    labels: ["Jul", "Oct", "Jan", "Apr", "Jul"],
  },
};

export const PORTFOLIO_SERIES: Record<TimeRange, { points: number[]; labels: string[] }> = {
  "1W": {
    points: genSeries(31, 7 * 4, 12180, 10, 90),
    labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  },
  "1M": {
    points: genSeries(59, 30, 11650, 27, 140),
    labels: ["Jun 3", "Jun 10", "Jun 17", "Jun 24", "Jul 1"],
  },
  "1Y": {
    points: genSeries(73, 52, 8400, 78, 260),
    labels: ["Jul", "Oct", "Jan", "Apr", "Jul"],
  },
};

export type MarketRow = {
  symbol: string;
  name: string;
  price: string;
  change: string;
  up: boolean;
  spark: number[];
};

export const STOCKS: MarketRow[] = [
  { symbol: "AAPL", name: "Apple Inc.", price: "$189.42", change: "+1.2%", up: true, spark: genSpark(101, true) },
  { symbol: "NVDA", name: "NVIDIA Corp.", price: "$875.30", change: "+3.1%", up: true, spark: genSpark(102, true) },
  { symbol: "TSLA", name: "Tesla Inc.", price: "$242.18", change: "-0.8%", up: false, spark: genSpark(103, false) },
  { symbol: "AMZN", name: "Amazon.com", price: "$186.51", change: "+0.6%", up: true, spark: genSpark(104, true) },
  { symbol: "MSFT", name: "Microsoft", price: "$447.94", change: "+0.9%", up: true, spark: genSpark(105, true) },
];

export const CRYPTOS: MarketRow[] = [
  { symbol: "BTC", name: "Bitcoin", price: "$67,240.00", change: "+2.4%", up: true, spark: genSpark(201, true) },
  { symbol: "ETH", name: "Ethereum", price: "$3,510.80", change: "-1.1%", up: false, spark: genSpark(202, false) },
  { symbol: "SOL", name: "Solana", price: "$142.65", change: "+5.6%", up: true, spark: genSpark(203, true) },
  { symbol: "JUP", name: "Jupiter", price: "$0.86", change: "+1.9%", up: true, spark: genSpark(204, true) },
  { symbol: "BONK", name: "Bonk", price: "$0.000031", change: "-3.4%", up: false, spark: genSpark(205, false) },
];

export const TOP_MOVERS = [
  { symbol: "SOL", name: "Solana", change: "+5.6%", up: true },
  { symbol: "NVDA", name: "NVIDIA Corp.", change: "+3.1%", up: true },
  { symbol: "BONK", name: "Bonk", change: "-3.4%", up: false },
  { symbol: "BTC", name: "Bitcoin", change: "+2.4%", up: true },
  { symbol: "COIN", name: "Coinbase", change: "+2.2%", up: true },
  { symbol: "ETH", name: "Ethereum", change: "-1.1%", up: false },
] as const;

export type Holding = {
  symbol: string;
  name: string;
  quantity: string;
  value: string;
  change: string;
  up: boolean;
  spark: number[];
};

export const HOLDINGS: Holding[] = [
  { symbol: "SOL", name: "Solana", quantity: "32.5 SOL", value: "$4,636.13", change: "+5.6%", up: true, spark: genSpark(301, true) },
  { symbol: "BTC", name: "Bitcoin", quantity: "0.052 BTC", value: "$3,496.48", change: "+2.4%", up: true, spark: genSpark(302, true) },
  { symbol: "AAPL", name: "Apple Inc.", quantity: "12 shares", value: "$2,273.04", change: "+1.2%", up: true, spark: genSpark(303, true) },
  { symbol: "ETH", name: "Ethereum", quantity: "0.42 ETH", value: "$1,474.54", change: "-1.1%", up: false, spark: genSpark(304, false) },
];

/**
 * Categorical palette validated with the dataviz six-checks validator
 * (light surface #ffffff): CVD ΔE 28.3. Sky/amber sit below 3:1 contrast,
 * so the allocation bar always renders visible labels for every segment.
 */
export const ALLOCATION = [
  { label: "Stocks", value: 38, color: "#6366f1" },
  { label: "Crypto", value: 47, color: "#0ea5e9" },
  { label: "Cash", value: 15, color: "#f59e0b" },
] as const;

export const ACTIVITY = [
  { action: "Bought", detail: "5.0 SOL", amount: "-$713.25", date: "Jul 2, 2026", buy: true },
  { action: "Sold", detail: "0.01 BTC", amount: "+$672.40", date: "Jun 30, 2026", buy: false },
  { action: "Bought", detail: "2 AAPL", amount: "-$378.84", date: "Jun 27, 2026", buy: true },
  { action: "Deposit", detail: "Bank transfer", amount: "+$1,500.00", date: "Jun 25, 2026", buy: false },
  { action: "Bought", detail: "0.12 ETH", amount: "-$421.30", date: "Jun 24, 2026", buy: true },
] as const;
