import type { Lesson } from "./notion";
import { PHASES } from "./site";

export type SluggedLesson = Lesson & { slug: string };

export function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/&/g, " and ")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80) || "lesson"
  );
}

/** Adds a URL slug to each lesson. Duplicate titles get -2, -3, and so on. */
export function withSlugs(lessons: Lesson[]): SluggedLesson[] {
  const seen = new Map<string, number>();
  return lessons.map((l) => {
    const base = slugify(l.title);
    const n = (seen.get(base) ?? 0) + 1;
    seen.set(base, n);
    return { ...l, slug: n === 1 ? base : `${base}-${n}` };
  });
}

export function phaseNumber(phase: string | null): number | null {
  return PHASES.find((p) => p.notion === phase)?.n ?? null;
}

/** Previous and next lesson in Day order (the list arrives sorted by Day). */
export function neighbors(list: SluggedLesson[], current: SluggedLesson) {
  const i = list.findIndex((l) => l.id === current.id);
  return {
    prev: i > 0 ? list[i - 1] : null,
    next: i >= 0 && i < list.length - 1 ? list[i + 1] : null,
  };
}

/** Lessons that share tags with the current one, most shared tags first. */
export function relatedLessons(list: SluggedLesson[], current: SluggedLesson, limit = 5) {
  const mine = new Set(current.tags);
  return list
    .filter((l) => l.id !== current.id)
    .map((lesson) => ({ lesson, shared: lesson.tags.filter((t) => mine.has(t)) }))
    .filter((x) => x.shared.length > 0)
    .sort(
      (a, b) =>
        b.shared.length - a.shared.length ||
        Number(b.lesson.category === current.category) - Number(a.lesson.category === current.category) ||
        (a.lesson.day ?? 1e9) - (b.lesson.day ?? 1e9),
    )
    .slice(0, limit);
}

/** Pulls the first number out of text like "Day 18" or "18". */
export function parseDay(text: string): number | null {
  const m = text.match(/\d+/);
  return m ? Number(m[0]) : null;
}

export function formatDate(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" }).format(d);
}
