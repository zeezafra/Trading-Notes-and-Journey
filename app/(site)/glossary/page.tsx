import type { Metadata } from "next";
import Link from "next/link";
import SyncError from "@/components/SyncError";
import glossaryData from "@/data/glossary.json";
import { getLessons } from "@/lib/notion";
import { withSlugs, type SluggedLesson } from "@/lib/lessons";

export const metadata: Metadata = { title: "Glossary" };
export const dynamic = "force-dynamic";

// Optional definitions, written by you in data/glossary.json as { "FVG": "your definition" }.
const definitions = glossaryData as Record<string, string>;

const display = (tag: string) => tag.replace(/-/g, " ");

export default async function GlossaryPage() {
  let lessons: SluggedLesson[];
  try {
    lessons = withSlugs(await getLessons());
  } catch (error) {
    return <SyncError error={error} />;
  }

  const byTag = new Map<string, SluggedLesson[]>();
  for (const l of lessons) for (const t of l.tags) byTag.set(t, [...(byTag.get(t) ?? []), l]);

  const terms = [...byTag.keys()].sort((a, b) => display(a).localeCompare(display(b), "en", { sensitivity: "base" }));
  const letters = [...new Set(terms.map((t) => display(t)[0].toUpperCase()))];

  return (
    <div className="prose wide">
      <h1>Glossary</h1>
      <p className="lead">{terms.length} terms from your tags, each with the lessons that cover it.</p>

      <nav aria-label="Jump to letter" className="letters">
        {letters.map((L) => (
          <a key={L} href={`#g-${L}`}>{L}</a>
        ))}
      </nav>

      {letters.map((L) => (
        <section key={L} id={`g-${L}`} className="gloss-section">
          <h2>{L}</h2>
          <dl className="gloss">
            {terms
              .filter((t) => display(t)[0].toUpperCase() === L)
              .map((t) => {
                const list = byTag.get(t)!;
                return (
                  <div key={t}>
                    <dt>{display(t)}</dt>
                    <dd>
                      {definitions[t] ? <p>{definitions[t]}</p> : null}
                      <details>
                        <summary>{list.length} {list.length === 1 ? "lesson" : "lessons"}</summary>
                        <ul>
                          {list.map((l) => (
                            <li key={l.id}><Link href={`/lessons/${l.slug}`}>{l.title}</Link></li>
                          ))}
                        </ul>
                        <p><Link href={`/lessons?tag=${encodeURIComponent(t)}`}>Filter lessons by this tag</Link></p>
                      </details>
                    </dd>
                  </div>
                );
              })}
          </dl>
        </section>
      ))}
    </div>
  );
}
