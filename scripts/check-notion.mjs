// Run with:  npm run notion:check
// Confirms the token works and the integration can see everything the site needs.
import { readFileSync } from "node:fs";

const config = JSON.parse(readFileSync(new URL("../lib/notion-config.json", import.meta.url), "utf8"));
const token = process.env.NOTION_TOKEN;
const base = process.env.NOTION_API_BASE ?? "https://api.notion.com/v1";

if (!token) {
  console.error("NOTION_TOKEN is missing. Put it in .env.local, then run: npm run notion:check");
  process.exit(1);
}

async function call(path, body) {
  const res = await fetch(base + path, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      "Notion-Version": config.version,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${res.status} ${text.slice(0, 200)}`);
  return JSON.parse(text);
}

const title = (page) => {
  for (const p of Object.values(page.properties ?? {})) {
    if (p.type === "title") return p.title.map((t) => t.plain_text).join("");
  }
  return "(untitled)";
};

let failed = false;
const report = (ok, label, detail = "") => {
  if (!ok) failed = true;
  console.log(`${ok ? "OK  " : "FAIL"} ${label}${detail ? ": " + detail : ""}`);
};

const sources = [
  ["Lessons", config.lessonsDataSource, false],
  ["Consistency log", config.logDataSource, false],
  ["Trade journal", config.tradeDataSource, true], // optional: only the Journal page needs it
];
for (const [label, id, optional] of sources) {
  try {
    const data = await call(`/data_sources/${id}/query`, { page_size: 100 });
    const first = data.results[0] ? title(data.results[0]) : "no rows";
    report(true, label, `${data.results.length}${data.has_more ? "+" : ""} rows, first: ${first}`);
  } catch (e) {
    if (optional) {
      console.log(`WARN ${label}: ${e.message.slice(0, 120)}\n     (optional) To enable the Journal page, share the Trade database page with your connection.`);
    } else {
      report(false, label, e.message);
    }
  }
}

for (const id of config.referencePages) {
  try {
    report(true, "Reference page", title(await call(`/pages/${id}`)));
  } catch (e) {
    report(false, `Reference page ${id}`, e.message);
  }
}

if (failed) {
  console.log("\nFor 404 errors: in Notion, open Trading Notes, choose the ••• menu, then Connections, and add your integration.");
  console.log("For 400 errors mentioning data sources: tell me the message, the API version may need changing.");
  process.exit(1);
}
console.log("\nAll good. Run: npm run dev");
