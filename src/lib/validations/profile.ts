import { z } from "zod";
import { SECTION_NAME } from "@/lib/validations/textRules";

export { normalizeContactInfo } from "@/lib/contactInfo";

// ─── Self-service profile fields ─────────────────────────────────────────────
// Shared by tutors and learners. `section` is self-service; a grade-level change
// is a request an admin approves (docs/decisions/0029-grade-level-changes-need-admin-approval.md).
// `contactInfo` is only length-checked here; call `normalizeContactInfo` in the
// route for format validation + normalisation.
export const updateProfileSchema = z.object({
  currentPassword: z.string().optional(),
  contactInfo: z
    .string()
    .trim()
    .max(200, "Contact info cannot exceed 200 characters.")
    .optional()
    .or(z.literal("")),
  section: z.string().trim().min(1, "Section is required.").max(50, "Section cannot exceed 50 characters.")
    .regex(SECTION_NAME.regex, `Section: ${SECTION_NAME.message}`).optional(),
  recoveryEmail: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.string().email("Invalid recovery email address.").max(191, "Recovery email cannot exceed 191 characters."))
    .optional()
    .or(z.literal("")),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

/** @deprecated Use {@link updateProfileSchema}. Kept for existing imports. */
export const updateTutorProfileSchema = updateProfileSchema;
export type UpdateTutorProfileInput = UpdateProfileInput;
