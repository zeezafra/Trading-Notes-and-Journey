import config from "./notion-config.json";

const BASE = process.env.NOTION_API_BASE ?? "https://api.notion.com/v1";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function call(path: string, body?: FormData | object, method = body ? "POST" : "GET"): Promise<any> {
  const isForm = body instanceof FormData;
  const res = await fetch(BASE + path, {
    method,
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${process.env.NOTION_TOKEN}`,
      "Notion-Version": config.version,
      ...(isForm || !body ? {} : { "Content-Type": "application/json" }),
    },
    body: isForm ? body : body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`Notion returned ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return res.json();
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
  // Use your Notion template so the new trade gets the same layout.
  const list = await call(`/data_sources/${config.tradeDataSource}/templates`);
  const templates: { id: string; is_default: boolean }[] = list.templates ?? [];
  const template = templates.find((x) => x.is_default) ?? (templates.length === 1 ? templates[0] : undefined);

  const page = await call("/pages", {
    parent: { type: "data_source_id", data_source_id: config.tradeDataSource },
    properties: {
      Name: { title: [{ text: { content: t.name } }] },
      Date: { date: { start: t.date } },
      "Demo/Real": { select: { name: t.mode } },
      ...(t.result ? { Result: { select: { name: t.result } } } : {}),
    },
    ...(template ? { template: { type: "template_id", template_id: template.id } } : {}),
  });

  // Notion applies templates in the background, so wait before adding the screenshot and notes.
  for (let i = 0; template && i < 8; i++) {
    await new Promise((r) => setTimeout(r, 1000));
    if ((await call(`/blocks/${page.id}/children?page_size=1`)).results.length) break;
  }
  if (children.length) await call(`/blocks/${page.id}/children`, { children }, "PATCH");
  return page.id.replace(/-/g, "");
}
