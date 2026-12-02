import type { ZodType } from "zod";

/** Native constraints plus whitespace checks, also used when password visibility is toggled. */
export function fieldValidationMessage(field: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement) {
  if (field.disabled || !field.willValidate) return "";
  if (field.required && !field.value.trim() && field.type !== "checkbox" && field.type !== "radio") return field.dataset.requiredMessage || "Please fill in this field.";
  if ("minLength" in field && field.minLength > 0 && field.value && field.value.length < field.minLength) return `Use at least ${field.minLength} characters.`;
  if ("maxLength" in field && field.maxLength > 0 && field.value.length > field.maxLength) return `Use no more than ${field.maxLength} characters.`;
  if (field.dataset.after && field.value && field.value <= field.dataset.after) return "End time must be after the start time.";
  if (field.validity.patternMismatch && field.title) return field.title;
  return field.validity.valid ? "" : field.validationMessage;
}

/** Send a custom validation failure to the owning form without a page-level banner. */
export function reportFieldError(form: EventTarget, label: string, message: string) {
  form.dispatchEvent(new CustomEvent("field-error", { detail: { label, message } }));
}

export type ServerFieldError = { path: PropertyKey[]; message: string };
const FIELD_LABELS: Record<string, string[]> = {
  consentGiven: ["Consent"],
  firstName: ["First Name"], lastName: ["Last Name"], email: ["Email Address", "Email"],
  password: ["Password", "New Password"], confirmPassword: ["Confirm Password"], newPassword: ["New password"], currentPassword: ["Current password"],
  gradeLevel: ["Grade level", "Target Grade"], section: ["Section"], contactInfo: ["Contact info"],
  subject: ["Subject Area", "Subject"], topics: ["Topic(s)", "Topics"], topic: ["Topic"],
  duration: ["End time", "Duration"], sessions: ["Sessions"], scheduledAt: ["Date & Time", "Date"], maxStudents: ["Max Capacity", "Capacity", "Class size"],
  meetingLink: ["Meeting Link"], building: ["Location"], room: ["Location"],
  preferredSlots: ["Preferred times"], violations: ["Violations"], details: ["Describe the issue"],
  prompt: ["Question prompt", "Question"], options: ["Options", "Answer choices"], reason: ["Reason", "Why should this moderation"],
  durationDays: ["Duration"], resolutionNote: ["Note for the tutor"], status: ["Status"],
  name: ["Your name"], category: ["What is it about"], message: ["Message"],
  title: ["Title"], instructions: ["Instructions"], timeLimitMinutes: ["Time limit"], description: ["Description"], note: ["Note"],
};

/** Returns false for non-field errors, which should remain in the general banner. */
export function reportServerFieldErrors(form: EventTarget, data: { fieldErrors?: ServerFieldError[] }) {
  if (!(form instanceof HTMLFormElement) || !data.fieldErrors?.length) return false;
  const fields = Array.from(form.querySelectorAll<HTMLElement>("[data-form-field]"));
  for (const issue of data.fieldErrors) {
    const key = String(issue.path[0]);
    const labels = FIELD_LABELS[key] ?? [key];
    const field = fields.find((field) => labels.some((label) => field.dataset.formField?.toLowerCase().startsWith(label.toLowerCase())));
    if (field) {
      let target: HTMLElement | undefined;
      const index = issue.path[1];
      if (typeof index === "number") {
        if (key === "options") target = field.querySelectorAll<HTMLInputElement>('input[type="text"]')[index];
        if (key === "sessions") {
          const rows = field.querySelectorAll<HTMLElement>("[data-session-row]");
          const row = rows.length ? rows[index] : field.querySelectorAll<HTMLElement>("[data-control-field]")[index];
          const control = issue.path[2] === "duration" ? "duration" : issue.path[2] === "topic" ? "topic" : "scheduledAt";
          target = row?.querySelector<HTMLElement>(`[data-session-control="${control}"]`) ??
            row?.querySelector<HTMLElement>(control === "duration" ? "select:last-of-type" : control === "topic" ? "select" : 'input[type="date"]') ?? undefined;
        }
        if (key === "preferredSlots") target = field.querySelectorAll<HTMLInputElement>('input[type="time"]')[index * 2 + (issue.path[2] === "endTime" ? 1 : 0)];
      }
      form.dispatchEvent(new CustomEvent("field-error", { detail: { label: field.dataset.formField!, target, message: issue.message } }));
      return true;
    }
    const control = Array.from(form.elements).find((el) => el.getAttribute("name") === key) as HTMLElement | undefined;
    if (control) {
      form.dispatchEvent(new CustomEvent("field-error", { detail: { target: control, message: issue.message } }));
      return true;
    }
  }
  return false;
}

/** Carries API field details through callbacks such as question editors. */
export class FormValidationError extends Error {
  fieldErrors?: ServerFieldError[];
  constructor(data: { error?: string; fieldErrors?: ServerFieldError[] }, fallback: string) {
    super(data.error || fallback);
    this.fieldErrors = data.fieldErrors;
  }
}

export type FormCheck<T> = { ok: true; data: T } | { ok: false; message: string; reported: boolean };

/**
 * Runs the same Zod schema the API uses before anything is sent, so a wrong
 * input is caught in the browser instead of costing a rate-limited request.
 * Field issues are shown inline (same path as server `fieldErrors`); when an
 * issue has no matching field, `reported` is false and the caller shows
 * `message` in its banner. The server still re-validates every request.
 */
export function validateForm<T>(form: EventTarget, schema: ZodType<T>, data: unknown): FormCheck<T> {
  const result = schema.safeParse(data);
  if (result.success) return { ok: true, data: result.data };
  const fieldErrors = result.error.issues.map(({ path, message }) => ({ path, message }));
  const reported = reportServerFieldErrors(form, { fieldErrors });
  return { ok: false, message: fieldErrors[0]?.message ?? "Please check your inputs.", reported };
}

/** First schema issue for forms that show errors in a banner only; `null` when the input is valid. */
export function schemaError(schema: ZodType, data: unknown): string | null {
  const result = schema.safeParse(data);
  return result.success ? null : result.error.issues[0]?.message ?? "Please check your inputs.";
}
