import type { Block } from "@/lib/notion";
import { databaseIds, loadBoard } from "@/lib/boards";
import { addEntry, toggleCheck } from "./boardActions";

export default async function Boards({ tradeId, blocks }: { tradeId: string; blocks: Block[] }) {
  const boards = await Promise.all(databaseIds(blocks).map((id) => loadBoard(id).catch((e) => (console.error(e), null))));

  return (
    <div className="prose" key={tradeId}>
      {boards.map((board) =>
        board ? (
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
                {row.body ? <p style={{ whiteSpace: "pre-wrap" }}>{row.body}</p> : null}
              </div>
            ))}
            <form action={addEntry.bind(null, board.databaseId)} style={{ display: "grid", gap: "0.5rem" }}>
              <input name="title" required placeholder="New entry title" aria-label="Title" />
              <textarea name="body" rows={4} maxLength={2000} placeholder="Write here" aria-label="Text" />
              <button type="submit">Add to {board.title}</button>
            </form>
          </section>
        ) : null,
      )}
    </div>
  );
}
