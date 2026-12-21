import type { Metadata } from "next";
import Link from "next/link";
import SyncError from "@/components/SyncError";
import { getLessons, getLogEntries } from "@/lib/notion";
import { formatDate, parseDay, withSlugs } from "@/lib/lessons";

export const metadata: Metadata = { title: "Consistency log" };
export const dynamic = "force-dynamic";

export default async function LogPage() {
  let entries, lessons;
  try {
    [entries, lessons] = await Promise.all([getLogEntries(), getLessons().then(withSlugs)]);
  } catch (error) {
    return <SyncError error={error} />;
  }

  const rows = entries
    .map((e) => ({ ...e, n: parseDay(e.day) ?? parseDay(e.entry) }))
    .sort((a, b) => (a.n ?? 1e9) - (b.n ?? 1e9) || (a.date ?? "").localeCompare(b.date ?? ""));

  const lessonByDay = new Map(lessons.filter((l) => l.day !== null).map((l) => [l.day as number, l]));

  return (
    <div className="prose wide">
      <h1>Consistency log</h1>
      <p className="lead">{rows.length} entries, one for each day you studied.</p>

      {rows.length ? (
        <ul className="ledger">
          {rows.map((r) => {
            const lesson = r.n !== null ? lessonByDay.get(r.n) : undefined;
            const label = r.n !== null ? `Day ${r.n}` : r.day || "No day";
            const inner = (
              <>
                <span className="n">
                  {label}
                  {r.date ? <small>{formatDate(r.date)}</small> : null}
                </span>
                <span className="t">
                  {r.entry}
                  {r.topic && r.topic !== r.entry ? <span className="sub">{r.topic}</span> : null}
                </span>
              </>
            );
            return (
              <li key={r.id}>
                {lesson ? <Link href={`/lessons/${lesson.slug}`}>{inner}</Link> : <span className="row">{inner}</span>}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="note">The log has no entries yet.</p>
      )}
    </div>
  );
}
