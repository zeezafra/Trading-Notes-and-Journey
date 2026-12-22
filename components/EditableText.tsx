"use client";

import { useState, useTransition } from "react";
import { saveText } from "./editActions";

// Shows the text as usual, with an Edit button that swaps it for a text box.
export default function EditableText({
  blockId, text, editedAt, children,
}: { blockId: string; text: string; editedAt: string; children?: React.ReactNode }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(text);
  const [current, setCurrent] = useState({ text, editedAt });
  const [message, setMessage] = useState("");
  const [pending, start] = useTransition();

  if (!editing) {
    return (
      <div>
        {current.text === text ? children : <p style={{ whiteSpace: "pre-wrap" }}>{current.text}</p>}
        <button type="button" onClick={() => { setValue(current.text); setMessage(""); setEditing(true); }}>Edit</button>
      </div>
    );
  }
  return (
    <div style={{ display: "grid", gap: "0.5rem" }}>
      <textarea value={value} onChange={(e) => setValue(e.target.value)} rows={5} maxLength={10000} aria-label="Edit text" />
      {message ? <p role="alert">{message}</p> : null}
      <div>
        <button
          type="button"
          disabled={pending || value === current.text}
          onClick={() =>
            start(async () => {
              const r = await saveText(blockId, value, current.text, current.editedAt);
              if (r.ok) { setCurrent({ text: value, editedAt: r.editedAt }); setEditing(false); }
              else setMessage(r.error); // what you typed stays in the box
            })
          }
        >
          {pending ? "Saving…" : "Save"}
        </button>{" "}
        <button type="button" disabled={pending} onClick={() => setEditing(false)}>Cancel</button>
      </div>
    </div>
  );
}
