/* eslint-disable @typescript-eslint/no-explicit-any */
import { BOARDS, loadBoard, type BoardKey } from "@/lib/boards";
import EntryForm from "./EntryForm";

export default async function Boards({ tradeId, page }: { tradeId: string; page: any }) {
  const keys = Object.keys(BOARDS) as BoardKey[];
  const boards = await Promise.all(
    keys.map((key) => loadBoard(key, page).catch((e: Error) => ({ key, error: e.message }))),
  );

  return (
    <div className="prose" key={tradeId}>
      {boards.map((board) =>
        "error" in board ? (
          <p key={board.key} role="alert">
            Couldn&rsquo;t load {BOARDS[board.key].title} ({board.error}). In Notion, open that database, choose ••• → Connections
            and add your connection.
          </p>
        ) : (
          <section key={board.key}>
            <h2>{board.title}</h2>
            {board.rows.map((row) => (
              <EntryForm key={row.id} boardKey={board.key} tradeId={tradeId} rowId={row.id} fields={row.fields} label="Save changes" />
            ))}
            <h3>Add new</h3>
            <EntryForm boardKey={board.key} tradeId={tradeId} rowId="" fields={board.fields} label={`Add to ${board.title}`} />
          </section>
        ),
      )}
    </div>
  );
}
