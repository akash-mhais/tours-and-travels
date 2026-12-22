"use client";

import { login } from "@/lib/admin/actions/auth";
import { ActionForm, SubmitButton, TextField } from "./form";

export function LoginForm() {
  return (
    <ActionForm action={login} className="space-y-4" aria-label="Sign in">
      <TextField label="Email" name="email" type="email" autoComplete="username" required autoFocus />
      <TextField label="Password" name="password" type="password" autoComplete="current-password" required />
      <SubmitButton size="md" className="w-full" pendingLabel="Signing in…">
        Sign in
      </SubmitButton>
    </ActionForm>
  );
}
