import type { Metadata } from "next";
import EntryForm from "@/components/EntryForm";
import SyncError from "@/components/SyncError";
import { loadAll } from "@/lib/boards";

export const metadata: Metadata = { title: "Checklists" };
export const dynamic = "force-dynamic";

export default async function ChecklistsPage() {
  let data;
  try {
    data = await loadAll("checklists");
  } catch (error) {
    return (
      <SyncError
        error={error}
        notFoundHint="The connection can't see your Trade Checklists database. In Notion, open it, choose •••, then Connections, and add your connection."
      />
    );
  }
  const blank = data.schema.map((f) => ({ ...f, value: f.type === "checkbox" ? false : "" }));
  return (
    <div className="prose wide">
      <h1>Trade checklists</h1>
      <p className="lead">Fill one in before every trade. No checklist, no trade.</p>
      <h2>New checklist</h2>
      <EntryForm boardKey="checklists" tradeId="" rowId="" fields={blank} label="Add checklist" />
      <h2>Recent checklists</h2>
      {data.rows.length ? (
        data.rows.map((r) => (
          <EntryForm key={r.id} boardKey="checklists" tradeId="" rowId={r.id} fields={r.fields} label="Save changes" />
        ))
      ) : (
        <p className="note">No checklists yet.</p>
      )}
    </div>
  );
}
