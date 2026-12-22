/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Block } from "./notion";
import { call } from "./newTrade";

/** Ids of the databases placed inside a page, at any depth. */
export function databaseIds(blocks: Block[]): string[] {
  return blocks.flatMap((b) => (b.type === "child_database" ? [b.id] : databaseIds(b.children ?? [])));
}

const text = (items: any[] = []) => items.map((t) => t.plain_text).join("");

export async function loadBoard(databaseId: string) {
  const db = await call(`/databases/${databaseId}`);
  const sourceId: string = db.data_sources[0].id;
  const props = Object.entries<any>((await call(`/data_sources/${sourceId}`)).properties);
  const titleName = props.find(([, p]) => p.type === "title")![0];
  const checks = props.filter(([, p]) => p.type === "checkbox").map(([n]) => n);
  const data = await call(`/data_sources/${sourceId}/query`, { page_size: 50 });
  const rows = await Promise.all(
    data.results.map(async (r: any) => ({
      id: r.id as string,
      title: text(r.properties[titleName].title) || "Untitled",
      checked: checks.map((n) => Boolean(r.properties[n].checkbox)),
      body: (await call(`/blocks/${r.id}/children?page_size=50`)).results
        .map((b: any) => ({ id: b.id as string, type: b.type as string, text: text(b[b.type]?.rich_text), editedAt: b.last_edited_time as string }))
        .filter((b: { text: string }) => b.text),
    })),
  );
  return { databaseId, sourceId, title: text(db.title), titleName, checks, rows };
}
