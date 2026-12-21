import { plain, type Block, type RichTextItem } from "./notion";

/** Flattens a Notion block tree into plain text for searching. Also collects heading text. */
export function blocksToText(blocks: Block[]): { text: string; headings: string[] } {
  const out: string[] = [];
  const headings: string[] = [];

  const walk = (list: Block[]) => {
    for (const b of list) {
      const d = b[b.type];
      if (b.type === "table_row") {
        out.push((d.cells as RichTextItem[][]).map((cell) => plain(cell)).join(" "));
      } else if (b.type === "equation") {
        out.push(String(d.expression ?? ""));
      } else if (b.type === "image") {
        const caption = plain(d.caption);
        if (caption) out.push(caption);
      } else if (d?.rich_text) {
        const t = plain(d.rich_text);
        if (t) {
          out.push(t);
          if (b.type.startsWith("heading_")) headings.push(t);
        }
      }
      if (b.children) walk(b.children);
    }
  };

  walk(blocks);
  const text = out.join("\n").replace(/[ \t]+/g, " ").replace(/\n{2,}/g, "\n").trim();
  return { text, headings };
}
