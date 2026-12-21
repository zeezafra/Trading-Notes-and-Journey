import { plain, type Block } from "./notion";

export type Heading = { id: string; text: string; level: 2 | 3 | 4 };

/** Headings that get an anchor on the page. Toggle headings are skipped (their content may be hidden). */
export function extractHeadings(blocks: Block[]): Heading[] {
  const out: Heading[] = [];
  for (const b of blocks) {
    if (b.type !== "heading_1" && b.type !== "heading_2" && b.type !== "heading_3") continue;
    const data = b[b.type];
    if (data.is_toggleable) continue;
    const text = plain(data.rich_text).trim();
    if (!text) continue;
    out.push({ id: b.id, text, level: b.type === "heading_1" ? 2 : b.type === "heading_2" ? 3 : 4 });
  }
  return out;
}
