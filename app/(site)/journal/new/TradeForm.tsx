"use client";

import { startTransition, useActionState, useState } from "react";
import { addTrade } from "./actions";

export default function TradeForm() {
  const [error, action, pending] = useActionState(addTrade, "");
  const [tooBig, setTooBig] = useState(false);
  const field = { display: "grid", gap: "0.3rem", marginBottom: "1rem" } as const;
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Manila" });

  return (
    // onSubmit (not action=) keeps what you typed if saving fails
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
    >
      <label style={field}>Name <input name="name" required placeholder="EURUSD long" /></label>
      <label style={field}>Date <input type="date" name="date" required defaultValue={today} /></label>
      <label style={field}>Account <select name="mode"><option>Demo</option><option>Real</option></select></label>
      <label style={field}>
        Result
        <select name="result">
          <option value="">Not yet</option><option>Win</option><option>Loss</option><option>Breakeven</option>
        </select>
      </label>
      <label style={field}>Notes <textarea name="notes" rows={6} maxLength={10000} /></label>
      <label style={field}>
        Screenshot (up to 4 MB)
        <input
          type="file"
          name="shot"
          accept="image/png,image/jpeg,image/webp"
          onChange={(e) => setTooBig((e.target.files?.[0]?.size ?? 0) > 4_000_000)}
        />
      </label>
      {tooBig || error ? <p role="alert">{tooBig ? "That screenshot is over 4 MB." : error}</p> : null}
      <button type="submit" disabled={pending || tooBig}>{pending ? "Saving…" : "Save trade"}</button>
    </form>
  );
}
