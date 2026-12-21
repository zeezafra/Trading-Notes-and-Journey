import type { Metadata } from "next";
import { notFound } from "next/navigation";
import NotionPageView from "@/components/NotionPageView";
import SyncError from "@/components/SyncError";
import { NotionError, getPage, getPageWithBlocks, pageTitle, referencePageIds, stripDashes } from "@/lib/notion";

export const dynamic = "force-dynamic";

const allowed = new Set(referencePageIds.map(stripDashes));

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  if (!allowed.has(id)) return {};
  try {
    return { title: pageTitle(await getPage(id)) };
  } catch {
    return {};
  }
}

export default async function ReferenceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!allowed.has(id)) notFound();

  try {
    const { page, blocks } = await getPageWithBlocks(id);
    return (
      <NotionPageView
        page={page}
        blocks={blocks}
        crumbs={[{ label: "Reference", href: "/reference" }, { label: pageTitle(page) }]}
      />
    );
  } catch (error) {
    if (error instanceof NotionError && (error.status === 404 || error.status === 400)) notFound();
    return <SyncError error={error} />;
  }
}
