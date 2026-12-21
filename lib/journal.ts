import type { Trade } from "./notion";

export type TradeStats = {
  scored: number; // trades with a Result
  wins: number;
  losses: number;
  breakeven: number;
  unscored: number; // no Result yet, so they are not counted in any rate
  winRate: number | null; // wins / scored, as a whole percent
};

export function tradeStats(trades: Trade[]): TradeStats {
  const wins = trades.filter((t) => t.result === "Win").length;
  const losses = trades.filter((t) => t.result === "Loss").length;
  const breakeven = trades.filter((t) => t.result === "Breakeven").length;
  const scored = wins + losses + breakeven;
  return {
    scored,
    wins,
    losses,
    breakeven,
    unscored: trades.length - scored,
    winRate: scored ? Math.round((wins / scored) * 100) : null,
  };
}

/** Newest first; trades without a date go last. */
export function sortTrades(trades: Trade[]): Trade[] {
  return [...trades].sort((a, b) => {
    if (a.date && b.date) return b.date.localeCompare(a.date);
    if (a.date) return -1;
    if (b.date) return 1;
    return 0;
  });
}
