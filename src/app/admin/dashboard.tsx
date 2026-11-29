"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { Portrait } from "@/components/portrait";
import type { AdminProfile, ProfileStatus } from "@/lib/types";
import { deleteProfileAction, setStatusAction, type ActionResult } from "./actions";

type Filter = "all" | ProfileStatus;

const BADGE: Record<ProfileStatus, string> = {
  pending: "bg-amber-500/12 text-amber-700 ring-amber-500/30 dark:text-amber-300",
  approved: "bg-emerald-500/12 text-emerald-700 ring-emerald-500/30 dark:text-emerald-300",
  hidden: "bg-muted/12 text-muted ring-line",
};

const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

function formatDate(iso: string) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "—" : dateFmt.format(d);
}

export function Dashboard({ profiles }: { profiles: AdminProfile[] }) {
  const pendingCount = profiles.filter((p) => p.status === "pending").length;
  const [filter, setFilter] = useState<Filter>(pendingCount > 0 ? "pending" : "all");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [, startTransition] = useTransition();

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return profiles
      .filter((p) => filter === "all" || p.status === filter)
      .filter((p) => !q || [p.fullName, p.email, p.headline, p.location].some((v) => v.toLowerCase().includes(q)))
      .sort((a, b) => (b.updatedAt || b.createdAt).localeCompare(a.updatedAt || a.createdAt));
  }, [profiles, filter, query]);

  const tabs: { key: Filter; label: string }[] = [
    { key: "pending", label: "Pending" },
    { key: "approved", label: "Approved" },
    { key: "hidden", label: "Hidden" },
    { key: "all", label: "All" },
  ];

  function run(id: string, label: string, action: () => Promise<ActionResult>) {
    setBusy(id);
    setNotice(null);
    startTransition(async () => {
      const result = await action();
      setBusy(null);
      setNotice(result.ok ? { tone: "ok", text: label } : { tone: "error", text: result.error });
    });
  }

  const setStatus = (p: AdminProfile, status: ProfileStatus) =>
    run(p.id, `${p.fullName} is now ${status}.`, () => setStatusAction(p.id, status));

  const remove = (p: AdminProfile) => {
    if (!window.confirm(`Delete ${p.fullName}'s page? This permanently removes their row and photo.`)) return;
    run(p.id, `${p.fullName}'s page was deleted.`, () => deleteProfileAction(p.id));
  };

  const copyEditLink = async (p: AdminProfile) => {
    const url = `${window.location.origin}/edit/${p.editToken}`;
    try {
      await navigator.clipboard.writeText(url);
      setNotice({ tone: "ok", text: `Copied ${p.fullName}'s private edit link.` });
    } catch {
      window.prompt("Copy this edit link:", url);
    }
  };

  return (
    <section className="mt-12">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter by status">
          {tabs.map((t) => {
            const n = t.key === "all" ? profiles.length : profiles.filter((p) => p.status === t.key).length;
            const active = filter === t.key;
            return (
              <button
                key={t.key}
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(t.key)}
                className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                  active ? "bg-ink text-paper" : "text-ink-soft ring-1 ring-line hover:bg-card hover:text-ink"
                }`}
              >
                {t.label} <span className="ml-1 opacity-60">{n}</span>
              </button>
            );
          })}
        </div>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search name, email, city…"
          className="w-full rounded-full border border-line bg-card px-5 py-2.5 text-sm text-ink outline-none transition focus:border-violet focus:ring-4 focus:ring-violet/15 lg:w-80"
        />
      </div>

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

      <ul className="mt-6 divide-y divide-line overflow-hidden rounded-2xl bg-card ring-1 ring-line">
        {visible.length === 0 && (
          <li className="px-6 py-16 text-center">
            <p className="font-serif text-3xl text-ink italic">Nothing here.</p>
            <p className="mt-2 text-sm text-muted">
              {filter === "pending" ? "No pages are waiting for review." : "No pages match this view."}
            </p>
          </li>
        )}

        {visible.map((p) => {
          const expanded = open === p.id;
          const isBusy = busy === p.id;
          return (
            <li key={p.id} className={isBusy ? "opacity-50" : undefined}>
              <div className="flex flex-col gap-4 p-4 sm:p-5 md:flex-row md:items-center">
                <button
                  type="button"
                  onClick={() => setOpen(expanded ? null : p.id)}
                  className="flex min-w-0 flex-1 items-center gap-4 text-left"
                  aria-expanded={expanded}
                >
                  <Portrait
                    src={p.photoUrl}
                    name={p.fullName}
                    seed={p.id}
                    sizes="56px"
                    className="w-14 shrink-0 rounded-lg [&_span]:text-xl"
                  />
                  <span className="min-w-0">
                    <span className="flex items-center gap-2">
                      <span className="truncate font-serif text-2xl leading-tight text-ink">{p.fullName}</span>
                      <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ring-1 ${BADGE[p.status]}`}>
                        {p.status}
                      </span>
                    </span>
                    <span className="block truncate text-sm text-ink-soft">{p.headline}</span>
                    <span className="block truncate text-xs text-muted">
                      {p.email} · updated {formatDate(p.updatedAt || p.createdAt)}
                    </span>
                  </span>
                </button>

                <div className="flex flex-wrap items-center gap-2 md:justify-end">
                  {p.status !== "approved" && (
                    <button
                      disabled={isBusy}
                      onClick={() => setStatus(p, "approved")}
                      className="rounded-full bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-700 disabled:opacity-50"
                    >
                      {p.status === "hidden" ? "Restore" : "Approve"}
                    </button>
                  )}
                  {p.status !== "hidden" && (
                    <button
                      disabled={isBusy}
                      onClick={() => setStatus(p, "hidden")}
                      className="rounded-full px-4 py-2 text-sm font-medium text-ink ring-1 ring-line transition hover:bg-paper-2 disabled:opacity-50"
                    >
                      Hide
                    </button>
                  )}
                  <Link
                    href={`/admin/edit/${p.id}`}
                    className="rounded-full px-4 py-2 text-sm font-medium text-ink ring-1 ring-line transition hover:bg-paper-2"
                  >
                    Edit
                  </Link>
                  <button
                    onClick={() => setOpen(expanded ? null : p.id)}
                    className="rounded-full px-3 py-2 text-sm font-medium text-ink-soft ring-1 ring-line transition hover:bg-paper-2"
                    aria-label={expanded ? "Hide details" : "Show details"}
                  >
                    {expanded ? "▴" : "▾"}
                  </button>
                </div>
              </div>

              {expanded && (
                <div className="grid gap-8 border-t border-line bg-paper-2/60 p-5 sm:p-6 lg:grid-cols-12">
                  <div className="lg:col-span-3">
                    <Portrait
                      src={p.photoUrl}
                      name={p.fullName}
                      seed={p.id}
                      sizes="240px"
                      className="max-w-60 rounded-xl"
                    />
                  </div>
                  <div className="space-y-5 lg:col-span-6">
                    {p.quote && <p className="font-serif text-2xl leading-snug text-ink italic">“{p.quote}”</p>}
                    <p className="text-sm leading-relaxed whitespace-pre-line text-ink-soft">{p.bio}</p>
                    <dl className="grid gap-4 text-sm sm:grid-cols-2">
                      {[
                        ["Email", p.email],
                        ["Phone", p.phone],
                        ["Goes by", p.preferredName],
                        ["City", p.location],
                        ["Most likely to", p.mostLikelyTo],
                        ["Go-to AI tool", p.favoriteTool],
                        ["Cohort memory", p.memory],
                        ["Fun fact", p.funFact],
                        ["LinkedIn", p.linkedin],
                        ["GitHub", p.github],
                        ["Website", p.website],
                      ]
                        .filter(([, v]) => v)
                        .map(([k, v]) => (
                          <div key={k}>
                            <dt className="kicker text-muted">{k}</dt>
                            <dd className="mt-1 break-words text-ink">{v}</dd>
                          </div>
                        ))}
                    </dl>
                  </div>
                  <div className="flex flex-col gap-2 lg:col-span-3">
                    {p.status === "approved" && (
                      <Link
                        href={`/class/${p.id}`}
                        target="_blank"
                        className="rounded-xl px-4 py-2.5 text-sm font-medium text-ink ring-1 ring-line transition hover:bg-card"
                      >
                        View live page ↗
                      </Link>
                    )}
                    <button
                      onClick={() => copyEditLink(p)}
                      className="rounded-xl px-4 py-2.5 text-left text-sm font-medium text-ink ring-1 ring-line transition hover:bg-card"
                    >
                      Copy student’s edit link
                    </button>
                    {p.status !== "pending" && (
                      <button
                        disabled={isBusy}
                        onClick={() => setStatus(p, "pending")}
                        className="rounded-xl px-4 py-2.5 text-left text-sm font-medium text-ink ring-1 ring-line transition hover:bg-card disabled:opacity-50"
                      >
                        Move back to pending
                      </button>
                    )}
                    <button
                      disabled={isBusy}
                      onClick={() => remove(p)}
                      className="rounded-xl px-4 py-2.5 text-left text-sm font-medium text-red-600 ring-1 ring-red-500/30 transition hover:bg-red-500/10 disabled:opacity-50 dark:text-red-400"
                    >
                      Delete permanently
                    </button>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
