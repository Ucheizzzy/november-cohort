"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { LIMITS, profileSchema, type ProfileField, type ProfileInput } from "@/lib/schema";
import type { ProfileStatus } from "@/lib/types";
import { PhotoPicker } from "./photo-picker";
import { Portrait } from "./portrait";

type Mode =
  | { kind: "create" }
  | { kind: "edit"; token: string; status: ProfileStatus; photoUrl: string | null; id: string }
  | { kind: "admin"; id: string; status: ProfileStatus; photoUrl: string | null };

const ENDPOINT: Record<Mode["kind"], string> = {
  create: "/api/submit",
  edit: "/api/update",
  admin: "/api/admin/update",
};

type Errors = Partial<Record<ProfileField | "accessCode" | "photo", string>>;

const STEPS: { title: string; blurb: string; fields: ProfileField[] }[] = [
  {
    title: "The basics",
    blurb: "Who you are and what you do.",
    fields: ["fullName", "preferredName", "email", "phone", "location", "headline"],
  },
  {
    title: "Your story",
    blurb: "The part your classmates will actually read.",
    fields: ["bio", "quote", "mostLikelyTo", "favoriteTool", "memory", "funFact"],
  },
  {
    title: "Photo & links",
    blurb: "Put a face to the name.",
    fields: ["linkedin", "github", "website"],
  },
];

const inputClass =
  "w-full rounded-xl border bg-card px-4 py-3 text-[15px] text-ink placeholder:text-muted/70 outline-none transition focus:border-violet focus:ring-4 focus:ring-violet/15";

export function ProfileForm({ mode, initial }: { mode: Mode; initial: ProfileInput }) {
  const [step, setStep] = useState(0);
  const [values, setValues] = useState<ProfileInput>(initial);
  const [accessCode, setAccessCode] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState<{ editUrl?: string } | null>(null);

  const existingPhoto = mode.kind === "create" ? null : mode.photoUrl;
  const previewPhoto = photo ?? existingPhoto;
  const isLast = step === STEPS.length - 1;

  const set = (field: ProfileField) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setValues((v) => ({ ...v, [field]: e.target.value }));
    if (errors[field]) setErrors((er) => ({ ...er, [field]: undefined }));
  };

  const bind = (name: ProfileField) => ({ name, value: values[name], error: errors[name], onChange: set(name) });

  /** Validates every field, returning only the errors that belong to the given steps. */
  function collectErrors(stepIndexes: number[]): Errors {
    const wanted = new Set(stepIndexes.flatMap((i) => STEPS[i].fields));
    const out: Errors = {};
    const parsed = profileSchema.safeParse(values);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as ProfileField;
        if (wanted.has(key) && !out[key]) out[key] = issue.message;
      }
    }
    if (stepIndexes.includes(0) && mode.kind === "create" && !accessCode.trim()) {
      out.accessCode = "Enter the access code shared in the cohort group";
    }
    if (stepIndexes.includes(2) && !previewPhoto) out.photo = "Please add a photo";
    return out;
  }

  function firstStepWithError(errs: Errors) {
    if (errs.accessCode) return 0;
    if (errs.photo) return 2;
    return STEPS.findIndex((s) => s.fields.some((f) => errs[f]));
  }

  const next = () => {
    const errs = collectErrors([step]);
    setErrors(errs);
    if (Object.keys(errs).length === 0) {
      setStep((s) => s + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const back = () => {
    setStep((s) => Math.max(0, s - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  async function submit() {
    const errs = collectErrors([0, 1, 2]);
    setErrors(errs);
    if (Object.keys(errs).length) {
      setStep(firstStepWithError(errs));
      return;
    }

    setSubmitting(true);
    setServerError(null);
    try {
      const res = await fetch(ENDPOINT[mode.kind], {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accessCode: mode.kind === "create" ? accessCode : undefined,
          token: mode.kind === "edit" ? mode.token : undefined,
          id: mode.kind === "admin" ? mode.id : undefined,
          data: values,
          photo: photo ? { base64: photo, mimeType: "image/jpeg" } : undefined,
        }),
      });
      const json = await res.json().catch(() => ({ ok: false, error: "Something went wrong. Please try again." }));

      if (!json.ok) {
        if (res.status === 401 && mode.kind === "create") {
          setErrors({ accessCode: json.error });
          setStep(0);
        } else {
          setServerError(json.error);
        }
        return;
      }

      setDone({
        editUrl: json.editToken ? `${window.location.origin}/edit/${json.editToken}` : undefined,
      });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setServerError("We couldn't reach the server. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (done) return <Success mode={mode} editUrl={done.editUrl} name={values.preferredName || values.fullName} />;

  return (
    <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
      {/* ── Form column ── */}
      <div className="lg:col-span-7">
        {mode.kind === "edit" && <StatusBanner status={mode.status} />}

        <ol className="grid grid-cols-3 gap-3" aria-label="Progress">
          {STEPS.map((s, i) => (
            <li key={s.title}>
              <div className={`h-1 rounded-full transition-colors duration-500 ${i <= step ? "bg-brand" : "bg-line"}`} />
              <p className={`kicker mt-3 ${i === step ? "text-ink" : "text-muted"}`}>
                {String(i + 1).padStart(2, "0")} · <span className="hidden sm:inline">{s.title}</span>
              </p>
            </li>
          ))}
        </ol>

        <form
          className="mt-10"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            if (isLast) submit();
            else next();
          }}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            >
              <h2 className="font-serif text-5xl leading-none text-ink">{STEPS[step].title}</h2>
              <p className="mt-3 text-ink-soft">{STEPS[step].blurb}</p>

              <div className="mt-10 space-y-7">
                {step === 0 && (
                  <>
                    {mode.kind === "create" && (
                      <Field label="Access code" hint="Shared in the cohort group chat." error={errors.accessCode}>
                        <input
                          className={`${inputClass} ${errors.accessCode ? "border-red-400" : "border-line"}`}
                          value={accessCode}
                          onChange={(e) => {
                            setAccessCode(e.target.value);
                            setErrors((er) => ({ ...er, accessCode: undefined }));
                          }}
                          autoComplete="off"
                          placeholder="e.g. NOV-COHORT"
                        />
                      </Field>
                    )}
                    <div className="grid gap-7 sm:grid-cols-2">
                      <TextField {...bind("fullName")} label="Full name" placeholder="Amara Okafor" autoComplete="name" />
                      <TextField {...bind("preferredName")} label="What should we call you?" optional placeholder="Amy" />
                    </div>
                    <div className="grid gap-7 sm:grid-cols-2">
                      <TextField
                        {...bind("email")}
                        label="Email"
                        type="email"
                        autoComplete="email"
                        placeholder="you@example.com"
                      />
                      <TextField
                        {...bind("phone")}
                        label="Phone (WhatsApp)"
                        optional
                        type="tel"
                        autoComplete="tel"
                        placeholder="+234 801 234 5678"
                      />
                    </div>
                    <p className="-mt-4 text-sm text-muted">
                      Your email and phone number are private. Only admins can see them.
                    </p>
                    <div className="grid gap-7 sm:grid-cols-2">
                      <TextField {...bind("location")} label="City" optional placeholder="Lagos" />
                      <TextField {...bind("headline")} label="Headline" placeholder="Ops lead turned automation engineer" />
                    </div>
                  </>
                )}

                {step === 1 && (
                  <>
                    <TextField
                      {...bind("bio")}
                      label="Your story"
                      textarea
                      rows={6}
                      hint="Where you're coming from, why you joined, what you want to build next."
                      placeholder="Before this cohort I…"
                    />
                    <TextField {...bind("quote")} label="Yearbook quote" placeholder="If you do it twice, automate it." />
                    <div className="grid gap-7 sm:grid-cols-2">
                      <TextField {...bind("mostLikelyTo")} label="Most likely to…" optional placeholder="Automate their own job" />
                      <TextField {...bind("favoriteTool")} label="Go-to AI tool" optional placeholder="n8n, Claude, Make…" />
                    </div>
                    <TextField
                      {...bind("memory")}
                      label="Favourite cohort memory"
                      optional
                      textarea
                      rows={3}
                      placeholder="The night our webhook finally fired…"
                    />
                    <TextField {...bind("funFact")} label="Fun fact" optional placeholder="I can solve a Rubik's cube in a minute." />
                  </>
                )}

                {step === 2 && (
                  <>
                    <Field label="Portrait" error={undefined}>
                      <PhotoPicker
                        hasPhoto={!!previewPhoto}
                        onChange={(url) => {
                          setPhoto(url);
                          setErrors((er) => ({ ...er, photo: undefined }));
                        }}
                        error={errors.photo}
                      />
                    </Field>
                    <TextField {...bind("linkedin")} label="LinkedIn" optional type="url" placeholder="https://linkedin.com/in/…" />
                    <div className="grid gap-7 sm:grid-cols-2">
                      <TextField {...bind("github")} label="GitHub" optional type="url" placeholder="https://github.com/…" />
                      <TextField {...bind("website")} label="Portfolio / website" optional type="url" placeholder="https://…" />
                    </div>
                  </>
                )}
              </div>
            </motion.div>
          </AnimatePresence>

          {serverError && (
            <p className="mt-8 rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400" role="alert">
              {serverError}
            </p>
          )}

          <div className="mt-12 flex items-center justify-between border-t border-line pt-8">
            {step > 0 ? (
              <button type="button" onClick={back} className="rounded-full px-5 py-3 font-medium text-ink ring-1 ring-line hover:bg-card">
                ← Back
              </button>
            ) : (
              <span />
            )}
            <button
              type="submit"
              disabled={submitting}
              className={`rounded-full px-7 py-3.5 font-medium transition disabled:opacity-60 ${
                isLast
                  ? "bg-brand text-white shadow-[0_12px_40px_-12px_rgba(155,85,245,0.7)] hover:brightness-110"
                  : "bg-ink text-paper hover:opacity-85"
              }`}
            >
              {isLast
                ? submitting
                  ? "Saving your page…"
                  : mode.kind === "create"
                    ? "Sign the yearbook"
                    : "Save changes"
                : "Continue →"}
            </button>
          </div>
        </form>
      </div>

      {/* ── Live preview ── */}
      <aside className="lg:col-span-5" aria-label="Live preview">
        <div className="lg:sticky lg:top-28">
          <p className="kicker mb-4 text-muted">Live preview</p>
          <div className="rounded-[10px] bg-card p-3 pb-5 shadow-[0_40px_80px_-40px_rgba(14,15,26,0.45)] ring-1 ring-line">
            <Portrait
              src={previewPhoto}
              name={values.fullName}
              seed={values.fullName || "preview"}
              sizes="(min-width: 1024px) 400px, 90vw"
              className="rounded-[6px]"
            />
            <div className="px-2 pt-5">
              <p className="kicker text-muted">{values.location || "Your city"}</p>
              <h3 className="mt-1 font-serif text-4xl leading-tight text-ink">{values.fullName || "Your name"}</h3>
              <p className="mt-1 text-sm text-ink-soft">{values.headline || "Your headline"}</p>
              {values.quote && (
                <p className="mt-4 border-t border-line pt-4 font-serif text-xl leading-snug text-ink italic">
                  “{values.quote}”
                </p>
              )}
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}

function TextField({
  name,
  value,
  error,
  onChange,
  label,
  hint,
  optional,
  textarea,
  rows,
  type = "text",
  placeholder,
  autoComplete,
}: {
  name: ProfileField;
  value: string;
  error?: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  label: string;
  hint?: string;
  optional?: boolean;
  textarea?: boolean;
  rows?: number;
  type?: string;
  placeholder?: string;
  autoComplete?: string;
}) {
  const cls = `${inputClass} ${error ? "border-red-400" : "border-line"}`;
  const max = LIMITS[name];
  return (
    <Field
      label={label}
      hint={hint}
      optional={optional}
      error={error}
      counter={textarea ? `${value.length} / ${max}` : undefined}
    >
      {textarea ? (
        <textarea
          className={`${cls} resize-y`}
          name={name}
          rows={rows}
          value={value}
          onChange={onChange}
          maxLength={max}
          placeholder={placeholder}
        />
      ) : (
        <input
          className={cls}
          name={name}
          type={type}
          value={value}
          onChange={onChange}
          maxLength={max}
          placeholder={placeholder}
          autoComplete={autoComplete}
        />
      )}
    </Field>
  );
}

function Field({
  label,
  hint,
  optional,
  error,
  counter,
  children,
}: {
  label: string;
  hint?: string;
  optional?: boolean;
  error?: string;
  counter?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="flex items-baseline justify-between gap-4">
        <span className="text-sm font-medium text-ink">
          {label}
          {optional && <span className="ml-2 font-normal text-muted">Optional</span>}
        </span>
        {counter && <span className="font-mono text-xs text-muted">{counter}</span>}
      </span>
      <span className="mt-2 block">{children}</span>
      {error ? (
        <span className="mt-2 block text-sm text-red-500">{error}</span>
      ) : (
        hint && <span className="mt-2 block text-sm text-muted">{hint}</span>
      )}
    </label>
  );
}

function StatusBanner({ status }: { status: ProfileStatus }) {
  const copy: Record<ProfileStatus, { label: string; text: string }> = {
    pending: { label: "Awaiting approval", text: "An admin will review your page soon." },
    approved: { label: "Live in the yearbook", text: "Edits go back to an admin for a quick review before they appear." },
    hidden: { label: "Hidden", text: "An admin has hidden this page. Reach out to them if you think that's a mistake." },
  };
  return (
    <div className="mb-10 flex items-start gap-3 rounded-2xl bg-paper-2 p-4 ring-1 ring-line">
      <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${status === "approved" ? "bg-emerald-500" : status === "pending" ? "bg-amber-500" : "bg-muted"}`} />
      <p className="text-sm text-ink-soft">
        <span className="font-medium text-ink">{copy[status].label}.</span> {copy[status].text}
      </p>
    </div>
  );
}

function Success({ mode, editUrl, name }: { mode: Mode; editUrl?: string; name: string }) {
  const [copied, setCopied] = useState(false);
  const first = name.split(" ")[0];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="mx-auto max-w-2xl py-10 text-center"
    >
      <p className="kicker text-brand">{mode.kind === "create" ? "Signed" : "Saved"}</p>
      <h2 className="mt-5 font-serif text-[clamp(3rem,8vw,5.5rem)] leading-[0.95] text-ink">
        {mode.kind === "create" ? (
          <>
            You’re in the book, <span className="italic text-brand">{first}.</span>
          </>
        ) : (
          <>
            Changes <span className="italic text-brand">saved.</span>
          </>
        )}
      </h2>
      <p className="mx-auto mt-6 max-w-lg text-lg text-ink-soft">
        {mode.kind === "admin"
          ? "The page keeps its current status. The public yearbook updates within a minute."
          : "An admin will review your page shortly. It will appear in the yearbook as soon as it’s approved."}
      </p>

      {editUrl && (
        <div className="mt-12 rounded-2xl bg-card p-6 text-left ring-1 ring-line">
          <p className="font-medium text-ink">Your private edit link</p>
          <p className="mt-1 text-sm text-muted">
            Save this somewhere safe. It’s the only way to update your page later, so don’t share it.
          </p>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <code className="flex-1 truncate rounded-xl bg-paper-2 px-4 py-3 font-mono text-sm text-ink-soft">{editUrl}</code>
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(editUrl);
                  setCopied(true);
                } catch {
                  /* clipboard blocked: the link is still visible to copy by hand */
                }
              }}
              className="rounded-xl bg-ink px-5 py-3 text-sm font-medium text-paper"
            >
              {copied ? "Copied ✓" : "Copy link"}
            </button>
          </div>
        </div>
      )}

      <div className="mt-10 flex flex-wrap justify-center gap-3">
        {mode.kind === "admin" ? (
          <>
            <Link href="/admin" className="rounded-full bg-ink px-6 py-3 font-medium text-paper">
              Back to editor’s desk
            </Link>
            {mode.status === "approved" && (
              <Link href={`/class/${mode.id}`} className="rounded-full px-6 py-3 font-medium text-ink ring-1 ring-line hover:bg-card">
                View page
              </Link>
            )}
          </>
        ) : (
          <Link href="/" className="rounded-full px-6 py-3 font-medium text-ink ring-1 ring-line hover:bg-card">
            Back to the yearbook
          </Link>
        )}
      </div>
    </motion.div>
  );
}
