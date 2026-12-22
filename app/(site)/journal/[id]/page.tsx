import type { Metadata } from "next";
import { notFound } from "next/navigation";
import NotionPageView from "@/components/NotionPageView";
import Boards from "@/components/Boards";
import SyncError from "@/components/SyncError";
import { formatDate } from "@/lib/lessons";
import { NotionError, getPageWithBlocks, getTrades, type Trade } from "@/lib/notion";

export const dynamic = "force-dynamic";

const ID = /^[0-9a-f]{32}$/i;

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  try {
    const trade = (await getTrades()).find((t) => t.id === id.toLowerCase());
    return trade ? { title: trade.name } : {};
  } catch {
    return {};
  }
}

export default async function TradePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!ID.test(id)) notFound();

  let trade: Trade | undefined;
  try {
    trade = (await getTrades()).find((t) => t.id === id.toLowerCase());
  } catch (error) {
    return <SyncError error={error} />;
  }
  if (!trade) notFound(); // only pages from the Trade database are shown here

  try {
    const { page, blocks } = await getPageWithBlocks(trade.id);
    const facts = [
      trade.date ? { label: "Date", value: formatDate(trade.date) } : null,
      trade.result ? { label: "Result", value: trade.result } : null,
      trade.mode ? { label: "Account", value: trade.mode } : null,
    ].filter((f): f is { label: string; value: string } => f !== null);

    return (
      <>
  <NotionPageView
          page={page}
          blocks={blocks}
          facts={facts}
          editable
          crumbs={[{ label: "Journal", href: "/journal" }, { label: trade.name }]}
        />
        <Boards tradeId={trade.id} blocks={blocks} />
      </>
    );
  } catch (error) {
    if (error instanceof NotionError && (error.status === 404 || error.status === 400)) notFound();
    return <SyncError error={error} />;
  }
}
