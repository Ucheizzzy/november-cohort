"use client";

import { useState, useTransition } from "react";
import { setPdfPublishedAction } from "./actions";

/** Preview the yearbook PDF and control whether visitors can download it. */
export function PdfPanel({
  published,
  disabled,
  approved,
  facilitators,
}: {
  published: boolean;
  disabled: boolean;
  approved: number;
  facilitators: number;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const toggle = () => {
    const next = !published;
    const question = next
      ? `Publish the yearbook PDF? Everyone visiting the site will be able to download it.\n\nIt currently includes ${approved} approved student${approved === 1 ? "" : "s"} and ${facilitators} facilitator${facilitators === 1 ? "" : "s"}, and stays up to date as you approve more.`
      : "Unpublish the PDF? The download button will disappear from the site.";
    if (!window.confirm(question)) return;
    setError(null);
    startTransition(async () => {
      const result = await setPdfPublishedAction(next);
      if (!result.ok) setError(result.error);
    });
  };

  return (
    <section className="mt-8 flex flex-col gap-5 rounded-2xl bg-card p-5 ring-1 ring-line sm:p-6 md:flex-row md:items-center md:justify-between">
      <div>
        <div className="flex items-center gap-3">
          <h2 className="font-serif text-3xl leading-none text-ink">Yearbook PDF</h2>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${
              published
                ? "bg-emerald-500/12 text-emerald-700 ring-emerald-500/30 dark:text-emerald-300"
                : "bg-muted/12 text-muted ring-line"
            }`}
          >
            {published ? "Published" : "Not published"}
          </span>
        </div>
        <p className="mt-2 max-w-xl text-sm text-ink-soft">
          {published
            ? "Visitors can download it from the cover page. It always reflects the latest approved pages."
            : "Only admins can see it. Preview it, then publish when the class is complete."}
        </p>
        {error && <p className="mt-2 text-sm text-red-500">{error}</p>}
      </div>
      <div className="flex flex-wrap gap-2">
        <a
          href="/api/admin/yearbook-pdf"
          target="_blank"
          rel="noopener"
          className="rounded-full px-5 py-2.5 text-sm font-medium text-ink ring-1 ring-line transition hover:bg-paper-2"
        >
          Preview PDF ↗
        </a>
        <button
          type="button"
          onClick={toggle}
          disabled={pending || disabled}
          className={`rounded-full px-5 py-2.5 text-sm font-medium transition disabled:opacity-50 ${
            published
              ? "text-ink ring-1 ring-line hover:bg-paper-2"
              : "bg-brand text-white shadow-[0_10px_30px_-12px_rgba(155,85,245,0.7)] hover:brightness-110"
          }`}
        >
          {pending ? "Saving…" : published ? "Unpublish" : "Publish for everyone"}
        </button>
      </div>
    </section>
  );
}
