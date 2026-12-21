import { NotionError } from "@/lib/notion";

export default function SyncError({ error, notFoundHint }: { error: unknown; notFoundHint?: string }) {
  const message = error instanceof Error ? error.message : String(error);
  const status = error instanceof NotionError ? error.status : 0;

  let fix = "Check the message below, then reload.";
  if (message.includes("NOTION_TOKEN is not set")) {
    fix = "Add NOTION_TOKEN to .env.local (or to Vercel's environment variables) and restart.";
  } else if (status === 401) {
    fix = "Notion rejected the token. Copy it again from your integration's settings page.";
  } else if (status === 403 || status === 404) {
    fix =
      notFoundHint ??
      "The integration can't see this page. In Notion, open Trading Notes, choose the ••• menu, then Connections, and add your integration.";
  }

  return (
    <article className="prose">
      <h1>Can&rsquo;t reach Notion</h1>
      <p className="lead">{fix}</p>
      <p className="note">{message}</p>
    </article>
  );
}
