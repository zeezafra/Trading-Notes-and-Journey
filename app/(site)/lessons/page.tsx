import type { Metadata } from "next";
import Link from "next/link";
import SyncError from "@/components/SyncError";
import { getLessons } from "@/lib/notion";
import { withSlugs, type SluggedLesson } from "@/lib/lessons";
import { CATEGORIES, PHASES } from "@/lib/site";

export const metadata: Metadata = { title: "Lessons" };
export const dynamic = "force-dynamic"; // Notion responses are cached by fetch, not by the build

type Filters = { phase?: string; category?: string; tag?: string };

function hrefFor(f: Filters): string {
  const q = new URLSearchParams();
  if (f.phase) q.set("phase", f.phase);
  if (f.category) q.set("category", f.category);
  if (f.tag) q.set("tag", f.tag);
  const s = q.toString();
  return s ? `/lessons?${s}` : "/lessons";
}

function apply(lessons: SluggedLesson[], f: Filters, skip?: keyof Filters): SluggedLesson[] {
  const phase = PHASES.find((p) => String(p.n) === f.phase);
  return lessons.filter(
    (l) =>
      (skip === "phase" || !phase || l.phase === phase.notion) &&
      (skip === "category" || !f.category || l.category === f.category) &&
      (skip === "tag" || !f.tag || l.tags.includes(f.tag)),
  );
}

type Option = { value: string; label: string; count: number };

function FilterGroup({
  name,
  field,
  options,
  filters,
}: {
  name: string;
  field: keyof Filters;
  options: Option[];
  filters: Filters;
}) {
  const selected = filters[field];
  const selectedLabel = options.find((o) => o.value === selected)?.label ?? selected;
  return (
    <details className="filter" open={Boolean(selected)}>
      <summary>{selected ? `${name}: ${selectedLabel}` : name}</summary>
      <ul className="inline-links">
        {options.map((o) => {
          const isSelected = o.value === selected;
          return (
            <li key={o.value}>
              <Link
                href={hrefFor({ ...filters, [field]: isSelected ? undefined : o.value })}
                aria-current={isSelected ? "true" : undefined}
              >
                {o.label} <span className="count">{o.count}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </details>
  );
}

export default async function LessonsPage({
  searchParams,
}: {
  searchParams: Promise<Filters>;
}) {
  const filters = await searchParams;

  let all: SluggedLesson[];
  try {
    all = withSlugs(await getLessons());
  } catch (error) {
    return <SyncError error={error} />;
  }

  const filtered = apply(all, filters);
  const hasFilter = Boolean(filters.phase || filters.category || filters.tag);

  const count = (list: SluggedLesson[], test: (l: SluggedLesson) => boolean) => list.filter(test).length;

  const phaseOptions: Option[] = PHASES.map((p) => ({
    value: String(p.n),
    label: `Phase ${p.n}`,
    count: count(apply(all, filters, "phase"), (l) => l.phase === p.notion),
  })).filter((o) => o.count > 0 || o.value === filters.phase);

  const categoryOptions: Option[] = CATEGORIES.map((c) => ({
    value: c,
    label: c,
    count: count(apply(all, filters, "category"), (l) => l.category === c),
  })).filter((o) => o.count > 0 || o.value === filters.category);

  const tagCounts = new Map<string, number>();
  for (const l of apply(all, filters, "tag")) for (const t of l.tags) tagCounts.set(t, (tagCounts.get(t) ?? 0) + 1);
  if (filters.tag && !tagCounts.has(filters.tag)) tagCounts.set(filters.tag, 0);
  const tagOptions: Option[] = [...tagCounts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([value, n]) => ({ value, label: value, count: n }));

  return (
    <div className="prose wide">
      <h1>Lessons</h1>
      <p className="lead">
        {hasFilter ? `${filtered.length} of ${all.length} lessons match.` : `${all.length} lessons, from Day 1 onward.`}{" "}
        {hasFilter ? <Link href="/lessons">Clear filters</Link> : null}
      </p>

      <div className="filters">
        <FilterGroup name="Phase" field="phase" options={phaseOptions} filters={filters} />
        <FilterGroup name="Category" field="category" options={categoryOptions} filters={filters} />
        <FilterGroup name="Tag" field="tag" options={tagOptions} filters={filters} />
      </div>

      {filtered.length ? (
        <ul className="ledger">
          {filtered.map((l) => (
            <li key={l.id}>
              <Link href={`/lessons/${l.slug}`}>
                <span className="n">{l.category ?? ""}</span>
                <span className="t">{l.title}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="note">No lessons match these filters. <Link href="/lessons">Clear filters</Link></p>
      )}
    </div>
  );
}
