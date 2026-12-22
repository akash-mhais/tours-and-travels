// Shared between server actions and client forms — types only.

export type ActionResult =
  | { ok: true; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

/** State held by `useActionState`; null before the first submit. */
export type ActionState = ActionResult | null;

export type FormAction = (prev: ActionState, formData: FormData) => Promise<ActionResult>;

export type Option = { value: string; label: string; disabled?: boolean };
export type OptionGroup = { label: string; options: Option[] };
