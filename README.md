# Trading Notes site

A private website built from your Notion trading notes. Next.js 15, deployed on Vercel.

Pages: Home (progress), Lessons (filters), Reference, Glossary, Journal, Consistency log, Search.

## 1. Run it on your PC

1. Install Node.js 20.6 or newer.
2. In this folder: `npm install`, then copy `.env.example` to `.env.local`.
3. Fill in `.env.local`:
   - `SITE_PASSWORD`: a passphrase of 12+ characters (a few random words works well)
   - `SESSION_SECRET`: output of `openssl rand -hex 32`, or any random string of 32+ characters
   - `NOTION_TOKEN`: see section 2
4. `npm run notion:check`, then `npm run index`, then `npm run dev`, and open http://localhost:3000.

## 2. Connect Notion

The site needs its own read-only token.

1. In Notion, open Settings, then Developer tools (Developer connections), and choose **New connection**. Internal API token, your Second Brain workspace, **Read content** only.
2. Copy the token into `.env.local` as `NOTION_TOKEN`. Never paste it into a chat or commit it.
3. In Notion, open each of these pages, choose •••, then **Connections**, and add your connection:
   - **Trading Notes** (covers Lessons, Consistency Log, and the reference pages)
   - The original **Lessons** database (the ↗ arrow on a view means it is stored elsewhere)
   - The **Trade** page (Second Brain, Database, Trade), only needed for the Journal
4. `npm run notion:check` should show OK on every line (Trade journal is a warning only).

## 3. Before you deploy

`npm run preflight` checks password length, that `.env.local` is kept out of git, and that no secret files are tracked. Fix anything marked FAIL.

## 4. Deploy to Vercel, step by step

**Put the code on GitHub (private)**

1. In PowerShell, in this folder:
   ```
   git init
   git add .
   git status
   ```
   Read the list. `.env.local` and `data/search-index.json` must **not** appear. If they do, stop and run `npm run preflight`.
2. `git commit -m "Trading notes site"`
3. On github.com choose New repository, name it, set it to **Private**, and create it without a README.
4. Copy the three commands GitHub shows under "push an existing repository" (they look like `git remote add origin ...`, `git branch -M main`, `git push -u origin main`) and run them.

**Deploy**

1. On vercel.com, sign in with GitHub, then Add New, Project, and import your repo.
2. Framework should read Next.js. Leave build settings alone.
3. Open **Environment Variables** and add `SITE_PASSWORD`, `SESSION_SECRET`, and `NOTION_TOKEN` (same values as `.env.local`).
4. Click **Deploy**. The first build takes 2 to 4 minutes because it also builds the search index from Notion.
5. Open the address Vercel gives you and sign in.

**Check it worked**

- [ ] You land on the login page, not on your notes
- [ ] A wrong password shows an error; the right one opens Home
- [ ] Lessons, a lesson with images, Search, Glossary, and Journal all open
- [ ] Phone: the Menu button opens the nav
- [ ] Vercel's dashboard shows the build log line "Search index built"

## 5. Updating your notes later

- **Edit in Notion.** Lessons, filters, glossary, journal, and reference pages update on the site within 10 minutes. Nothing to deploy.
- **Search** reads a snapshot. After adding or editing notes, refresh it with either:
  - Vercel dashboard, Deployments, the ••• menu, **Redeploy**, or
  - `npm run redeploy` from your PC. One-time setup: in Vercel go to Project Settings, Git, **Deploy Hooks**, create one, and put its URL in `.env.local` as `DEPLOY_HOOK_URL`. Treat that URL like a password.
- **Glossary definitions:** edit `data/glossary.json` (`{ "FVG": "your definition" }`), commit, and push. Vercel redeploys on every push.

## 6. Custom domain (optional)

Vercel, your project, Settings, **Domains**, Add. Vercel then shows the exact DNS records to create at your domain registrar. Use those values. Certificates are automatic.

## 7. Security notes

- Every page and image sits behind the login; the site closes itself (503) if the login variables are missing.
- Five wrong passwords lock that visitor out for 15 minutes. Limit: on Vercel each running copy of the site keeps its own count, and counts reset on restart. This slows guessing but does not stop a determined attacker. **A long passphrase is the real protection.** For more, add a rate-limit rule on `/login` in the Vercel Firewall (check which plan allows it).
- Change the password: edit `SITE_PASSWORD` in Vercel and redeploy. This logs out every device.
- If the Notion token leaks: delete or regenerate it in Notion's Developer tools, then update it in Vercel and `.env.local`.
- Search engines are told to stay out (`robots.txt`, `noindex`). The site is also behind a login, which is the actual lock.
- Security headers include a Content Security Policy. If something you add later fails to load, the browser console names the blocked rule.

## 8. Troubleshooting

| You see | Do this |
| --- | --- |
| 503 "Login is not configured" | Add `SITE_PASSWORD` and `SESSION_SECRET` (in Vercel or `.env.local`) and redeploy or restart |
| "Can't reach Notion" with a 404 | The connection isn't added to that page. Redo section 2, step 3 |
| 401 from Notion | The token is wrong or was regenerated. Copy it again |
| Search says the index isn't built | Run `npm run index` locally, or redeploy on Vercel |
| Vercel build stops at "NOTION_TOKEN is not set" | Add `NOTION_TOKEN` in Vercel's environment variables and redeploy |
| `[id]` and `[slug]` route clash | Delete the old folder `app\(site)\lessons\[id]` and `.next` |
| Pages feel slow | In Vercel, Project Settings, Functions, try a region closer to you |

## 9. Where things live

- `lib/notion.ts`: every Notion request (read-only)
- `lib/notion-config.json`: the Notion database and page IDs
- `components/NotionBlocks.tsx`: Notion blocks to HTML
- `lib/search.ts`, `scripts/build-index.ts`: search
- `middleware.ts`, `lib/auth.ts`, `lib/ratelimit.ts`, `app/login/`: the login gate
- `app/globals.css`: all colors, type, and layout (light and dark, print styles included)

## Known limits

- Notion text colors and highlights are not carried over.
- Notion files and PDFs (not images) show as "can't be shown yet".
- Search has no typo tolerance or stemming.
- One shared password, no user accounts.
