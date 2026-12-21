import Link from "next/link";
import SearchForm from "@/components/SearchForm";
import { withSlugs } from "@/lib/lessons";
import { getLessons, getLogEntries } from "@/lib/notion";
import { computeProgress, type Progress } from "@/lib/progress";
import { CATEGORIES, PHASES } from "@/lib/site";

export const dynamic = "force-dynamic";

async function loadProgress(): Promise<Progress | null> {
  try {
    const [lessons, log] = await Promise.all([getLessons().then(withSlugs), getLogEntries()]);
    return computeProgress(lessons, log);
  } catch {
    // Home must still open if Notion isn't connected yet. The Lessons page explains any problem.
    return null;
  }
}

export default async function HomePage() {
  const progress = await loadProgress();
  const pct =
    progress && progress.furthestDay !== null && progress.totalDays
      ? Math.min(100, Math.round((progress.furthestDay / progress.totalDays) * 100))
      : 0;

  return (
    <div className="prose wide">
      <h1 className="display">Trading Notes</h1>
      <p className="lead">Your bootcamp study notes, Day 1 to Day 57, in one place.</p>

      <SearchForm />

      {progress ? (
        <section aria-labelledby="progress-h" className="progress">
          <h2 id="progress-h">Where you are</h2>
          {progress.furthestDay !== null ? (
            <>
              <p className="progress-line">
                Day {progress.furthestDay} of {progress.totalDays}, {progress.daysLogged} days logged
              </p>
              <div
                className="bar"
                role="img"
                aria-label={`Day ${progress.furthestDay} of ${progress.totalDays}`}
              >
                <span style={{ width: `${pct}%` }} />
              </div>
            </>
          ) : (
            <p className="note">No days in the Consistency Log yet.</p>
          )}
          {progress.next ? (
            <p>
              Next up: <Link href={`/lessons/${progress.next.slug}`}>{progress.next.title}</Link>
            </p>
          ) : progress.furthestDay !== null ? (
            <p>You&rsquo;ve reached the last lesson.</p>
          ) : null}
        </section>
      ) : null}

      <h2>Five phases</h2>
      <ul className="ledger">
        {PHASES.map((p) => {
          const n = progress?.perPhase.get(p.notion);
          return (
            <li key={p.n}>
              <Link href={`/lessons?phase=${p.n}`}>
                <span className="n">Phase {p.n}</span>
                <span className="t">
                  {p.title}
                  {n ? <span className="sub">{n} {n === 1 ? "lesson" : "lessons"}</span> : null}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>

      <h2>By category</h2>
      <ul className="inline-links">
        {CATEGORIES.map((c) => (
          <li key={c}>
            <Link href={`/lessons?category=${encodeURIComponent(c)}`}>{c}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
