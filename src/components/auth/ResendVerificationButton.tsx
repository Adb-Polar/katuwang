"use client";

import { useState } from "react";
import FeedbackBanner from "@/components/ui/FeedbackBanner";
import { schemaError } from "@/lib/formValidation";
import { resendVerificationSchema } from "@/lib/validations/emailVerification";

export default function ResendVerificationButton({ email }: { email: string }) {
  const [sending, setSending] = useState(false);
  const [sentEmail, setSentEmail] = useState("");
  const [error, setError] = useState("");

  const handleResend = async () => {
    const invalid = schemaError(resendVerificationSchema, { email });
    if (invalid) {
      setError(invalid);
      return;
    }
    setSending(true);
    setError("");
    try {
      const res = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not resend the verification email.");
      setSentEmail(email.trim().toLowerCase());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not resend the verification email.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="w-full space-y-3">
      <FeedbackBanner
        variant="success"
        message={sentEmail && sentEmail === email.trim().toLowerCase() ? "If that account needs verification, a new code is on its way." : null}
      />
      <FeedbackBanner variant="error" message={error || null} />
      <button
        type="button"
        onClick={handleResend}
        disabled={sending || !email}
        className="btn btn-outline btn-primary w-full"
      >
        {sending ? <span className="loading loading-spinner loading-xs"></span> : "Send a new code"}
      </button>
    </div>
  );
}
