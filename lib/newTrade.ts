import config from "./notion-config.json";

const BASE = process.env.NOTION_API_BASE ?? "https://api.notion.com/v1";

async function call(path: string, body: FormData | object) {
  const isForm = body instanceof FormData;
  const res = await fetch(BASE + path, {
    method: "POST",
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${process.env.NOTION_TOKEN}`,
      "Notion-Version": config.version,
      ...(isForm ? {} : { "Content-Type": "application/json" }),
    },
    body: isForm ? body : JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Notion returned ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return (await res.json()) as { id: string };
}

export type NewTrade = { name: string; date: string; mode: string; result: string; notes: string; shot: File | null };

/** Uploads the screenshot (if any), then creates the page. Returns the new page id without dashes. */
export async function createTrade(t: NewTrade): Promise<string> {
  const children: object[] = [];
  if (t.shot) {
    const upload = await call("/file_uploads", { filename: t.shot.name, content_type: t.shot.type });
    const form = new FormData();
    form.append("file", t.shot, t.shot.name);
    await call(`/file_uploads/${upload.id}/send`, form);
    children.push({ type: "image", image: { type: "file_upload", file_upload: { id: upload.id } } });
  }
  // Notion limits each piece of text to 2000 characters.
  for (let i = 0; i < t.notes.length; i += 2000) {
    children.push({ type: "paragraph", paragraph: { rich_text: [{ text: { content: t.notes.slice(i, i + 2000) } }] } });
  }
  const page = await call("/pages", {
    parent: { type: "data_source_id", data_source_id: config.tradeDataSource },
    properties: {
      Name: { title: [{ text: { content: t.name } }] },
      Date: { date: { start: t.date } },
      "Demo/Real": { select: { name: t.mode } },
      ...(t.result ? { Result: { select: { name: t.result } } } : {}),
    },
    children,
  });
  return page.id.replace(/-/g, "");
}
