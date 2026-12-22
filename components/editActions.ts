"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { SESSION_COOKIE, expectedToken, safeEqual } from "@/lib/auth";
import { call } from "@/lib/newTrade";

type Result = { ok: true; editedAt: string } | { ok: false; error: string };

export async function saveText(blockId: string, text: string, original: string, loadedAt: string): Promise<Result> {
  const cookie = (await cookies()).get(SESSION_COOKIE)?.value ?? "";
  if (!safeEqual(cookie, await expectedToken())) return { ok: false, error: "Please sign in again." };
  if (!/^[0-9a-f-]{32,36}$/i.test(blockId) || text.length > 10000) return { ok: false, error: "Invalid request." };
  try {
    // Read the block fresh: refuse to overwrite if it changed in Notion since this page loaded.
    const block = await call(`/blocks/${blockId}`);
    if (block.type !== "paragraph") return { ok: false, error: "Only paragraph text can be edited." };
    const now = (block.paragraph.rich_text as { plain_text: string }[]).map((t) => t.plain_text).join("");
    if (now !== original || block.last_edited_time !== loadedAt) {
      return { ok: false, error: "This text changed in Notion after the page loaded. Reload to see it; nothing was overwritten." };
    }
    // Notion allows 2000 characters per text piece, so long text is split.
    const rich_text = (text.match(/[\s\S]{1,2000}/g) ?? []).map((c) => ({ text: { content: c } }));
    const saved = await call(`/blocks/${blockId}`, { paragraph: { rich_text } }, "PATCH");
    revalidatePath("/", "layout");
    return { ok: true, editedAt: saved.last_edited_time };
  } catch (error) {
    console.error(error);
    return { ok: false, error: "Notion didn't save it. Check the connection has Update content turned on." };
  }
}
