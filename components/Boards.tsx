import type { Block } from "@/lib/notion";
import { databaseIds, loadBoard } from "@/lib/boards";
import { addEntry, toggleCheck } from "./boardActions";
import EditableText from "./EditableText";

export default async function Boards({ tradeId, blocks }: { tradeId: string; blocks: Block[] }) {
  const ids = databaseIds(blocks);
  const boards = await Promise.all(
    ids.map((id) => loadBoard(id).catch((e: Error) => ({ error: e.message, databaseId: id }))),
  );

  return (
    <div className="prose" key={tradeId}>
      {ids.length === 0 ? (
        <p role="note">
          No database was found on this page. If your checklists and journal are linked views, Notion&rsquo;s API can&rsquo;t read
          them. In Notion, open the template and use an original database (&ldquo;Create new database&rdquo;) in that spot.
        </p>
      ) : null}
      {boards.map((board) =>
        "error" in board ? (
          <p key={board.databaseId} role="alert">
            Couldn&rsquo;t read a database on this page ({board.error}). In Notion, open the page, choose ••• → Connections,
            and make sure your connection is added.
          </p>
        ) : (
          <section key={board.databaseId}>
            <h2>{board.title}</h2>
            {board.rows.map((row) => (
              <div key={row.id} style={{ marginBottom: "1rem" }}>
                <strong>{row.title}</strong>
                {board.checks.map((name, i) => (
                  <form key={name} action={toggleCheck.bind(null, board.databaseId, row.id, name, !row.checked[i])}>
                    <button type="submit" aria-pressed={row.checked[i]}>
                      {row.checked[i] ? "☑" : "☐"} {name}
                    </button>
                  </form>
                ))}
                {row.body.map((b: { id: string; type: string; text: string; editedAt: string }) =>
                  b.type === "paragraph" ? (
                    <EditableText key={b.id} blockId={b.id} text={b.text} editedAt={b.editedAt}>
                      <p style={{ whiteSpace: "pre-wrap" }}>{b.text}</p>
                    </EditableText>
                  ) : (
                    <p key={b.id} style={{ whiteSpace: "pre-wrap" }}>{b.text}</p>
                  ),
                )}
              </div>
            ))}
            <form action={addEntry.bind(null, board.databaseId)} style={{ display: "grid", gap: "0.5rem" }}>
              <input name="title" required placeholder="New entry title" aria-label="Title" />
              <textarea name="body" rows={4} maxLength={2000} placeholder="Write here" aria-label="Text" />
              <button type="submit">Add to {board.title}</button>
            </form>
          </section>
        ),
      )}
    </div>
  );
}
