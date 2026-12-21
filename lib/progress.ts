import { parseDay, type SluggedLesson } from "./lessons";
import type { LogEntry } from "./notion";

export type Progress = {
  totalDays: number;
  furthestDay: number | null; // highest day number found in the Consistency Log
  daysLogged: number;
  next: SluggedLesson | null; // first lesson after the furthest day
  perPhase: Map<string, number>; // lessons per Phase (Notion name)
};

export function computeProgress(lessons: SluggedLesson[], log: LogEntry[]): Progress {
  const dayNumbers = lessons.map((l) => l.day).filter((d): d is number => d !== null);
  // Day is a decimal field in Notion, so round down in case something like 29.5 exists.
  const totalDays = dayNumbers.length ? Math.floor(Math.max(...dayNumbers)) : lessons.length;

  const logged = log.map((e) => parseDay(e.day) ?? parseDay(e.entry)).filter((n): n is number => n !== null);
  const furthestDay = logged.length ? Math.max(...logged) : null;

  const next =
    lessons.find((l) => l.day !== null && (furthestDay === null || l.day > furthestDay)) ?? null;

  const perPhase = new Map<string, number>();
  for (const l of lessons) if (l.phase) perPhase.set(l.phase, (perPhase.get(l.phase) ?? 0) + 1);

  return { totalDays, furthestDay, daysLogged: log.length, next, perPhase };
}
