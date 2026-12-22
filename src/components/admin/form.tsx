"use client";

import {
  Fragment,
  createContext,
  startTransition,
  use,
  useActionState,
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentProps,
  type FormEvent,
  type ReactNode,
} from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import type { ActionState, FormAction, Option, OptionGroup } from "@/lib/admin/types";

// ── Form state shared with the fields inside an ActionForm ───────────────────

type FormContextValue = { state: ActionState; pending: boolean; readOnly: boolean };

const FormContext = createContext<FormContextValue>({ state: null, pending: false, readOnly: false });

export function useFormContext(): FormContextValue {
  return use(FormContext);
}

/** Error message for a field of the surrounding ActionForm, if the last submit produced one. */
export function useFieldError(name: string | undefined): string | undefined {
  const { state } = use(FormContext);
  if (!name || !state || state.ok) return undefined;
  return state.fieldErrors?.[name];
}

/** All field errors whose path starts with `prefix.` (used by list editors). */
export function useNestedErrors(prefix: string): { key: string; message: string }[] {
  const { state } = use(FormContext);
  if (!state || state.ok || !state.fieldErrors) return [];
  return Object.entries(state.fieldErrors)
    .filter(([key]) => key === prefix || key.startsWith(`${prefix}.`))
    .map(([key, message]) => ({ key, message }));
}

type ActionFormProps = {
  action: FormAction;
  children: ReactNode;
  className?: string;
  /** Hidden fields sent with every submit (ids and the like). */
  hidden?: Record<string, string>;
  /** Clear the inputs after a successful submit — for "add another" forms. */
  resetOnSuccess?: boolean;
  /** Render the fields disabled, for roles that may look but not change. */
  readOnly?: boolean;
  /** Where the error / success banner goes. Default: above the fields. */
  messagePosition?: "top" | "bottom" | "none";
  "aria-label"?: string;
};

/**
 * A form bound to a server action through useActionState. Field errors
 * returned by the action are shown next to the matching fields, and the
 * values the user typed are kept when a submit fails.
 */
export function ActionForm({
  action,
  children,
  className,
  hidden,
  resetOnSuccess = false,
  readOnly = false,
  messagePosition = "top",
  ...rest
}: ActionFormProps) {
  const [state, dispatch, pending] = useActionState(action, null);
  const formRef = useRef<HTMLFormElement>(null);

  // After a successful "add another" submit the fields are remounted, which
  // clears typed values and any client state held by custom editors.
  const [seenState, setSeenState] = useState<ActionState>(null);
  const [resetKey, setResetKey] = useState(0);
  if (state !== seenState) {
    setSeenState(state);
    if (state?.ok && resetOnSuccess) setResetKey((key) => key + 1);
  }

  useEffect(() => {
    if (!state || state.ok) return;
    // Move focus to the first field that needs attention.
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [state]);

  // Submitting through a transition (rather than letting React run the form
  // action directly) keeps what the user typed when the action reports errors.
  // Without JavaScript the `action` prop still posts the form normally.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || readOnly) return;
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const formData = new FormData(event.currentTarget, submitter);
    startTransition(() => dispatch(formData));
  }

  const message = messagePosition === "none" ? null : <FormMessage state={state} />;

  return (
    <FormContext value={{ state, pending, readOnly }}>
      <form
        ref={formRef}
        action={dispatch}
        onSubmit={handleSubmit}
        className={className}
        noValidate
        aria-label={rest["aria-label"]}
      >
        {hidden
          ? Object.entries(hidden).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)
          : null}
        {messagePosition === "top" ? message : null}
        {readOnly ? (
          <fieldset disabled className="contents">
            {children}
          </fieldset>
        ) : (
          <Fragment key={resetKey}>{children}</Fragment>
        )}
        {messagePosition === "bottom" ? message : null}
      </form>
    </FormContext>
  );
}

export function FormMessage({ state, className = "" }: { state: ActionState; className?: string }) {
  // Rendered only when there is something to say, so it never takes up a grid
  // cell; role=alert / role=status announce the message when it is inserted.
  if (!state || (state.ok && !state.message)) return null;
  if (state.ok) {
    return (
      <div
        role="status"
        className={`col-span-full flex basis-full items-start gap-2 rounded-xl border border-teal/30 bg-lagoon px-3.5 py-2.5 text-sm text-teal-deep ${className}`}
      >
        <CheckCircle2 size={16} className="mt-0.5 shrink-0" aria-hidden />
        <span>{state.message}</span>
      </div>
    );
  }
  return (
    <div
      role="alert"
      className={`col-span-full flex basis-full items-start gap-2 rounded-xl border border-coral/30 bg-[#fdeeea] px-3.5 py-2.5 text-sm text-coral-deep ${className}`}
    >
      <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden />
      <span>{state.error}</span>
    </div>
  );
}

// ── Buttons ──────────────────────────────────────────────────────────────────

type SubmitButtonProps = {
  children: ReactNode;
  pendingLabel?: string;
  className?: string;
  variant?: "primary" | "ink" | "outline" | "coral" | "ghost";
  size?: "sm" | "md";
  name?: string;
  value?: string;
};

/** Submit button that disables itself and shows a spinner while its form is saving. */
export function SubmitButton({
  children,
  pendingLabel = "Saving…",
  className = "",
  variant = "primary",
  size = "sm",
  name,
  value,
}: SubmitButtonProps) {
  const status = useFormStatus();
  const form = use(FormContext);
  const pending = status.pending || form.pending;
  if (form.readOnly) return null;
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={pending}
      aria-busy={pending}
      className={`btn btn-${variant} ${size === "sm" ? "btn-sm" : ""} ${className}`}
    >
      {pending ? <Loader2 size={15} className="animate-spin" aria-hidden /> : null}
      {pending ? pendingLabel : children}
    </button>
  );
}

type ActionButtonProps = {
  action: FormAction;
  fields: Record<string, string>;
  children: ReactNode;
  /** When set, the first click asks this question and a second click confirms. */
  confirm?: string;
  confirmLabel?: string;
  tone?: "default" | "danger";
  className?: string;
  title?: string;
  pendingLabel?: string;
};

/**
 * A single-purpose button backed by a server action (delete, toggle, release).
 * With `confirm` it becomes a two-step control so destructive actions are
 * never one accidental click away. Errors from the action are shown inline.
 */
export function ActionButton({
  action,
  fields,
  children,
  confirm,
  confirmLabel = "Yes, continue",
  tone = "default",
  className,
  title,
  pendingLabel = "Working…",
}: ActionButtonProps) {
  const [state, dispatch, pending] = useActionState(action, null);
  const [asking, setAsking] = useState(false);
  const base =
    className ?? (tone === "danger" ? "btn btn-sm btn-outline border-coral! text-coral-deep! hover:bg-coral! hover:text-white!" : "btn btn-sm btn-ghost border border-line");

  function run() {
    const formData = new FormData();
    for (const [name, value] of Object.entries(fields)) formData.set(name, value);
    setAsking(false);
    startTransition(() => dispatch(formData));
  }

  return (
    <span className="inline-flex flex-col items-start gap-1.5">
      {asking && confirm ? (
        <span role="group" aria-label={confirm} className="inline-flex flex-wrap items-center gap-2 text-sm text-ink">
          <span>{confirm}</span>
          {/* Focus lands on the safe choice for destructive actions. */}
          <button
            type="button"
            onClick={run}
            className={`btn btn-sm ${tone === "danger" ? "btn-coral" : "btn-ink"}`}
            autoFocus={tone !== "danger"}
          >
            {confirmLabel}
          </button>
          <button
            type="button"
            onClick={() => setAsking(false)}
            className="btn btn-sm btn-ghost border border-line"
            autoFocus={tone === "danger"}
          >
            Cancel
          </button>
        </span>
      ) : (
        <button
          type="button"
          title={title}
          disabled={pending}
          aria-busy={pending}
          onClick={() => (confirm ? setAsking(true) : run())}
          className={base}
        >
          {pending ? <Loader2 size={14} className="animate-spin" aria-hidden /> : null}
          {pending ? pendingLabel : children}
        </button>
      )}
      {state && !state.ok ? (
        <span role="alert" className="max-w-md text-xs leading-snug text-coral-deep">
          {state.error}
        </span>
      ) : null}
    </span>
  );
}

/** Destructive action with a built-in confirmation step. */
export function ConfirmButton(props: Omit<ActionButtonProps, "tone" | "confirm"> & { confirm: string }) {
  return <ActionButton {...props} tone="danger" />;
}

/** On/off switch that saves immediately through a `{ id, value, ...extra }` action. */
export function ToggleSwitch({
  action,
  id,
  checked,
  label,
  extra,
  disabled = false,
}: {
  action: FormAction;
  id: string;
  checked: boolean;
  label: string;
  extra?: Record<string, string>;
  disabled?: boolean;
}) {
  const [state, dispatch, pending] = useActionState(action, null);

  function toggle() {
    const formData = new FormData();
    formData.set("id", id);
    formData.set("value", checked ? "false" : "true");
    for (const [name, value] of Object.entries(extra ?? {})) formData.set(name, value);
    startTransition(() => dispatch(formData));
  }

  return (
    <span className="inline-flex flex-col gap-1">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        title={label}
        disabled={disabled || pending}
        onClick={toggle}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
          checked ? "bg-teal" : "bg-[#d5d0e4]"
        }`}
      >
        <span
          aria-hidden
          className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-[22px]" : "translate-x-0.5"
          }`}
        />
      </button>
      {state && !state.ok ? (
        <span role="alert" className="max-w-[14rem] text-xs leading-snug text-coral-deep">
          {state.error}
        </span>
      ) : null}
    </span>
  );
}

// ── Fields ───────────────────────────────────────────────────────────────────

type ShellProps = {
  label: string;
  htmlFor: string;
  hint?: ReactNode;
  error?: string;
  required?: boolean;
  className?: string;
  children: ReactNode;
};

/** Label + control + hint + error, wired together for assistive technology. */
export function FormField({ label, htmlFor, hint, error, required, className, children }: ShellProps) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="field-label">
        {label}
        {required ? (
          <span className="text-coral" aria-hidden>
            {" "}
            *
          </span>
        ) : null}
      </label>
      {children}
      {hint && !error ? (
        <p id={`${htmlFor}-hint`} className="mt-1 text-xs leading-snug text-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${htmlFor}-error`} className="field-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}

const CONTROL = "field py-2! text-sm!";

function describedBy(id: string, hint: ReactNode, error: string | undefined): string | undefined {
  if (error) return `${id}-error`;
  return hint ? `${id}-hint` : undefined;
}

type CommonFieldProps = {
  label: string;
  name: string;
  hint?: ReactNode;
  className?: string;
  /** Overrides the error taken from the surrounding form. */
  error?: string;
};

type TextFieldProps = CommonFieldProps &
  Omit<ComponentProps<"input">, "name" | "className" | "id" | "aria-invalid" | "aria-describedby">;

export function TextField({ label, name, hint, className, error: errorProp, required, ...input }: TextFieldProps) {
  const id = useId();
  const contextError = useFieldError(name);
  const error = errorProp ?? contextError;
  return (
    <FormField label={label} htmlFor={id} hint={hint} error={error} required={required} className={className}>
      <input
        id={id}
        name={name}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={CONTROL}
        {...input}
      />
    </FormField>
  );
}

type TextAreaFieldProps = CommonFieldProps &
  Omit<ComponentProps<"textarea">, "name" | "className" | "id" | "aria-invalid" | "aria-describedby">;

export function TextAreaField({
  label,
  name,
  hint,
  className,
  error: errorProp,
  required,
  rows = 4,
  ...textarea
}: TextAreaFieldProps) {
  const id = useId();
  const contextError = useFieldError(name);
  const error = errorProp ?? contextError;
  return (
    <FormField label={label} htmlFor={id} hint={hint} error={error} required={required} className={className}>
      <textarea
        id={id}
        name={name}
        rows={rows}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={`${CONTROL} leading-relaxed`}
        {...textarea}
      />
    </FormField>
  );
}

type SelectFieldProps = CommonFieldProps &
  Omit<ComponentProps<"select">, "name" | "className" | "id" | "aria-invalid" | "aria-describedby" | "children"> & {
    options?: Option[];
    groups?: OptionGroup[];
    /** Adds an empty first option with this label. */
    placeholder?: string;
  };

export function SelectField({
  label,
  name,
  hint,
  className,
  error: errorProp,
  required,
  options,
  groups,
  placeholder,
  ...select
}: SelectFieldProps) {
  const id = useId();
  const contextError = useFieldError(name);
  const error = errorProp ?? contextError;
  return (
    <FormField label={label} htmlFor={id} hint={hint} error={error} required={required} className={className}>
      <select
        id={id}
        name={name}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={CONTROL}
        {...select}
      >
        {placeholder !== undefined ? <option value="">{placeholder}</option> : null}
        {options?.map((option) => (
          <option key={option.value} value={option.value} disabled={option.disabled}>
            {option.label}
          </option>
        ))}
        {groups?.map((group) =>
          group.options.length ? (
            <optgroup key={group.label} label={group.label}>
              {group.options.map((option) => (
                <option key={option.value} value={option.value} disabled={option.disabled}>
                  {option.label}
                </option>
              ))}
            </optgroup>
          ) : null,
        )}
      </select>
    </FormField>
  );
}

type CheckboxFieldProps = {
  label: string;
  name: string;
  hint?: ReactNode;
  defaultChecked?: boolean;
  value?: string;
  className?: string;
};

export function CheckboxField({ label, name, hint, defaultChecked, value, className = "" }: CheckboxFieldProps) {
  const id = useId();
  return (
    <div className={`flex items-start gap-2.5 ${className}`}>
      <input
        id={id}
        type="checkbox"
        name={name}
        value={value}
        defaultChecked={defaultChecked}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className="mt-0.5 h-4 w-4 shrink-0 rounded border-line accent-amber-deep"
      />
      <div>
        <label htmlFor={id} className="text-sm font-medium text-ink">
          {label}
        </label>
        {hint ? (
          <p id={`${id}-hint`} className="text-xs leading-snug text-muted">
            {hint}
          </p>
        ) : null}
      </div>
    </div>
  );
}

/** A row of checkboxes sharing one name (weekdays, service types). */
export function CheckboxGroup({
  legend,
  name,
  options,
  defaultValues,
  hint,
  className,
}: {
  legend: string;
  name: string;
  options: Option[];
  defaultValues: string[];
  hint?: ReactNode;
  className?: string;
}) {
  const id = useId();
  const error = useFieldError(name);
  return (
    <fieldset className={className} aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}>
      <legend className="field-label">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            key={option.value}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-line bg-paper px-2.5 py-1.5 text-sm text-ink has-checked:border-amber has-checked:bg-peach has-focus-visible:outline-2 has-focus-visible:outline-amber"
          >
            <input
              type="checkbox"
              name={name}
              value={option.value}
              defaultChecked={defaultValues.includes(option.value)}
              className="h-3.5 w-3.5 accent-amber-deep"
            />
            {option.label}
          </label>
        ))}
      </div>
      {hint && !error ? (
        <p id={`${id}-hint`} className="mt-1 text-xs leading-snug text-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="field-error">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}

/** Sticky footer for long forms: submit button plus an optional secondary slot. */
export function FormFooter({ children }: { children: ReactNode }) {
  const { readOnly } = use(FormContext);
  if (readOnly) {
    return (
      <p className="rounded-xl border border-line bg-lilac/60 px-4 py-3 text-sm text-body">
        You have read-only access to this section. Ask a manager or owner to make changes.
      </p>
    );
  }
  return (
    <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center gap-3 border-t border-line bg-paper/95 px-4 py-3 backdrop-blur md:-mx-8 md:px-8">
      {children}
    </div>
  );
}
