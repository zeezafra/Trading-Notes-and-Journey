import config from "./notion-config.json";

// Everything that talks to Notion lives in this file.
// Reads only: the site never writes to your workspace.

const BASE = process.env.NOTION_API_BASE ?? "https://api.notion.com/v1"; // override is for local testing only
const REVALIDATE = Number(process.env.NOTION_REVALIDATE_SECONDS ?? 600);

export class NotionError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "NotionError";
    this.status = status;
  }
}

// ---------- Types ----------

export type RichTextItem = {
  plain_text: string;
  href: string | null;
  annotations: {
    bold: boolean;
    italic: boolean;
    strikethrough: boolean;
    underline: boolean;
    code: boolean;
    color: string;
  };
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Json = Record<string, any>;

export type Block = {
  id: string;
  type: string;
  has_children: boolean;
  children?: Block[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any;
};

export type Lesson = {
  id: string; // page id without dashes, used in URLs
  title: string;
  day: number | null;
  phase: string | null;
  category: string | null;
  tags: string[];
  topic: string;
  date: string | null;
};

export type Trade = {
  id: string;
  name: string;
  date: string | null;
  result: string | null; // "Win" | "Loss" | "Breakeven" in your database
  mode: string | null; // "Demo" | "Real"
};

export type LogEntry = {
  id: string;
  entry: string;
  day: string;
  topic: string;
  date: string | null;
};

// ---------- Low-level request ----------

type RequestOptions = { method?: "GET" | "POST"; body?: Json; fresh?: boolean };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function notionRequest<T = Json>(
  path: string,
  opts: RequestOptions = {},
  attempt = 0,
): Promise<T> {
  const token = process.env.NOTION_TOKEN;
  if (!token) {
    throw new NotionError("NOTION_TOKEN is not set.", 500);
  }

  const res = await fetch(BASE + path, {
    method: opts.method ?? "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      "Notion-Version": config.version,
      "Content-Type": "application/json",
    },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
    ...(opts.fresh ? { cache: "no-store" as const } : { next: { revalidate: REVALIDATE } }),
  });

  // Notion allows about 3 requests per second on average. Wait and retry when told to.
  if (res.status === 429 && attempt < 4) {
    const wait = Number(res.headers.get("retry-after") ?? 1);
    await sleep(Math.max(wait, 1) * 1000);
    return notionRequest<T>(path, opts, attempt + 1);
  }

  if (!res.ok) {
    throw new NotionError(`Notion returned ${res.status}: ${(await res.text()).slice(0, 300)}`, res.status);
  }
  return (await res.json()) as T;
}

// ---------- Property helpers ----------

export function plain(items: RichTextItem[] | undefined | null): string {
  return (items ?? []).map((t) => t.plain_text).join("");
}

export function pageTitle(page: Json): string {
  const props: Json = page.properties ?? {};
  for (const key of Object.keys(props)) {
    if (props[key]?.type === "title") return plain(props[key].title) || "Untitled";
  }
  return "Untitled";
}

export const stripDashes = (id: string) => id.replace(/-/g, "");

export function parseLesson(page: Json): Lesson {
  const p: Json = page.properties ?? {};
  return {
    id: stripDashes(page.id),
    title: plain(p.Lesson?.title) || "Untitled",
    day: typeof p.Day?.number === "number" ? p.Day.number : null,
    phase: p.Phase?.select?.name ?? null,
    category: p.Category?.select?.name ?? null,
    tags: ((p.Tags?.multi_select ?? []) as { name: string }[]).map((t) => t.name),
    topic: plain(p.Topic?.rich_text),
    date: p.Date?.date?.start ?? null,
  };
}

export function parseLogEntry(page: Json): LogEntry {
  const p: Json = page.properties ?? {};
  return {
    id: stripDashes(page.id),
    entry: plain(p.Entry?.title) || "Untitled",
    day: plain(p.Day?.rich_text),
    topic: plain(p.Topic?.rich_text),
    date: p.Date?.date?.start ?? null,
  };
}

export function parseTrade(page: Json): Trade {
  const p: Json = page.properties ?? {};
  return {
    id: stripDashes(page.id),
    name: plain(p.Name?.title) || "Untitled",
    date: p.Date?.date?.start ?? null,
    result: p.Result?.select?.name ?? null,
    mode: p["Demo/Real"]?.select?.name ?? null,
  };
}

// ---------- Queries ----------

async function queryAll(dataSourceId: string, sorts?: Json[], fresh = false): Promise<Json[]> {
  const rows: Json[] = [];
  let cursor: string | undefined;
  do {
    const data = await notionRequest<{ results: Json[]; has_more: boolean; next_cursor: string | null }>(
      `/data_sources/${dataSourceId}/query`,
      { method: "POST", fresh, body: { page_size: 100, ...(sorts ? { sorts } : {}), ...(cursor ? { start_cursor: cursor } : {}) } },
    );
    rows.push(...data.results);
    cursor = data.has_more && data.next_cursor ? data.next_cursor : undefined;
  } while (cursor);
  return rows;
}

export async function getLessons(): Promise<Lesson[]> {
  const rows = await queryAll(config.lessonsDataSource, [{ property: "Day", direction: "ascending" }]);
  return rows.map(parseLesson);
}

export async function getLogEntries(): Promise<LogEntry[]> {
  const rows = await queryAll(config.logDataSource);
  return rows.map(parseLogEntry);
}

export async function getTrades(): Promise<Trade[]> {
  const rows = await queryAll(config.tradeDataSource, undefined, true);
  return rows.map(parseTrade);
}

export async function getPage(id: string): Promise<Json> {
  return notionRequest<Json>(`/pages/${id}`);
}

async function listChildren(blockId: string): Promise<Block[]> {
  const blocks: Block[] = [];
  let cursor: string | undefined;
  do {
    const qs = `?page_size=100${cursor ? `&start_cursor=${cursor}` : ""}`;
    const data = await notionRequest<{ results: Block[]; has_more: boolean; next_cursor: string | null }>(
      `/blocks/${blockId}/children${qs}`,
    );
    blocks.push(...data.results);
    cursor = data.has_more && data.next_cursor ? data.next_cursor : undefined;
  } while (cursor);
  return blocks;
}

/** Fetches a page's blocks, including nested ones (toggles, list items, table rows, columns). */
export async function getBlockTree(blockId: string): Promise<Block[]> {
  const blocks = await listChildren(blockId);
  await Promise.all(
    blocks.map(async (b) => {
      if (b.has_children && b.type !== "child_page" && b.type !== "child_database") {
        b.children = await getBlockTree(b.id);
      }
    }),
  );
  return blocks;
}

export async function getPageWithBlocks(id: string): Promise<{ page: Json; blocks: Block[] }> {
  const [page, blocks] = await Promise.all([getPage(id), getBlockTree(id)]);
  return { page, blocks };
}

/** Notion image URLs expire after about an hour, so images are fetched fresh through /api/img. */
export async function getFreshImageUrl(blockId: string): Promise<string | null> {
  const block = await notionRequest<Block>(`/blocks/${blockId}`, { fresh: true });
  if (block.type !== "image") return null;
  return block.image?.type === "file" ? (block.image.file.url as string) : null;
}

export const referencePageIds: string[] = config.referencePages;
