"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, authConfigured, expectedToken, safeEqual } from "@/lib/auth";
import { createTrade } from "@/lib/newTrade";

export async function addTrade(_prev: string, data: FormData): Promise<string> {
  const cookie = (await cookies()).get(SESSION_COOKIE)?.value ?? "";
  if (!authConfigured() || !safeEqual(cookie, await expectedToken())) return "Please sign in again.";

  const text = (key: string) => String(data.get(key) ?? "").trim();
  const name = text("name").slice(0, 200);
  const date = text("date");
  const mode = text("mode");
  const result = text("result");
  const file = data.get("shot");
  const shot = file instanceof File && file.size > 0 ? file : null;

  if (!name || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return "Add a name and a date.";
  if (!["Demo", "Real"].includes(mode) || !["", "Win", "Loss", "Breakeven"].includes(result)) return "Invalid choice.";
  if (shot && (!["image/png", "image/jpeg", "image/webp"].includes(shot.type) || shot.size > 4_000_000))
    return "The screenshot must be PNG, JPG or WebP, up to 4 MB.";

  let id: string;
  try {
    id = await createTrade({ name, date, mode, result, notes: text("notes").slice(0, 10000), shot });
  } catch (error) {
    console.error(error);
    return "Notion didn't save it. Check that the connection has Insert content turned on.";
  }
  revalidatePath("/", "layout"); // show the new trade right away
  redirect(`/journal/${id}`);
}
