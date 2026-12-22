import type { Metadata } from "next";
import Link from "next/link";
import AccountOverview from "@/components/AccountOverview";
import SyncError from "@/components/SyncError";
import { sortTrades, tradeStats } from "@/lib/journal";
import { formatDate } from "@/lib/lessons";
import { getTrades, type Trade } from "@/lib/notion";

export const metadata: Metadata = { title: "Journal" };
export const dynamic = "force-dynamic";

const TRADE_HINT =
  "The connection can't see your Trade database. In Notion, open the Trade page (Second Brain, then Database, then Trade), choose •••, then Connections, and add your connection.";

export default async function JournalPage({ searchParams }: { searchParams: Promise<{ mode?: string }> }) {
  const { mode } = await searchParams;

  let all: Trade[];
  try {
    all = await getTrades();
  } catch (error) {
    return <SyncError error={error} notFoundHint={TRADE_HINT} />;
  }

  const active = mode === "Real" || mode === "Demo" ? mode : null;
  const trades = sortTrades(active ? all.filter((t) => t.mode === active) : all);
  const stats = tradeStats(trades);

  const modeLink = (value: string | null, label: string) => (
    <li>
      <Link href={value ? `/journal?mode=${value}` : "/journal"} aria-current={active === value ? "true" : undefined}>
        {label}
      </Link>
    </li>
  );

  return (
    <div className="prose wide">
      <h1>Journal</h1>
      <p><Link href="/journal/new">+ New trade</Link></p>
      <p className="lead">
        {all.length ? `${all.length} ${all.length === 1 ? "entry" : "entries"} in your Trade database.` : "Your trade log."}
      </p>

      {all.length ? <AccountOverview trades={all} /> : null}

      {all.length ? (
        <ul className="inline-links" aria-label="Filter by account type">
          {modeLink(null, "All")}
          {modeLink("Real", "Real")}
          {modeLink("Demo", "Demo")}
        </ul>
      ) : null}

      {stats.scored ? (
        <dl className="stats">
          <div><dt>Win rate</dt><dd>{stats.winRate}%</dd></div>
          <div><dt>Wins</dt><dd>{stats.wins}</dd></div>
          <div><dt>Losses</dt><dd>{stats.losses}</dd></div>
          <div><dt>Breakeven</dt><dd>{stats.breakeven}</dd></div>
        </dl>
      ) : null}
      {stats.scored ? (
        <p className="note">
          Win rate is wins divided by all trades with a Result, so breakeven trades count as not winning.
          {stats.unscored ? ` ${stats.unscored} ${stats.unscored === 1 ? "entry has" : "entries have"} no Result yet and ${stats.unscored === 1 ? "isn't" : "aren't"} counted.` : ""}
        </p>
      ) : null}

      {trades.length ? (
        <ul className="ledger" style={{ marginTop: "2rem" }}>
          {trades.map((t) => (
            <li key={t.id}>
              <Link href={`/journal/${t.id}`}>
                <span className="n">{t.date ? formatDate(t.date) : "No date"}</span>
                <span className="t">
                  {t.name}
                  <span className="sub">
                    {t.result ?? "No result yet"}
                    {t.mode ? `, ${t.mode}` : ""}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="note">
          {all.length ? "No entries for this filter." : "No trades logged yet. Entries appear here as soon as you add them to the Trade database in Notion."}
        </p>
      )}
    </div>
  );
}
