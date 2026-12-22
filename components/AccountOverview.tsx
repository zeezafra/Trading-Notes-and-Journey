import { journalTotals } from "@/lib/boards";
import { tradeStats } from "@/lib/journal";
import type { Trade } from "@/lib/notion";

export default async function AccountOverview({ trades }: { trades: Trade[] }) {
  const stats = tradeStats(trades);
  const totals = await journalTotals().catch(() => null); // the overview still shows trade numbers if the journal can't be read
  const money = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 2 });

  return (
    <section aria-labelledby="overview">
      <h2 id="overview">Account overview</h2>
      <dl className="stats">
        <div><dt>Win rate</dt><dd>{stats.scored ? `${stats.winRate}%` : "—"}</dd></div>
        <div><dt>Total trades</dt><dd>{trades.length}</dd></div>
        <div><dt>Rules followed</dt><dd>{totals?.followedPct == null ? "—" : `${totals.followedPct}%`}</dd></div>
        <div><dt>Worst loss</dt><dd>{totals?.worst == null ? "—" : money(totals.worst)}</dd></div>
        <div><dt>Total profit / loss</dt><dd>{totals && totals.entries ? money(totals.total) : "—"}</dd></div>
      </dl>
      <p className="note">
        Trades are all accounts, Demo and Real. Rules followed, worst loss and total come from your Trading Journal entries.
        {totals ? "" : " The Trading Journal couldn’t be read, so those show a dash."}
      </p>
    </section>
  );
}
