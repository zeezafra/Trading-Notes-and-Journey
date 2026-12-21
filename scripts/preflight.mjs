// Run with:  npm run preflight
// Checks the things that are easy to get wrong before you put the site online.
import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

let problems = 0;
const ok = (m) => console.log(`OK    ${m}`);
const warn = (m) => console.log(`WARN  ${m}`);
const fail = (m) => { problems++; console.log(`FAIL  ${m}`); };

const pw = process.env.SITE_PASSWORD ?? "";
const secret = process.env.SESSION_SECRET ?? "";
if (!pw) fail("SITE_PASSWORD is not set in .env.local");
else if (pw.length < 12) warn(`SITE_PASSWORD is only ${pw.length} characters. Use 12 or more (a few random words works well).`);
else ok(`SITE_PASSWORD is ${pw.length} characters`);

if (!secret) fail("SESSION_SECRET is not set in .env.local");
else if (secret.length < 32) warn(`SESSION_SECRET is only ${secret.length} characters. Generate one with: openssl rand -hex 32`);
else ok("SESSION_SECRET is long enough");

if (!process.env.NOTION_TOKEN) fail("NOTION_TOKEN is not set in .env.local");
else ok("NOTION_TOKEN is set");

const gitignore = existsSync(".gitignore") ? readFileSync(".gitignore", "utf8") : "";
if (/^\.env\.local$/m.test(gitignore) || /^\.env\*?\.local$/m.test(gitignore) || /^\.env$/m.test(gitignore)) ok(".gitignore keeps .env.local out of git");
else fail(".gitignore does not list .env.local, so your secrets could be uploaded");

if (existsSync(".git")) {
  try {
    const tracked = execSync("git ls-files", { encoding: "utf8" }).split("\n");
    const leaked = tracked.filter((f) => /(^|\/)\.env(\.|$)/.test(f) && !f.endsWith(".example"));
    if (leaked.length) fail(`These secret files are tracked by git: ${leaked.join(", ")}. Run: git rm --cached <file>`);
    else ok("No .env files are tracked by git");
    if (tracked.includes("data/search-index.json")) warn("data/search-index.json is tracked by git, which uploads your note text. Run: git rm --cached data/search-index.json");
  } catch {
    warn("Could not run git to check tracked files.");
  }
} else {
  warn("This folder is not a git repository yet (fine before your first push).");
}

console.log(problems ? `\n${problems} problem(s) to fix before deploying.` : "\nPreflight passed. Next: npm run notion:check, then deploy.");
process.exit(problems ? 1 : 0);
