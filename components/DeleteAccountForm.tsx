"use client";

import { Trash2 } from "lucide-react";
import { deleteAccountAction } from "@/app/actions";
import { useFormAction } from "./useFormAction";

/** Asks for the username or password again before the account is deleted. */
export default function DeleteAccountForm() {
  const [state, onSubmit, pending] = useFormAction(deleteAccountAction);

  return (
    <form onSubmit={onSubmit} className="form">
      <label className="field">
        <span className="label">Type your password (or username) to confirm</span>
        <input
          className="input"
          type="password"
          name="confirm"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          required
        />
      </label>
      {state.error && (
        <p className="error" role="alert">
          {state.error}
        </p>
      )}
      <button className="btn line danger" disabled={pending}>
        <Trash2 size={16} aria-hidden /> {pending ? "Deleting…" : "Delete my account"}
      </button>
    </form>
  );
}
