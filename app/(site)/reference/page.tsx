import type { Metadata } from "next";
import Link from "next/link";
import { getPage, pageTitle, referencePageIds, stripDashes } from "@/lib/notion";

export const metadata: Metadata = { title: "Reference" };
export const dynamic = "force-dynamic";

export default async function ReferencePage() {
  const items = await Promise.all(
    referencePageIds.map(async (id) => {
      try {
        return { id: stripDashes(id), title: pageTitle(await getPage(id)), ok: true };
      } catch {
        return { id: stripDashes(id), title: "Unavailable", ok: false };
      }
    }),
  );
  const anyFailed = items.some((i) => !i.ok);

  return (
    <div className="prose wide">
      <h1>Reference</h1>
      <p className="lead">Your frameworks and plans, kept in one place.</p>

      <ul className="ledger">
        {items.map((i) => (
          <li key={i.id}>
            {i.ok ? (
              <Link href={`/reference/${i.id}`}>
                <span className="n" />
                <span className="t">{i.title}</span>
              </Link>
            ) : (
              <span className="row-off"><span className="n" /><span className="t">{i.title}</span></span>
            )}
          </li>
        ))}
      </ul>

      {anyFailed ? (
        <p className="note">
          Some pages couldn&rsquo;t be loaded. Check that NOTION_TOKEN is set and that the integration is connected to
          the Trading Notes page in Notion.
        </p>
      ) : null}
    </div>
  );
}
