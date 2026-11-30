"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Portrait } from "@/components/portrait";
import type { AdminFacilitator } from "@/lib/types";
import {
  deleteFacilitatorAction,
  moveFacilitatorAction,
  setFacilitatorStatusAction,
  type ActionResult,
} from "../actions";

export function FacilitatorList({ facilitators }: { facilitators: AdminFacilitator[] }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [, startTransition] = useTransition();

  function run(id: string, label: string, action: () => Promise<ActionResult>) {
    setBusy(id);
    setNotice(null);
    startTransition(async () => {
      const result = await action();
      setBusy(null);
      setNotice(result.ok ? { tone: "ok", text: label } : { tone: "error", text: result.error });
    });
  }

  if (facilitators.length === 0) {
    return (
      <div className="mt-8 rounded-2xl bg-card px-6 py-16 text-center ring-1 ring-line">
        <p className="font-serif text-3xl text-ink italic">No facilitators yet.</p>
        <p className="mt-2 text-sm text-muted">
          Add your facilitator and assistant. The Faculty section appears on the site once one is visible.
        </p>
      </div>
    );
  }

  return (
    <>
      {notice && (
        <p
          role="status"
          className={`mt-6 rounded-xl px-4 py-3 text-sm ${
            notice.tone === "ok"
              ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "bg-red-500/10 text-red-600 dark:text-red-400"
          }`}
        >
          {notice.text}
        </p>
      )}

      <ol className="mt-8 divide-y divide-line overflow-hidden rounded-2xl bg-card ring-1 ring-line">
        {facilitators.map((f, i) => {
          const isBusy = busy === f.id;
          const visible = f.status === "visible";
          return (
            <li key={f.id} className={`flex flex-col gap-4 p-4 sm:p-5 md:flex-row md:items-center ${isBusy ? "opacity-50" : ""}`}>
              <div className="flex min-w-0 flex-1 items-center gap-4">
                <span className="kicker w-6 shrink-0 text-muted">{String(i + 1).padStart(2, "0")}</span>
                <Portrait
                  src={f.photoUrl}
                  name={f.fullName}
                  seed={f.id}
                  sizes="56px"
                  className="w-14 shrink-0 rounded-lg [&_span]:text-xl"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-serif text-2xl leading-tight text-ink">{f.fullName}</span>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ring-1 ${
                        visible
                          ? "bg-emerald-500/12 text-emerald-700 ring-emerald-500/30 dark:text-emerald-300"
                          : "bg-muted/12 text-muted ring-line"
                      }`}
                    >
                      {f.status}
                    </span>
                  </div>
                  <p className="truncate text-sm text-ink-soft">{f.role}</p>
                  <p className="truncate text-xs text-muted">
                    {[f.email, f.phone].filter(Boolean).join(" · ") || "No contact details"}
                    {!f.note && " · no note to the class yet"}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 md:justify-end">
                <button
                  disabled={isBusy || i === 0}
                  onClick={() => run(f.id, `Moved ${f.fullName} up.`, () => moveFacilitatorAction(f.id, "up"))}
                  className="h-9 w-9 rounded-full text-ink ring-1 ring-line transition hover:bg-paper-2 disabled:opacity-30"
                  aria-label={`Move ${f.fullName} up`}
                >
                  ↑
                </button>
                <button
                  disabled={isBusy || i === facilitators.length - 1}
                  onClick={() => run(f.id, `Moved ${f.fullName} down.`, () => moveFacilitatorAction(f.id, "down"))}
                  className="h-9 w-9 rounded-full text-ink ring-1 ring-line transition hover:bg-paper-2 disabled:opacity-30"
                  aria-label={`Move ${f.fullName} down`}
                >
                  ↓
                </button>
                <button
                  disabled={isBusy}
                  onClick={() =>
                    run(f.id, `${f.fullName} is now ${visible ? "hidden" : "visible"}.`, () =>
                      setFacilitatorStatusAction(f.id, visible ? "hidden" : "visible"),
                    )
                  }
                  className={`rounded-full px-4 py-2 text-sm font-medium transition disabled:opacity-50 ${
                    visible
                      ? "text-ink ring-1 ring-line hover:bg-paper-2"
                      : "bg-emerald-600 text-white hover:bg-emerald-700"
                  }`}
                >
                  {visible ? "Hide" : "Show"}
                </button>
                <Link
                  href={`/admin/facilitators/${f.id}`}
                  className="rounded-full px-4 py-2 text-sm font-medium text-ink ring-1 ring-line transition hover:bg-paper-2"
                >
                  Edit
                </Link>
                <button
                  disabled={isBusy}
                  onClick={() => {
                    if (!window.confirm(`Delete ${f.fullName}? This permanently removes them and their photo.`)) return;
                    run(f.id, `${f.fullName} was deleted.`, () => deleteFacilitatorAction(f.id));
                  }}
                  className="rounded-full px-4 py-2 text-sm font-medium text-red-600 ring-1 ring-red-500/30 transition hover:bg-red-500/10 disabled:opacity-50 dark:text-red-400"
                >
                  Delete
                </button>
              </div>
            </li>
          );
        })}
      </ol>
    </>
  );
}
