"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useTransition } from "react";

/**
 * Re-fetches the dashboard data every few seconds while the tab is visible.
 * router.refresh() re-runs the server component but keeps client state
 * (active filter, search text, expanded rows).
 */
export function AutoRefresh({ seconds = 20 }: { seconds?: number }) {
  const router = useRouter();
  const [refreshing, startTransition] = useTransition();

  const refresh = useCallback(() => startTransition(() => router.refresh()), [router]);

  useEffect(() => {
    const visible = () => document.visibilityState === "visible";
    const timer = window.setInterval(() => {
      if (visible()) refresh();
    }, seconds * 1000);
    // Catch up immediately when returning to the tab.
    const onVisibility = () => {
      if (visible()) refresh();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [refresh, seconds]);

  return (
    <button
      type="button"
      onClick={refresh}
      disabled={refreshing}
      title={`Updates automatically every ${seconds} seconds`}
      className="flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium text-ink ring-1 ring-line transition hover:bg-card disabled:opacity-70"
    >
      <span className="relative flex h-2 w-2" aria-hidden>
        <span className={`absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-60 ${refreshing ? "animate-ping" : ""}`} />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
      </span>
      {refreshing ? "Refreshing…" : `Live · ${seconds}s`}
    </button>
  );
}
