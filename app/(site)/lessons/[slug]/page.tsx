import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import NotionPageView from "@/components/NotionPageView";
import SyncError from "@/components/SyncError";
import {
  NotionError,
  getLessons,
  getPage,
  getPageWithBlocks,
  pageTitle,
  referencePageIds,
  stripDashes,
} from "@/lib/notion";
import { neighbors, relatedLessons, withSlugs, type SluggedLesson } from "@/lib/lessons";

export const dynamic = "force-dynamic";

const ID = /^[0-9a-f]{32}$/i;
const referenceIds = new Set(referencePageIds.map(stripDashes));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  try {
    const lesson = withSlugs(await getLessons()).find((l) => l.slug === slug);
    if (lesson) return { title: lesson.title };
    if (ID.test(slug)) return { title: pageTitle(await getPage(slug)) };
  } catch {
    // The page itself shows the error.
  }
  return {};
}

// A page that isn't a lesson, reached through a link inside your notes.
async function OtherPage({ id }: { id: string }) {
  try {
    const { page, blocks } = await getPageWithBlocks(id);
    return <NotionPageView page={page} blocks={blocks} crumbs={[{ label: "Lessons", href: "/lessons" }, { label: pageTitle(page) }]} />;
  } catch (error) {
    if (error instanceof NotionError && (error.status === 404 || error.status === 400)) notFound();
    return <SyncError error={error} />;
  }
}

export default async function LessonPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  let lessons: SluggedLesson[];
  try {
    lessons = withSlugs(await getLessons());
  } catch (error) {
    return <SyncError error={error} />;
  }

  const lesson = lessons.find((l) => l.slug === slug);

  if (!lesson) {
    if (!ID.test(slug)) notFound();
    const id = slug.toLowerCase();
    const byId = lessons.find((l) => l.id === id);
    if (byId) redirect(`/lessons/${byId.slug}`); // old or in-note links by ID land on the readable URL
    if (referenceIds.has(id)) redirect(`/reference/${id}`);
    return <OtherPage id={id} />;
  }

  try {
    const { page, blocks } = await getPageWithBlocks(lesson.id);
    const { prev, next } = neighbors(lessons, lesson);
    return (
      <NotionPageView
        page={page}
        blocks={blocks}
        lesson={lesson}
        prev={prev}
        next={next}
        related={relatedLessons(lessons, lesson)}
        crumbs={[{ label: "Lessons", href: "/lessons" }, { label: lesson.title }]}
      />
    );
  } catch (error) {
    if (error instanceof NotionError && (error.status === 404 || error.status === 400)) notFound();
    return <SyncError error={error} />;
  }
}
