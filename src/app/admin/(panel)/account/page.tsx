import type { Metadata } from "next";
import { ActionForm, SubmitButton, TextField } from "@/components/admin/form";
import { Detail, DetailList, PageHeader, Panel } from "@/components/admin/ui";
import { changeOwnPassword } from "@/lib/admin/actions/auth";
import { ROLE_HINTS, ROLE_LABELS } from "@/lib/admin/constants";
import { requireAdmin } from "@/lib/auth";

// Every admin page reads the signed-in session, so it renders per request
// instead of from a prefetched shell (see Next.js `instant` segment config).
export const instant = false;

export const metadata: Metadata = { title: "My account" };

export default async function AccountPage() {
  const session = await requireAdmin();
  return (
    <>
      <PageHeader title="My account" description="Your sign-in details for this dashboard." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Profile" description="Ask an owner if your name, email or role needs to change.">
          <DetailList columns={1}>
            <Detail label="Name">{session.name}</Detail>
            <Detail label="Email">{session.email}</Detail>
            <Detail label="Role">
              {ROLE_LABELS[session.role]}
              <span className="block text-xs text-muted">{ROLE_HINTS[session.role]}</span>
            </Detail>
          </DetailList>
        </Panel>

        <Panel title="Change password">
          <ActionForm action={changeOwnPassword} resetOnSuccess className="space-y-4" aria-label="Change password">
            <TextField
              label="Current password"
              name="currentPassword"
              type="password"
              required
              autoComplete="current-password"
            />
            <TextField
              label="New password"
              name="newPassword"
              type="password"
              required
              minLength={10}
              autoComplete="new-password"
              hint="At least 10 characters."
            />
            <TextField
              label="Confirm new password"
              name="confirmPassword"
              type="password"
              required
              minLength={10}
              autoComplete="new-password"
            />
            <SubmitButton>Update password</SubmitButton>
          </ActionForm>
        </Panel>
      </div>
    </>
  );
}
