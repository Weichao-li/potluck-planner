"use client";

import Link from "next/link";
import { login, signup } from "@/app/actions";
import { LIMITS } from "@/lib/limits";
import { useFormAction } from "./useFormAction";

export default function AuthForm({ mode, join }: { mode: "login" | "signup"; join?: string }) {
  const [state, onSubmit, pending] = useFormAction(mode === "login" ? login : signup);
  const q = join ? `?join=${encodeURIComponent(join)}` : "";

  return (
    <form onSubmit={onSubmit} className="form">
      {join && <input type="hidden" name="join" value={join} />}
      {mode === "signup" && (
        <label className="field">
          <span className="label">Your name</span>
          <input
            className="input"
            name="name"
            autoComplete="name"
            placeholder="Alex Lim"
            required
            maxLength={LIMITS.name}
          />
          <span className="hint">Shown next to the dishes you bring.</span>
        </label>
      )}
      <label className="field">
        <span className="label">Username</span>
        <input
          className="input"
          name="username"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          required
          minLength={3}
          maxLength={LIMITS.username}
        />
      </label>
      <label className="field">
        <span className="label">Password</span>
        <input
          className="input"
          type="password"
          name="password"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          required
          minLength={mode === "signup" ? LIMITS.passwordMin : 1}
        />
        {mode === "signup" && <span className="hint">At least {LIMITS.passwordMin} characters.</span>}
      </label>
      {state.error && (
        <p className="error" role="alert">
          {state.error}
        </p>
      )}
      <button className="btn block" disabled={pending}>
        {pending ? "One moment…" : mode === "login" ? "Log in" : join ? "Join the potluck" : "Create account"}
      </button>
      <p className="hint">
        {mode === "login" ? (
          <>
            New here? <Link href={`/signup${q}`}>Create an account</Link>
          </>
        ) : (
          <>
            Already have an account? <Link href={`/login${q}`}>Log in</Link>
          </>
        )}
      </p>
      {mode === "signup" && (
        <p className="hint">
          Only people at your table see what you share. <Link href="/privacy">How your data is kept</Link>
        </p>
      )}
    </form>
  );
}
