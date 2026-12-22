/* eslint-disable @typescript-eslint/no-explicit-any */
import { call } from "./newTrade";

// Your two related databases (their Notion ids), and how each connects to a Trade.
export const BOARDS = {
  checklists: { title: "Trade Checklists", relation: "Trade Checklists", source: "32970dfa-56c4-8008-a838-000bce695201", back: "Trade" },
  journal: { title: "Trade Journal", relation: "Trading Journal", source: "32970dfa-56c4-805d-996e-000b263fa0fb", back: null },
} as const;
export type BoardKey = keyof typeof BOARDS;

const EDITABLE = ["title", "rich_text", "checkbox", "select", "number", "date"];
export type Field = { name: string; type: string; options: string[]; value: string | boolean };

const text = (a: any[] = []) => a.map((t) => t.plain_text).join("");

export async function loadSchema(key: BoardKey) {
  const ds = await call(`/data_sources/${BOARDS[key].source}`);
  return Object.entries<any>(ds.properties)
    .filter(([, p]) => EDITABLE.includes(p.type))
    .map(([name, p]) => ({ name, type: p.type as string, options: ((p.select?.options ?? []) as { name: string }[]).map((o) => o.name) }));
}

function valueOf(p: any): string | boolean {
  switch (p?.type) {
    case "title": return text(p.title);
    case "rich_text": return text(p.rich_text);
    case "checkbox": return Boolean(p.checkbox);
    case "select": return p.select?.name ?? "";
    case "number": return p.number == null ? "" : String(p.number);
    case "date": return p.date?.start ?? "";
    default: return "";
  }
}

export async function loadBoard(key: BoardKey, tradePage: any) {
  const def = BOARDS[key];
  const schema = await loadSchema(key);
  const ids: string[] = (tradePage.properties?.[def.relation]?.relation ?? []).map((r: { id: string }) => r.id);
  const rows = await Promise.all(
    ids.map(async (id) => {
      const page = await call(`/pages/${id}`);
      return { id, fields: schema.map((f) => ({ ...f, value: valueOf(page.properties[f.name]) })) as Field[] };
    }),
  );
  return { key, title: def.title, fields: schema.map((f) => ({ ...f, value: f.type === "checkbox" ? false : "" })) as Field[], rows };
}

/** Every row of a database, newest first (used by the Checklists page). */
export async function loadAll(key: BoardKey) {
  const schema = await loadSchema(key);
  const data = await call(`/data_sources/${BOARDS[key].source}/query`, {
    page_size: 30,
    sorts: [{ timestamp: "created_time", direction: "descending" }],
  });
  const rows = (data.results as any[]).map((page) => ({
    id: page.id as string,
    fields: schema.map((f) => ({ ...f, value: valueOf(page.properties[f.name]) })) as Field[],
  }));
  return { schema, rows };
}

/** Totals across all journal entries, for the Account overview. */
export async function journalTotals() {
  let entries = 0, followed = 0, total = 0, worst: number | null = null, cursor: string | undefined;
  for (let i = 0; i < 5; i++) {
    const data = await call(`/data_sources/${BOARDS.journal.source}/query`, { page_size: 100, ...(cursor ? { start_cursor: cursor } : {}) });
    for (const r of data.results as any[]) {
      entries++;
      if (r.properties["Followed Rules"]?.checkbox) followed++;
      const pl = r.properties["Profit / Loss"]?.number;
      if (typeof pl === "number") { total += pl; if (pl < 0 && (worst === null || pl < worst)) worst = pl; }
    }
    if (!data.has_more) break;
    cursor = data.next_cursor;
  }
  return { entries, followedPct: entries ? Math.round((followed / entries) * 100) : null, total, worst };
}
