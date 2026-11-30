"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  FACILITATOR_LIMITS,
  facilitatorSchema,
  type FacilitatorField,
  type FacilitatorInput,
} from "@/lib/schema";
import { PhotoPicker } from "./photo-picker";
import { Portrait } from "./portrait";

type Mode = { kind: "create" } | { kind: "edit"; id: string; photoUrl: string | null };
type Errors = Partial<Record<FacilitatorField, string>>;

const inputClass =
  "w-full rounded-xl border bg-card px-4 py-3 text-[15px] text-ink placeholder:text-muted/70 outline-none transition focus:border-violet focus:ring-4 focus:ring-violet/15";

export function FacilitatorForm({ mode, initial }: { mode: Mode; initial: FacilitatorInput }) {
  const router = useRouter();
  const [values, setValues] = useState<FacilitatorInput>(initial);
  const [photo, setPhoto] = useState<string | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const previewPhoto = photo ?? (mode.kind === "edit" ? mode.photoUrl : null);

  const field = (name: FacilitatorField) => ({
    name,
    value: values[name],
    error: errors[name],
    max: FACILITATOR_LIMITS[name],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setValues((v) => ({ ...v, [name]: e.target.value }));
      if (errors[name]) setErrors((er) => ({ ...er, [name]: undefined }));
    },
  });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const parsed = facilitatorSchema.safeParse(values);
    if (!parsed.success) {
      const errs: Errors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as FacilitatorField;
        errs[key] ??= issue.message;
      }
      setErrors(errs);
      return;
    }

    setSaving(true);
    setServerError(null);
    try {
      const res = await fetch("/api/admin/facilitators", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: mode.kind === "edit" ? mode.id : undefined,
          data: parsed.data,
          photo: photo ? { base64: photo, mimeType: "image/jpeg" } : undefined,
        }),
      });
      const json = await res.json().catch(() => ({ ok: false, error: "Something went wrong. Please try again." }));
      if (!json.ok) {
        setServerError(json.error);
        return;
      }
      router.push("/admin/facilitators");
      router.refresh();
    } catch {
      setServerError("We couldn't reach the server. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} noValidate className="grid gap-12 lg:grid-cols-12 lg:gap-16">
      <div className="space-y-7 lg:col-span-7">
        <div className="grid gap-7 sm:grid-cols-2">
          <Text {...field("fullName")} label="Full name" placeholder="Adaeze Nwankwo" />
          <Text {...field("role")} label="Role" placeholder="Lead Facilitator" />
        </div>
        <div className="grid gap-7 sm:grid-cols-2">
          <Text {...field("email")} label="Email" optional type="email" placeholder="name@example.com" />
          <Text {...field("phone")} label="Phone (WhatsApp)" optional type="tel" placeholder="+234 801 234 5678" />
        </div>
        <p className="-mt-4 text-sm text-muted">Email and phone are private. They never appear on the site or in the PDF.</p>

        <Text
          {...field("note")}
          label="A note to the class"
          optional
          textarea
          rows={4}
          hint="A parting message. It's shown as a large quote on the site and in the PDF."
          placeholder="You came in curious and you leave as builders…"
        />
        <Text
          {...field("bio")}
          label="Bio"
          optional
          textarea
          rows={5}
          placeholder="What they do and what they taught this cohort."
        />
        <Text {...field("linkedin")} label="LinkedIn" optional type="url" placeholder="https://linkedin.com/in/…" />

        <div>
          <p className="text-sm font-medium text-ink">
            Portrait <span className="ml-2 font-normal text-muted">Optional</span>
          </p>
          <div className="mt-2">
            <PhotoPicker hasPhoto={!!previewPhoto} onChange={setPhoto} />
          </div>
        </div>

        {serverError && (
          <p className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400" role="alert">
            {serverError}
          </p>
        )}

        <div className="flex items-center justify-between border-t border-line pt-8">
          <Link href="/admin/facilitators" className="rounded-full px-5 py-3 font-medium text-ink ring-1 ring-line hover:bg-card">
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="rounded-full bg-ink px-7 py-3.5 font-medium text-paper transition hover:opacity-85 disabled:opacity-60"
          >
            {saving ? "Saving…" : mode.kind === "create" ? "Add facilitator" : "Save changes"}
          </button>
        </div>
      </div>

      <aside className="lg:col-span-5" aria-label="Preview">
        <div className="lg:sticky lg:top-28">
          <p className="kicker mb-4 text-muted">Preview</p>
          <div className="overflow-hidden rounded-[10px] bg-[#0b0b14] p-3 pb-6 text-white shadow-[0_40px_80px_-40px_rgba(14,15,26,0.6)]">
            <Portrait
              src={previewPhoto}
              name={values.fullName}
              seed={values.fullName || "facilitator"}
              sizes="(min-width: 1024px) 400px, 90vw"
              className="rounded-[6px]"
            />
            <div className="px-2 pt-5">
              <p className="kicker text-white/60">{values.role || "Role"}</p>
              <h3 className="mt-1 font-serif text-4xl leading-tight">{values.fullName || "Full name"}</h3>
              {values.note && (
                <p className="mt-4 border-t border-white/15 pt-4 font-serif text-xl leading-snug italic text-white/90">
                  “{values.note}”
                </p>
              )}
            </div>
          </div>
        </div>
      </aside>
    </form>
  );
}

function Text({
  name,
  value,
  error,
  max,
  onChange,
  label,
  hint,
  optional,
  textarea,
  rows,
  type = "text",
  placeholder,
}: {
  name: string;
  value: string;
  error?: string;
  max: number;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  label: string;
  hint?: string;
  optional?: boolean;
  textarea?: boolean;
  rows?: number;
  type?: string;
  placeholder?: string;
}) {
  const cls = `${inputClass} ${error ? "border-red-400" : "border-line"}`;
  return (
    <label className="block">
      <span className="flex items-baseline justify-between gap-4">
        <span className="text-sm font-medium text-ink">
          {label}
          {optional && <span className="ml-2 font-normal text-muted">Optional</span>}
        </span>
        {textarea && <span className="font-mono text-xs text-muted">{`${value.length} / ${max}`}</span>}
      </span>
      <span className="mt-2 block">
        {textarea ? (
          <textarea className={`${cls} resize-y`} name={name} rows={rows} value={value} onChange={onChange} maxLength={max} placeholder={placeholder} />
        ) : (
          <input className={cls} name={name} type={type} value={value} onChange={onChange} maxLength={max} placeholder={placeholder} />
        )}
      </span>
      {error ? (
        <span className="mt-2 block text-sm text-red-500">{error}</span>
      ) : (
        hint && <span className="mt-2 block text-sm text-muted">{hint}</span>
      )}
    </label>
  );
}
