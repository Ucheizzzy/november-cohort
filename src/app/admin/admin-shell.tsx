import Link from "next/link";
import { isDemo } from "@/lib/backend";
import { site } from "@/lib/site";
import { logoutAction } from "./actions";
import { AutoRefresh } from "./auto-refresh";

const TABS = [
  { key: "students", label: "Students", href: "/admin" },
  { key: "facilitators", label: "Facilitators", href: "/admin/facilitators" },
] as const;

/** Shared header, tabs and notices for every admin page. */
export function AdminShell({
  active,
  backendOutdated = false,
  children,
}: {
  active: (typeof TABS)[number]["key"];
  backendOutdated?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-7xl px-4 pt-10 pb-24 sm:px-6 lg:px-8 lg:pt-14">
      <header className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="kicker text-muted">Admin · {site.cohort}</p>
          <h1 className="mt-3 font-serif text-[clamp(2.8rem,6vw,4.5rem)] leading-none text-ink">
            Editor’s <span className="italic text-brand">desk</span>
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <AutoRefresh seconds={20} />
          <a
            href="/api/admin/export"
            className="rounded-full px-4 py-2 text-sm font-medium text-ink ring-1 ring-line transition hover:bg-card"
          >
            Export CSV
          </a>
          <Link
            href="/"
            className="rounded-full px-4 py-2 text-sm font-medium text-ink ring-1 ring-line transition hover:bg-card"
          >
            View site
          </Link>
          <form action={logoutAction}>
            <button className="rounded-full bg-ink px-4 py-2 text-sm font-medium text-paper transition hover:opacity-85">
              Log out
            </button>
          </form>
        </div>
      </header>

      <nav className="mt-10 flex gap-6 border-b border-line" aria-label="Admin sections">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={t.href}
            aria-current={active === t.key ? "page" : undefined}
            className={`-mb-px border-b-2 pb-3 text-sm font-medium transition ${
              active === t.key ? "border-violet text-ink" : "border-transparent text-muted hover:text-ink"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      {isDemo && (
        <p className="mt-8 rounded-2xl bg-amber-500/10 px-4 py-3 text-sm text-amber-700 dark:text-amber-300">
          Demo mode: the backend isn’t connected, so you’re seeing sample data and changes won’t be saved.
        </p>
      )}

      {backendOutdated && (
        <div className="mt-8 rounded-2xl bg-amber-500/10 px-5 py-4 text-sm text-amber-800 dark:text-amber-200">
          <p className="font-medium">Update your Apps Script to use facilitators and the PDF.</p>
          <p className="mt-1">
            Paste the latest <code className="font-mono">apps-script/Code.gs</code>, save, run <b>setup</b> once, then{" "}
            <b>Deploy → Manage deployments → ✏️ → Version: New version → Deploy</b>.
          </p>
        </div>
      )}

      {children}
    </div>
  );
}

export function OutdatedBackend() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-24">
      <p className="kicker text-muted">Admin</p>
      <h1 className="mt-4 font-serif text-5xl leading-none text-ink">
        One more step: update <span className="italic text-brand">Apps Script</span>
      </h1>
      <p className="mt-6 text-ink-soft">
        The dashboard needs the newer version of <code className="font-mono text-sm">apps-script/Code.gs</code>. In
        your Apps Script project:
      </p>
      <ol className="mt-4 list-decimal space-y-2 pl-5 text-ink-soft">
        <li>Replace all the code with the latest <code className="font-mono text-sm">Code.gs</code> and save.</li>
        <li>
          Select the <b>setup</b> function and click <b>Run</b> once.
        </li>
        <li>
          Go to <b>Deploy → Manage deployments</b>, click the ✏️ pencil, set <b>Version</b> to <b>New version</b>,
          then click <b>Deploy</b>.
        </li>
        <li>Reload this page. The URL stays the same, so nothing changes on Vercel.</li>
      </ol>
      <form action={logoutAction} className="mt-10">
        <button className="rounded-full px-5 py-2.5 text-sm font-medium text-ink ring-1 ring-line">Log out</button>
      </form>
    </div>
  );
}

export function Stat({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="bg-card p-5 sm:p-6">
      <dt className="kicker text-muted">{label}</dt>
      <dd className={`mt-2 font-serif text-4xl ${highlight ? "text-brand" : "text-ink"}`}>{value}</dd>
    </div>
  );
}
