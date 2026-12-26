import { z } from "zod";
import { GRADE_LEVEL_VALUES } from "@/lib/gradeLevels";

const note = (label: string) =>
  z.string().trim().max(500, `${label} cannot exceed 500 characters.`).optional().or(z.literal(""));

/** A learner or tutor asks an admin to change their grade level. */
export const requestGradeChangeSchema = z.object({
  toGrade: z.enum(GRADE_LEVEL_VALUES, { message: "Select a valid grade level." }),
  reason: note("Reason"),
});

/** An admin approves or rejects a pending grade-change request. */
export const reviewGradeChangeSchema = z.object({
  decision: z.enum(["APPROVE", "REJECT"], { message: "Decision must be APPROVE or REJECT." }),
  note: note("Note"),
});

export type RequestGradeChangeInput = z.infer<typeof requestGradeChangeSchema>;
export type ReviewGradeChangeInput = z.infer<typeof reviewGradeChangeSchema>;
