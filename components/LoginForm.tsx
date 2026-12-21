"use client";

import { useActionState } from "react";
import { login, type LoginState } from "@/app/login/actions";

export default function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, undefined);

  return (
    <form action={action} className="loginform">
      <input type="hidden" name="next" value={next} />
      <label htmlFor="password">Password</label>
      <input
        id="password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        autoFocus
        aria-describedby={state?.error ? "login-error" : undefined}
      />
      {state?.error ? (
        <p id="login-error" className="error" role="alert">{state.error}</p>
      ) : null}
      <button type="submit" className="primary" disabled={pending}>
        {pending ? "Checking" : "Open notes"}
      </button>
    </form>
  );
}
