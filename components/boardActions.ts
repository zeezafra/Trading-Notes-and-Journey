"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { SESSION_COOKIE, expectedToken, safeEqual } from "@/lib/auth";
import { loadBoard } from "@/lib/boards";
import { call } from "@/lib/newTrade";

async function signedIn() {
  const cookie = (await cookies()).get(SESSION_COOKIE)?.value ?? "";
  if (!safeEqual(cookie, await expectedToken())) throw new Error("Please sign in again.");
}

export async function toggleCheck(databaseId: string, rowId: string, name: string, value: boolean) {
  await signedIn();
  const board = await loadBoard(databaseId);
  if (!board.checks.includes(name) || !board.rows.some((r) => r.id === rowId)) return;
  await call(`/pages/${rowId}`, { properties: { [name]: { checkbox: value } } }, "PATCH");
  revalidatePath("/", "layout");
}

export async function addEntry(databaseId: string, data: FormData) {
  await signedIn();
  const board = await loadBoard(databaseId);
  const title = String(data.get("title") ?? "").trim().slice(0, 200);
  const body = String(data.get("body") ?? "").trim().slice(0, 2000);
  if (!title) return;
  await call("/pages", {
    parent: { type: "data_source_id", data_source_id: board.sourceId },
    properties: { [board.titleName]: { title: [{ text: { content: title } }] } },
    children: body ? [{ type: "paragraph", paragraph: { rich_text: [{ text: { content: body } }] } }] : [],
  });
  revalidatePath("/", "layout");
}
