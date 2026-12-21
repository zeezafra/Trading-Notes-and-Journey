// Builds data/search-index.json from Notion.
//   Locally:  npm run index
//   Vercel:   runs automatically before every build (see "prebuild" in package.json)
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { getLessons, getPage, getPageWithBlocks, pageTitle, referencePageIds, stripDashes } from "../lib/notion";
import { phaseNumber, withSlugs } from "../lib/lessons";
import { blocksToText } from "../lib/text";

type Doc = {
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

async function pool<T>(items: T[], size: number, fn: (item: T) => Promise<void>) {
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(size, items.length) }, async () => {
      while (i < items.length) await fn(items[i++]);
    }),
  );
}

async function main() {
  if (!process.env.NOTION_TOKEN) {
    if (process.env.VERCEL) {
      console.error("NOTION_TOKEN is not set in Vercel's environment variables, so search can't be built.");
      process.exit(1);
    }
    console.warn("Skipping the search index: NOTION_TOKEN is not set. Run `npm run index` to build it.");
    return;
  }

  const lessons = withSlugs(await getLessons());
  const docs: Doc[] = [];
  const failures: string[] = [];
  const started = Date.now();

  await pool(lessons, 2, async (l) => {
    try {
      const { blocks } = await getPageWithBlocks(l.id);
      const { text, headings } = blocksToText(blocks);
      docs.push({
        id: l.id, kind: "lesson", url: `/lessons/${l.slug}`, title: l.title, category: l.category,
        phase: phaseNumber(l.phase) ? `Phase ${phaseNumber(l.phase)}` : l.phase, tags: l.tags, day: l.day, headings, text,
      });
    } catch (e) {
      failures.push(`${l.title}: ${(e as Error).message}`);
    }
  });

  const refWarnings: string[] = [];
  await pool(referencePageIds, 2, async (rawId) => {
    const id = stripDashes(rawId);
    try {
      const [page, { blocks }] = await Promise.all([getPage(id), getPageWithBlocks(id)]);
      const { text, headings } = blocksToText(blocks);
      docs.push({ id, kind: "reference", url: `/reference/${id}`, title: pageTitle(page), category: null, phase: null, tags: [], day: null, headings, text });
    } catch (e) {
      refWarnings.push(`${id}: ${(e as Error).message}`);
    }
  });

  if (failures.length) {
    console.error(`Could not read ${failures.length} lesson(s):\n- ${failures.join("\n- ")}`);
    process.exit(1);
  }
  refWarnings.forEach((w) => console.warn(`Warning, reference page skipped: ${w.slice(0, 160)}`));

  docs.sort((a, b) => (a.kind === b.kind ? (a.day ?? 1e9) - (b.day ?? 1e9) : a.kind === "lesson" ? -1 : 1));

  const file = path.join(process.cwd(), "data", "search-index.json");
  await mkdir(path.dirname(file), { recursive: true });
  const json = JSON.stringify({ generatedAt: new Date().toISOString(), docs });
  await writeFile(file, json);

  const nLessons = docs.filter((d) => d.kind === "lesson").length;
  console.log(`Search index built: ${nLessons} lessons, ${docs.length - nLessons} reference pages, ${(json.length / 1024).toFixed(0)} KB, ${((Date.now() - started) / 1000).toFixed(0)}s.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
