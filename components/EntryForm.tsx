"use client";

import { startTransition, useState } from "react";
import { saveEntry } from "./boardActions";
import type { BoardKey, Field } from "@/lib/boards";

export default function EntryForm({
  boardKey, tradeId, rowId, fields, label,
}: { boardKey: BoardKey; tradeId: string; rowId: string; fields: Field[]; label: string }) {
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  return (
    <form
      style={{ display: "grid", gap: "0.6rem", marginBottom: "1.5rem", padding: "0.8rem", border: "1px solid var(--rule)", borderRadius: 4 }}
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const data = new FormData(form);
        setPending(true);
        setMessage("");
        startTransition(async () => {
          const r = await saveEntry(boardKey, tradeId, rowId, data);
          setPending(false);
          if (r.ok) { setMessage("Saved."); if (!rowId) form.reset(); }
          else setMessage(r.error); // what you typed stays in the form
        });
      }}
    >
      {fields.map((f) => {
        const name = `f:${f.name}`;
        const id = `${rowId || "new"}-${boardKey}-${f.name}`;
        return (
          <label key={f.name} htmlFor={id} style={{ display: "grid", gap: "0.2rem" }}>
            {f.type === "checkbox" ? null : <span>{f.name}</span>}
            {f.type === "checkbox" ? (
              <span><input id={id} type="checkbox" name={name} defaultChecked={Boolean(f.value)} /> {f.name}</span>
            ) : f.type === "select" ? (
              <select id={id} name={name} defaultValue={String(f.value)}>
                <option value="">—</option>
                {f.options.map((o) => <option key={o}>{o}</option>)}
              </select>
            ) : f.type === "rich_text" ? (
              <textarea id={id} name={name} rows={3} defaultValue={String(f.value)} />
            ) : (
              <input id={id} name={name} required={f.type === "title"} defaultValue={String(f.value)}
                type={f.type === "number" ? "number" : f.type === "date" ? "date" : "text"} step="any" />
            )}
          </label>
        );
      })}
      {message ? <p role="status">{message}</p> : null}
      <div><button type="submit" disabled={pending}>{pending ? "Saving…" : label}</button></div>
    </form>
  );
}
