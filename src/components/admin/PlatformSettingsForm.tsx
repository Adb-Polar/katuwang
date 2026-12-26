"use client";

import { useEffect, useRef, useState } from "react";
import { useFetchList } from "@/hooks/useFetchList";
import LoadErrorState from "@/components/ui/LoadErrorState";
import FeedbackBanner from "@/components/ui/FeedbackBanner";
import LoadingRow from "@/components/ui/LoadingRow";
import AllowedEmailDomainsField from "@/components/admin/AllowedEmailDomainsField";

interface Setting {
  key: string;
  value: boolean | string;
}

type SettingGroup = "General" | "Assessment";

const SETTING_META: Record<string, { label: string; description: string; group: SettingGroup }> = {
  requireCertificationForClassCreation: {
    label: "Require certification for class creation",
    description: "When enabled, tutors can only create classes for topics they are certified in.",
    group: "General",
  },
  registrationOpen: {
    label: "Registration open",
    description: "When disabled, new learner and tutor registrations are rejected.",
    group: "General",
  },
  matchingEnabled: {
    label: "Class matching & class requests",
    description:
      "When disabled, the learner 'Auto Match' matcher and class requests (and the tutor request queue) are turned off.",
    group: "General",
  },
  showTutorRealNames: {
    label: "Show tutor real names to learners",
    description:
      "When enabled, learners can see tutor names and search by name in Find Tutors and class search. When disabled, tutor discovery uses anonymous IDs.",
    group: "General",
  },
  requireRegistrationApproval: {
    label: "Require admin approval for new registrations",
    description:
      "When enabled, new learner and tutor accounts are created as pending and cannot log in until an admin approves them from the Registrations queue.",
    group: "General",
  },
  requireEmailVerification: {
    label: "Require email verification",
    description:
      "When enabled, new accounts must confirm their email via a link before they can log in. Existing accounts without a verified email will also be blocked — only enable after confirming this is safe for your current users.",
    group: "General",
  },
  autoCertifyOnAssessmentPass: {
    label: "Auto-certify tutors who pass an assessment",
    description:
      "When enabled, passing a topic assessment certifies the tutor for that topic immediately. When off, a passing assessment creates a pending certification for an admin to confirm on the Certifications screen.",
    group: "Assessment",
  },
  chatbotEnabled: {
    label: "Chatbot assistant",
    description:
      "When enabled, the in-app help assistant (navigation help, FAQs, and class recommendations) appears in the learner and tutor portals (never in the admin portal). When off, the widget is hidden and its API rejects requests.",
    group: "General",
  },
  sessionTestsEnabled: {
    label: "Session pre/post-tests",
    description:
      "When enabled, tutors can build and publish a per-session test and learners can start pre/post attempts. When off, creation and starts are rejected — results already collected stay readable.",
    group: "Assessment",
  },
};

interface AssessmentConfig {
  questionCount: number;
  passPercent: number;
  minBankSize: number;
  timeLimitMinutes: number;
}

const ASSESSMENT_FIELDS: {
  key: keyof AssessmentConfig;
  label: string;
  description: string;
  min: number;
  max: number;
}[] = [
  {
    key: "questionCount",
    label: "Questions per attempt",
    description: "How many questions each assessment attempt serves (capped at the topic's active bank size).",
    min: 1,
    max: 50,
  },
  {
    key: "passPercent",
    label: "Pass mark (%)",
    description: "Percentage of questions a tutor must answer correctly to pass.",
    min: 1,
    max: 100,
  },
  {
    key: "minBankSize",
    label: "Minimum bank size",
    description: "Active questions a topic needs before tutors can be assessed on it.",
    min: 1,
    max: 200,
  },
  {
    key: "timeLimitMinutes",
    label: "Time limit (minutes)",
    description: "Minutes a tutor has to finish an attempt (1–180, default 15). The quiz submits itself when time runs out; answers saved after the deadline don't count.",
    min: 1,
    max: 180,
  },
];

export default function PlatformSettingsForm() {
  const { data: settings, loading, error, loadError, setError, refetch } = useFetchList<Setting>(
    "/api/admin/settings",
    "Could not retrieve platform settings."
  );
  const settingInputs = useRef<Partial<Record<keyof AssessmentConfig, HTMLInputElement>>>({});
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof AssessmentConfig, string>>>({});
  const [success, setSuccess] = useState("");
  const [savingKey, setSavingKey] = useState<string | null>(null);

  // ─── Global assessment config ───────────────────────────────────────────
  const [config, setConfig] = useState<AssessmentConfig | null>(null);
  const [configError, setConfigError] = useState("");
  const [configRetry, setConfigRetry] = useState(0);
  const [draft, setDraft] = useState<Record<keyof AssessmentConfig, string>>({
    questionCount: "",
    passPercent: "",
    minBankSize: "",
    timeLimitMinutes: "",
  });
  const [savingField, setSavingField] = useState<keyof AssessmentConfig | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/assessment-configs")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((c: AssessmentConfig) => {
        if (cancelled) return;
        setConfig(c);
        setDraft({
          questionCount: String(c.questionCount),
          passPercent: String(c.passPercent),
          minBankSize: String(c.minBankSize),
          timeLimitMinutes: String(c.timeLimitMinutes),
        });
      })
      .catch(() => {
        if (!cancelled) setConfigError("Could not retrieve assessment settings.");
      });
    return () => {
      cancelled = true;
    };
  }, [configRetry]);

  const toggle = async (key: string, nextValue: boolean) => {
    setSavingKey(key);
    setError("");
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key, value: nextValue }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update setting.");

      setSuccess(`${SETTING_META[key]?.label || key} is now ${nextValue ? "enabled" : "disabled"}.`);
      refetch();
      setTimeout(() => setSuccess(""), 4000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update setting.");
    } finally {
      setSavingKey(null);
    }
  };

  const saveField = async (field: keyof AssessmentConfig) => {
    if (!config) return;
    const next = Number(draft[field]);
    const meta = ASSESSMENT_FIELDS.find((f) => f.key === field)!;
    if (!Number.isInteger(next) || next < meta.min || next > meta.max) {
      setFieldErrors((prev) => ({ ...prev, [field]: `${meta.label} must be a whole number between ${meta.min} and ${meta.max}.` }));
      settingInputs.current[field]?.focus();
      return;
    }
    setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    if (next === config[field]) return;

    setSavingField(field);
    setError("");
    try {
      const res = await fetch("/api/admin/assessment-configs", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [field]: next }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update setting.");
      setConfig(data);
      setDraft({
        questionCount: String(data.questionCount),
        passPercent: String(data.passPercent),
        minBankSize: String(data.minBankSize),
        timeLimitMinutes: String(data.timeLimitMinutes),
      });
      setSuccess(`${meta.label} saved.`);
      setTimeout(() => setSuccess(""), 4000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update setting.");
      setDraft((d) => ({ ...d, [field]: String(config[field]) }));
    } finally {
      setSavingField(null);
    }
  };

  const updateProfilePicRequirement = async (nextValue: string) => {
    setSavingKey("profilePictureRequirement");
    setError("");
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: "profilePictureRequirement", value: nextValue }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update profile picture requirement.");
      setSuccess("Profile picture policy updated successfully.");
      refetch();
      setTimeout(() => setSuccess(""), 4000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update setting.");
    } finally {
      setSavingKey(null);
    }
  };

  const renderToggle = (setting: Setting) => {
    const meta = SETTING_META[setting.key];
    return (
      <div key={setting.key} className="flex items-center justify-between gap-4 py-4">
        <div>
          <p className="font-medium text-base-content">{meta?.label || setting.key}</p>
          {meta?.description && <p id={`setting-${setting.key}-description`} className="text-sm text-(--kt-muted) mt-0.5">{meta.description}</p>}
        </div>
        <label className="inline-flex min-h-11 shrink-0 items-center px-2 -mx-2">
          <input
            type="checkbox"
            aria-label={meta?.label || setting.key}
            aria-describedby={meta?.description ? `setting-${setting.key}-description` : undefined}
            className="toggle toggle-primary shrink-0"
            checked={Boolean(setting.value)}
            disabled={savingKey === setting.key}
            onChange={(e) => toggle(setting.key, e.target.checked)}
          />
        </label>
      </div>
    );
  };

  const generalToggles = settings.filter(
    (s) => typeof s.value === "boolean" && (SETTING_META[s.key]?.group ?? "General") === "General"
  );
  const allowedEmailDomains = String(settings.find((s) => s.key === "allowedEmailDomains")?.value ?? "");
  const assessmentToggles = settings.filter((s) => SETTING_META[s.key]?.group === "Assessment");
  const profilePicSetting = settings.find((s) => s.key === "profilePictureRequirement");
  const profilePicValue = String(profilePicSetting?.value ?? "OPTIONAL");

  if (loading) return <LoadingRow />;
  if (loadError) return <LoadErrorState message={loadError} onRetry={refetch} />;

  return (
    <div className="space-y-6">
      <FeedbackBanner variant="success" message={success || null} />
      <FeedbackBanner variant="error" message={error || null} />

      <section className="card kt-card">
        <div className="card-body gap-4">
          <h2 className="font-serif text-xl font-medium">General</h2>
          {loading ? (
            <LoadingRow />
          ) : (
            <div className="divide-y divide-base-200">
              {generalToggles.map(renderToggle)}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-4">
                <div>
                  <p className="font-medium text-base-content">Profile picture requirement</p>
                  <p className="text-sm text-(--kt-muted) mt-0.5">
                    Require tutors to upload before publishing classes or accepting requests. The learner option also requires a picture before enrollment. Profile access remains available.
                  </p>
                </div>
                <select
                  aria-label="Profile picture requirement"
                  className="select select-bordered w-full sm:w-64 focus:select-primary"
                  value={profilePicValue}
                  disabled={savingKey === "profilePictureRequirement"}
                  onChange={(e) => updateProfilePicRequirement(e.target.value)}
                >
                  <option value="OPTIONAL">Fully optional</option>
                  <option value="TUTORS_ONLY">Tutor publishing &amp; acceptance</option>
                  <option value="ALL_USERS">Tutors + learner enrollment</option>
                </select>
              </div>
              <AllowedEmailDomainsField
                key={allowedEmailDomains}
                value={allowedEmailDomains}
                onError={setError}
                onSaved={(message) => {
                  setSuccess(message);
                  refetch();
                  setTimeout(() => setSuccess(""), 4000);
                }}
              />
            </div>
          )}
        </div>
      </section>

      <section className="card kt-card">
        <div className="card-body gap-4">
          <h2 className="font-serif text-xl font-medium">Assessment</h2>
          <p className="text-sm text-(--kt-muted) -mt-2">
            One set of assessment settings, applied to every subject and topic.
          </p>

          {!loading && <div className="divide-y divide-base-200">{assessmentToggles.map(renderToggle)}</div>}

          {configError && <LoadErrorState message={configError} onRetry={() => { setConfigError(""); setConfigRetry((retry) => retry + 1); }} />}
          {!configError && <div className="border-t border-base-200 pt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {ASSESSMENT_FIELDS.map((f) => (
              <label key={f.key} className="flex flex-col gap-1">
                <span className="font-medium text-base-content">{f.label}</span>
                <input
                  ref={(element) => { if (element) settingInputs.current[f.key] = element; }}
                  aria-invalid={Boolean(fieldErrors[f.key])}
                  aria-describedby={fieldErrors[f.key] ? `setting-${f.key}-error` : undefined}
                  required
                  type="number"
                  min={f.min}
                  max={f.max}
                  value={draft[f.key]}
                  disabled={config === null || savingField === f.key}
                  onChange={(e) => setDraft((d) => ({ ...d, [f.key]: e.target.value }))}
                  onBlur={() => saveField(f.key)}
                  className="input input-bordered focus:input-primary"
                />
                {fieldErrors[f.key] && <span id={`setting-${f.key}-error`} role="alert" className="text-sm text-error">{fieldErrors[f.key]}</span>}
                <span className="text-sm text-(--kt-muted)">{f.description}</span>
              </label>
            ))}
          </div>}
          {config === null && !configError && (
            <p className="text-sm text-(--kt-muted)">Loading assessment settings…</p>
          )}
        </div>
      </section>
    </div>
  );
}
