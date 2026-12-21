import { getFreshImageUrl } from "@/lib/notion";

// Notion's own image links expire after about an hour. This route asks Notion for a fresh link
// every time and streams the image through. Middleware keeps it behind the login.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{32,36}$/i.test(id)) return new Response("Not found", { status: 404 });

  try {
    const url = await getFreshImageUrl(id);
    if (!url) return new Response("Not found", { status: 404 });

    const upstream = await fetch(url, { cache: "no-store" });
    if (!upstream.ok || !upstream.body) return new Response("Not found", { status: 404 });

    return new Response(upstream.body, {
      headers: {
        "Content-Type": upstream.headers.get("content-type") ?? "application/octet-stream",
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch {
    return new Response("Could not load image", { status: 502 });
  }
}
