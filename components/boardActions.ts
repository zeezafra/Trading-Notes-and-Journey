"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { SESSION_COOKIE, expectedToken, safeEqual } from "@/lib/auth";
import { BOARDS, loadSchema, type BoardKey } from "@/lib/boards";
import { call } from "@/lib/newTrade";
import config from "@/lib/notion-config.json";

type Result = { ok: true } | { ok: false; error: string };
const ID = /^[0-9a-f-]{32,36}$/i;

/** Saves one row of a checklist or journal: creates it when rowId is empty, otherwise updates it. */
export async function saveEntry(key: BoardKey, tradeId: string, rowId: string, data: FormData): Promise<Result> {
  const cookie = (await cookies()).get(SESSION_COOKIE)?.value ?? "";
  if (!safeEqual(cookie, await expectedToken())) return { ok: false, error: "Please sign in again." };
  const def = BOARDS[key];
  if (!def || (tradeId && !ID.test(tradeId)) || (rowId && !ID.test(rowId))) return { ok: false, error: "Invalid request." };
  if (!tradeId && def.back === null) return { ok: false, error: "Open a trade to add this." };

  try {
    // Only rows that belong to this trade can be changed.
    // (A checklist saved from the Checklists page has no trade; it only has to be in the checklists database.)
    let existing: { id: string }[] = [];
    if (tradeId) {
      const trade = await call(`/pages/${tradeId}`);
      if (trade.parent?.data_source_id !== config.tradeDataSource) return { ok: false, error: "Not a trade page." };
      existing = trade.properties[def.relation]?.relation ?? [];
      if (rowId && !existing.some((r) => r.id === rowId)) return { ok: false, error: "That entry isn't part of this trade." };
    } else if (rowId && (await call(`/pages/${rowId}`)).parent?.data_source_id !== def.source) {
      return { ok: false, error: "That entry isn't a checklist." };
    }

    const properties: Record<string, unknown> = {};
    for (const f of await loadSchema(key)) {
      const raw = String(data.get(`f:${f.name}`) ?? "").trim();
      if (f.type === "title") {
        if (!raw) return { ok: false, error: `${f.name} can't be empty.` };
        properties[f.name] = { title: [{ text: { content: raw.slice(0, 2000) } }] };
      } else if (f.type === "rich_text") {
        const chunks = raw.slice(0, 10000).match(/[\s\S]{1,2000}/g) ?? [];
        properties[f.name] = { rich_text: chunks.map((c) => ({ text: { content: c } })) };
      } else if (f.type === "checkbox") {
        properties[f.name] = { checkbox: data.has(`f:${f.name}`) };
      } else if (f.type === "select") {
        if (raw && !f.options.includes(raw)) return { ok: false, error: `Invalid ${f.name}.` };
        properties[f.name] = { select: raw ? { name: raw } : null };
      } else if (f.type === "number") {
        if (raw && Number.isNaN(Number(raw))) return { ok: false, error: `${f.name} must be a number.` };
        properties[f.name] = { number: raw ? Number(raw) : null };
      } else if (f.type === "date") {
        if (raw && !/^\d{4}-\d{2}-\d{2}$/.test(raw)) return { ok: false, error: `${f.name} must be a date.` };
        properties[f.name] = { date: raw ? { start: raw } : null };
      }
    }

    if (rowId) {
      await call(`/pages/${rowId}`, { properties }, "PATCH");
    } else {
      if (def.back && tradeId) properties[def.back] = { relation: [{ id: tradeId }] };
      const made = await call("/pages", { parent: { type: "data_source_id", data_source_id: def.source }, properties });
      if (!def.back) {
        // One-way relation: link the new entry from the trade page itself.
        await call(`/pages/${tradeId}`, { properties: { [def.relation]: { relation: [...existing.map((r) => ({ id: r.id })), { id: made.id }] } } }, "PATCH");
      }
    }
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (error) {
    console.error(error);
    return { ok: false, error: "Notion didn't save it. Make sure your connection can access this database." };
  }
}
