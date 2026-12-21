import { readFile } from "node:fs/promises";
import path from "node:path";

export type SearchDoc = {
  id: string;
  kind: "lesson" | "reference";
  url: string;
  title: string;
  category: string | null;
  phase: string | null;
  tags: string[];
  day: number | null;
  headings: string[];
  text: string;
};

export type SearchIndex = { generatedAt: string | null; docs: SearchDoc[] };

export type SearchHit = { doc: SearchDoc; score: number; snippet: string };

export async function loadIndex(): Promise<SearchIndex | null> {
  try {
    const raw = await readFile(path.join(process.cwd(), "data", "search-index.json"), "utf8");
    return JSON.parse(raw) as SearchIndex;
  } catch {
    return null;
  }
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Words in the query. Hyphens and punctuation split words, so "order-block" finds "order block". */
export function queryTerms(q: string): string[] {
  return [...new Set(q.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean))].slice(0, 8);
}

// A term matches the start of a word, so "liqu" finds "liquidity".
const wordStart = (term: string) => new RegExp(`(?<![\\p{L}\\p{N}])${escapeRe(term)}`, "gu");

const countMatches = (hay: string, re: RegExp) => (hay.match(re) ?? []).length;

function makeSnippet(doc: SearchDoc, terms: string[]): string {
  const flat = doc.text.replace(/\s+/g, " ");
  const lower = flat.toLowerCase();
  let at = -1;
  for (const t of terms) {
    const m = wordStart(t).exec(lower);
    if (m && (at === -1 || m.index < at)) at = m.index;
  }
  if (at === -1) return flat.slice(0, 170) + (flat.length > 170 ? "…" : "");
  let start = Math.max(0, at - 70);
  let end = Math.min(flat.length, at + 140);
  if (start > 0) start = flat.indexOf(" ", start) + 1 || start;
  if (end < flat.length) end = flat.lastIndexOf(" ", end) > start ? flat.lastIndexOf(" ", end) : end;
  return (start > 0 ? "…" : "") + flat.slice(start, end) + (end < flat.length ? "…" : "");
}

export function search(index: SearchIndex, query: string): { terms: string[]; hits: SearchHit[] } {
  const terms = queryTerms(query);
  if (!terms.length) return { terms, hits: [] };
  const res = terms.map(wordStart);
  const phrase = terms.length > 1 ? terms.join(" ") : null;

  const hits: SearchHit[] = [];
  for (const doc of index.docs) {
    const title = doc.title.toLowerCase();
    const tags = doc.tags.join(" ").toLowerCase();
    const heads = doc.headings.join("\n").toLowerCase();
    const body = doc.text.toLowerCase();

    let score = 0;
    let all = true;
    for (const re of res) {
      const t = countMatches(title, re);
      const g = countMatches(tags, re);
      const h = countMatches(heads, re);
      const b = countMatches(body, re);
      if (!t && !g && !h && !b) { all = false; break; }
      score += t * 10 + g * 6 + h * 4 + Math.min(b, 10);
    }
    if (!all) continue;
    if (phrase) score += (title.includes(phrase) ? 15 : 0) + (body.includes(phrase) ? 5 : 0);
    hits.push({ doc, score, snippet: makeSnippet(doc, terms) });
  }

  hits.sort((a, b) => b.score - a.score || (a.doc.day ?? 1e9) - (b.doc.day ?? 1e9));
  return { terms, hits };
}

export function topTags(index: SearchIndex, limit = 14): { tag: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const d of index.docs) for (const t of d.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([tag, count]) => ({ tag, count }));
}
