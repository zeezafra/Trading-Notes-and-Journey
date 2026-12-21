// Run with:  npm run redeploy
// Tells Vercel to rebuild the site, which also rebuilds the search index from your latest Notion notes.
const url = process.env.DEPLOY_HOOK_URL;
if (!url) {
  console.error("DEPLOY_HOOK_URL is missing. Create one in Vercel (Settings, Git, Deploy Hooks) and put it in .env.local.");
  process.exit(1);
}
const res = await fetch(url, { method: "POST" });
if (!res.ok) {
  console.error(`Vercel answered ${res.status}. Check that the hook URL is copied in full.`);
  process.exit(1);
}
console.log("Redeploy started. It usually finishes in 1 to 3 minutes; watch it in the Vercel dashboard.");
