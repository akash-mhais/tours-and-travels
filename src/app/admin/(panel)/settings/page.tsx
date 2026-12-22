import type { Metadata } from "next";
import {
  ActionButton,
  ActionForm,
  SelectField,
  SubmitButton,
  TextAreaField,
  TextField,
} from "@/components/admin/form";
import { ActiveBadge, Badge, DataTable, Disclosure, PageHeader, Panel, Td, Th } from "@/components/admin/ui";
import { saveBookingPolicy, saveCompanySettings, savePaymentSettings } from "@/lib/admin/actions/settings";
import { changeAdminRole, createAdminUser, resetAdminPassword, setAdminActive } from "@/lib/admin/actions/team";
import { ROLE_HINTS, ROLE_LABELS, ROLES, options } from "@/lib/admin/constants";
import { can, requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import {
  DEFAULT_SETTINGS,
  SETTING_KEYS,
  type BookingPolicy,
  type CompanySettings,
  type PaymentSettings,
} from "@/lib/settings";

// Every admin page reads the signed-in session, so it renders per request
// instead of from a prefetched shell (see Next.js `instant` segment config).
export const instant = false;

export const metadata: Metadata = { title: "Settings" };

const GRID = "grid gap-4 sm:grid-cols-2";

/** A stored settings document, layered over the defaults. Non-object values are ignored. */
function merge<T extends object>(defaults: T, stored: unknown): T {
  return stored && typeof stored === "object" && !Array.isArray(stored) ? { ...defaults, ...(stored as Partial<T>) } : defaults;
}

function lines(value: unknown): string {
  return Array.isArray(value) ? value.filter((v) => typeof v === "string").join("\n") : "";
}

export default async function SettingsPage() {
  const session = await requireAdmin("settings");
  const canTeam = can(session.role, "team");

  const [rows, team] = await Promise.all([
    db.siteSetting.findMany(),
    canTeam
      ? db.adminUser.findMany({
          orderBy: [{ isActive: "desc" }, { name: "asc" }],
          select: { id: true, name: true, email: true, role: true, isActive: true, lastLoginAt: true },
        })
      : [],
  ]);
  const byKey = new Map(rows.map((row) => [row.key, row.value as unknown]));
  const company = merge<CompanySettings>(DEFAULT_SETTINGS.company, byKey.get(SETTING_KEYS.company));
  const policy = merge<BookingPolicy>(DEFAULT_SETTINGS.bookingPolicy, byKey.get(SETTING_KEYS.bookingPolicy));
  const payment = merge<PaymentSettings>(DEFAULT_SETTINGS.payment, byKey.get(SETTING_KEYS.payment));
  const roleOptions = options(ROLES, ROLE_LABELS);

  return (
    <>
      <PageHeader
        title="Settings"
        description="Company details, booking policies and payment information shown across the website, plus the team that can sign in here."
      />

      <div className="space-y-6">
        <Panel title="Company information" description="Shown in the website header, footer, contact page and booking confirmations.">
          <ActionForm action={saveCompanySettings} className={GRID} aria-label="Company information">
            <TextField label="Company name" name="name" required maxLength={120} defaultValue={company.name} />
            <TextField
              label="Short name"
              name="shortName"
              required
              maxLength={40}
              defaultValue={company.shortName}
              hint="Used in the logo and this dashboard."
            />
            <TextField label="Tagline" name="tagline" maxLength={200} defaultValue={company.tagline} className="sm:col-span-2" />
            <TextField label="Phone" name="phone" type="tel" required defaultValue={company.phone} autoComplete="off" />
            <TextField
              label="Alternate phone"
              name="altPhone"
              type="tel"
              defaultValue={company.altPhone}
              hint="Optional."
              autoComplete="off"
            />
            <TextField
              label="WhatsApp number"
              name="whatsapp"
              type="tel"
              required
              defaultValue={company.whatsapp}
              hint="Include the country code, e.g. +91 98765 43210."
              autoComplete="off"
            />
            <TextField label="Email" name="email" type="email" required defaultValue={company.email} autoComplete="off" />
            <TextAreaField
              label="Address"
              name="address"
              rows={2}
              required
              maxLength={300}
              defaultValue={company.address}
              className="sm:col-span-2"
            />
            <TextField
              label="Google Maps link"
              name="mapUrl"
              type="url"
              defaultValue={company.mapUrl}
              hint="The link customers open for directions to your office."
            />
            <TextField label="Opening hours" name="hours" maxLength={120} defaultValue={company.hours} />
            <TextField label="Facebook page" name="facebook" type="url" defaultValue={company.facebook} placeholder="https://…" />
            <TextField label="Instagram profile" name="instagram" type="url" defaultValue={company.instagram} placeholder="https://…" />
            <TextField label="YouTube channel" name="youtube" type="url" defaultValue={company.youtube} placeholder="https://…" />
            <TextField
              label="Booking reference prefix"
              name="bookingPrefix"
              required
              maxLength={6}
              defaultValue={company.bookingPrefix}
              hint="2–6 letters or numbers at the start of every new reference, e.g. SS-261222-AB3CD."
              autoCapitalize="characters"
              spellCheck={false}
            />
            <div className="col-span-full">
              <SubmitButton>Save company details</SubmitButton>
            </div>
          </ActionForm>
        </Panel>

        <Panel title="Booking policies" description="Shown to customers while they book and on their confirmation.">
          <ActionForm action={saveBookingPolicy} className={`${GRID} lg:grid-cols-3`} aria-label="Booking policies">
            <TextField
              label="Free waiting at airports (minutes)"
              name="airportFreeWaitingMinutes"
              type="number"
              min={0}
              max={600}
              required
              defaultValue={policy.airportFreeWaitingMinutes}
            />
            <TextField
              label="Free waiting at stations (minutes)"
              name="railwayFreeWaitingMinutes"
              type="number"
              min={0}
              max={600}
              required
              defaultValue={policy.railwayFreeWaitingMinutes}
            />
            <TextField
              label="Advance payment (%)"
              name="advancePercent"
              type="number"
              min={0}
              max={100}
              required
              defaultValue={policy.advancePercent}
              hint="Share of the fare requested after confirmation."
            />
            <TextAreaField
              label="Cancellation policy"
              name="cancellation"
              rows={3}
              maxLength={1000}
              defaultValue={policy.cancellation}
              className="col-span-full"
            />
            <TextAreaField
              label="Notes shown with every fare"
              name="notes"
              rows={6}
              defaultValue={lines(policy.notes)}
              hint="One per line."
              className="col-span-full"
            />
            <div className="col-span-full">
              <SubmitButton>Save booking policies</SubmitButton>
            </div>
          </ActionForm>
        </Panel>

        <Panel
          title="Payment configuration"
          description="How customers pay you. Payments are recorded by hand on each booking; nothing is charged online."
        >
          <ActionForm action={savePaymentSettings} className={GRID} aria-label="Payment configuration">
            <TextField
              label="UPI ID"
              name="upiId"
              maxLength={80}
              defaultValue={payment.upiId}
              hint="e.g. yourname@bank. Leave blank to hide UPI details."
              spellCheck={false}
              autoComplete="off"
            />
            <TextField
              label="Payee name"
              name="payeeName"
              maxLength={80}
              defaultValue={payment.payeeName}
              hint="The name customers see when they pay by UPI."
              autoComplete="off"
            />
            <TextAreaField
              label="Accepted payment methods"
              name="acceptedMethods"
              rows={4}
              defaultValue={lines(payment.acceptedMethods)}
              hint="One per line, e.g. Cash, UPI, Bank transfer."
            />
            <TextAreaField label="Payment note" name="note" rows={4} maxLength={500} defaultValue={payment.note} />
            <div className="col-span-full">
              <SubmitButton>Save payment settings</SubmitButton>
            </div>
          </ActionForm>
        </Panel>

        {canTeam ? (
          <Panel
            id="team"
            title="Team"
            description="People who can sign in to this dashboard. Deactivating someone signs them out immediately."
            padded={false}
          >
            <DataTable
              caption="Team members"
              minWidth="52rem"
              head={
                <>
                  <Th>Name</Th>
                  <Th>Role</Th>
                  <Th>Last sign-in (IST)</Th>
                  <Th>Status</Th>
                  <Th>Actions</Th>
                </>
              }
            >
              {team.map((member) => {
                const isSelf = member.id === session.id;
                return (
                  <tr key={member.id}>
                    <Td>
                      <span className="font-semibold">{member.name}</span>
                      {isSelf ? (
                        <span className="ml-2">
                          <Badge tone="info">You</Badge>
                        </span>
                      ) : null}
                      <span className="block break-all text-xs text-muted">{member.email}</span>
                    </Td>
                    <Td>
                      {isSelf ? (
                        <>
                          {ROLE_LABELS[member.role]}
                          <span className="block text-xs text-muted">You cannot change your own role.</span>
                        </>
                      ) : (
                        <ActionForm
                          action={changeAdminRole}
                          hidden={{ id: member.id }}
                          messagePosition="bottom"
                          className="flex flex-wrap items-center gap-2"
                          aria-label={`Change role for ${member.name}`}
                        >
                          <label htmlFor={`role-${member.id}`} className="sr-only">
                            Role for {member.name}
                          </label>
                          <select
                            id={`role-${member.id}`}
                            name="role"
                            defaultValue={member.role}
                            className="field w-auto! py-1.5! text-sm!"
                          >
                            {roleOptions.map((o) => (
                              <option key={o.value} value={o.value}>
                                {o.label}
                              </option>
                            ))}
                          </select>
                          <SubmitButton variant="ghost" className="border border-line">
                            Update
                          </SubmitButton>
                        </ActionForm>
                      )}
                    </Td>
                    <Td className="whitespace-nowrap text-xs text-body">
                      {member.lastLoginAt ? formatDateTime(member.lastLoginAt) : "Never"}
                    </Td>
                    <Td>
                      <ActiveBadge active={member.isActive} off="Deactivated" />
                    </Td>
                    <Td>
                      <div className="flex min-w-[15rem] flex-col items-start gap-2">
                        <Disclosure summary="Reset password">
                          <ActionForm
                            action={resetAdminPassword}
                            hidden={{ id: member.id }}
                            resetOnSuccess
                            className="space-y-3"
                            aria-label={`Reset password for ${member.name}`}
                          >
                            <TextField
                              label="New password"
                              name="password"
                              type="password"
                              required
                              minLength={10}
                              autoComplete="new-password"
                              hint="At least 10 characters. Share it privately; they can change it under My account."
                            />
                            <SubmitButton variant="ink">Set new password</SubmitButton>
                          </ActionForm>
                        </Disclosure>
                        {isSelf ? null : member.isActive ? (
                          <ActionButton
                            action={setAdminActive}
                            fields={{ id: member.id, value: "false" }}
                            confirm={`Deactivate ${member.name}? They will be signed out.`}
                            confirmLabel="Yes, deactivate"
                            tone="danger"
                          >
                            Deactivate
                          </ActionButton>
                        ) : (
                          <ActionButton action={setAdminActive} fields={{ id: member.id, value: "true" }}>
                            Reactivate
                          </ActionButton>
                        )}
                      </div>
                    </Td>
                  </tr>
                );
              })}
            </DataTable>

            <div className="border-t border-line p-5">
              <Disclosure summary="Add a team member" tone="add">
                <ActionForm action={createAdminUser} resetOnSuccess className={GRID} aria-label="Add a team member">
                  <TextField label="Full name" name="name" required maxLength={80} autoComplete="off" />
                  <TextField label="Email" name="email" type="email" required autoComplete="off" hint="They sign in with this." />
                  <SelectField label="Role" name="role" options={roleOptions} defaultValue="STAFF" />
                  <TextField
                    label="Initial password"
                    name="password"
                    type="password"
                    required
                    minLength={10}
                    autoComplete="new-password"
                    hint="At least 10 characters."
                  />
                  <ul className="col-span-full space-y-0.5 text-xs text-muted">
                    {ROLES.map((role) => (
                      <li key={role}>
                        <span className="font-semibold text-body">{ROLE_LABELS[role]}:</span> {ROLE_HINTS[role]}
                      </li>
                    ))}
                  </ul>
                  <div className="col-span-full">
                    <SubmitButton>Add team member</SubmitButton>
                  </div>
                </ActionForm>
              </Disclosure>
            </div>
          </Panel>
        ) : null}
      </div>
    </>
  );
}
