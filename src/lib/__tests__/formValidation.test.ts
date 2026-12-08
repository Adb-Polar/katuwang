// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { fieldValidationMessage, schemaError, validateForm } from "../formValidation";

function input(attrs: Record<string, string>) {
  const el = document.createElement("input");
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
}

describe("fieldValidationMessage", () => {
  it("uses the generic message for an empty required field", () => {
    expect(fieldValidationMessage(input({ type: "date", required: "" }))).toBe("Please fill in this field.");
  });

  it("uses data-required-message when the field provides one", () => {
    expect(fieldValidationMessage(input({ type: "date", required: "", "data-required-message": "Pick a date." }))).toBe("Pick a date.");
  });
});

describe("schemaError()", () => {
  const schema = z.object({ email: z.string().email("Enter a valid email address.") });

  it("returns null for valid input", () => {
    expect(schemaError(schema, { email: "a@example.com" })).toBeNull();
  });

  it("returns the first issue message for invalid input", () => {
    expect(schemaError(schema, { email: "nope" })).toBe("Enter a valid email address.");
  });
});

describe("validateForm()", () => {
  const schema = z.object({ code: z.string().regex(/^\d{6}$/, "Six digits.") });

  it("returns parsed data when valid", () => {
    expect(validateForm(new EventTarget(), schema, { code: "123456" })).toEqual({ ok: true, data: { code: "123456" } });
  });

  it("returns the message unreported when no form field matches", () => {
    expect(validateForm(new EventTarget(), schema, { code: "12" })).toEqual({ ok: false, message: "Six digits.", reported: false });
  });
});
