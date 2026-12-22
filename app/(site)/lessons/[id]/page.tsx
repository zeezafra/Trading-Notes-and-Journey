import type { Metadata } from "next";
import { notFound } from "next/navigation";
import NotionPageView from "@/components/NotionPageView";
import SyncError from "@/components/SyncError";
import { NotionError, getPage, getPageWithBlocks, pageTitle } from "@/lib/notion";

export const dynamic = "force-dynamic";

const ID = /^[0-9a-f]{32}$/i;

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  if (!ID.test(id)) return {};
  try {
    return { title: pageTitle(await getPage(id)) };
  } catch {
    return {};
  }
}

export default async function LessonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!ID.test(id)) notFound();

  try {
    const { page, blocks } = await getPageWithBlocks(id);
    return <NotionPageView page={page} blocks={blocks} backHref="/lessons" backLabel="All lessons" />;
  } catch (error) {
    if (error instanceof NotionError && (error.status === 404 || error.status === 400)) notFound();
    return <SyncError error={error} />;
  }
}
