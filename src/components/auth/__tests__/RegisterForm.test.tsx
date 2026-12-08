// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import RegisterForm from "../RegisterForm";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
let root: Root;
let host: HTMLDivElement;
beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  host = document.createElement("div"); document.body.append(host); root = createRoot(host);
  vi.stubGlobal("fetch", vi.fn());
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.unstubAllGlobals(); });

describe("student registration forms", () => {
  it.each(["LEARNER", "TUTOR"] as const)("requires school details for %s before submitting", async type => {
    await act(async () => root.render(<RegisterForm type={type} />));
    const id = host.querySelector<HTMLInputElement>('[name="studentIdNumber"]')!;
    const adviser = host.querySelector<HTMLInputElement>('[name="adviserTeacherName"]')!;
    expect(id.type).toBe("text"); expect(id.required).toBe(true);
    expect(id.placeholder).toBe("12-digit LRN"); expect(id.maxLength).toBe(12);
    expect(adviser.required).toBe(true); expect(adviser.placeholder).toBe("Enter your adviser's full name");
    // Native constraints and the shared ValidatedForm also catch whitespace.
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(id, "   ");
    await act(async () => host.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
    expect(id.getAttribute("aria-invalid")).toBe("true");
    expect(adviser.getAttribute("aria-invalid")).toBe("true");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("blocks a password the API would reject without calling the server", async () => {
    await act(async () => root.render(<RegisterForm type="LEARNER" />));
    const set = (name: string, value: string) => {
      const el = host.querySelector<HTMLInputElement | HTMLSelectElement>(`[name="${name}"]`)!;
      const proto = el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(proto, "value")!.set!.call(el, value);
      el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? "change" : "input", { bubbles: true }));
    };
    await act(async () => {
      set("firstName", "Juan"); set("lastName", "Dela Cruz"); set("email", "juan@example.com");
      set("password", "password123"); set("confirmPassword", "password123");
      set("gradeLevel", "GRADE_8"); set("section", "Rizal");
      set("studentIdNumber", "123456789012"); set("adviserTeacherName", "Maria Santos");
      host.querySelector<HTMLInputElement>('[name="consentGiven"]')!.click();
    });
    await act(async () => host.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
    expect(fetch).not.toHaveBeenCalled();
    expect(host.textContent).toContain("That password is too common");
  });
});
