import Link from "next/link";
import { requireAdmin } from "@/lib/admin-auth";
import { adminListProfiles, BackendError, isDemo } from "@/lib/backend";
import type { AdminProfile } from "@/lib/types";
import { site } from "@/lib/site";
import { logoutAction } from "./actions";
import { Dashboard } from "./dashboard";
import { AutoRefresh } from "./auto-refresh";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  await requireAdmin();

  let profiles: AdminProfile[];
  try {
    profiles = await adminListProfiles();
  } catch (err) {
    if (err instanceof BackendError && err.code === "unknown_action") return <OutdatedBackend />;
    throw err;
  }

  const count = (s: string) => profiles.filter((p) => p.status === s).length;
  const approved = count("approved");
  const pending = count("pending");
  const hidden = count("hidden");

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

      {isDemo && (
        <p className="mt-8 rounded-2xl bg-amber-500/10 px-4 py-3 text-sm text-amber-700 dark:text-amber-300">
          Demo mode: the backend isn’t connected, so you’re seeing sample data and changes won’t be saved.
        </p>
      )}

      <dl className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-line ring-1 ring-line lg:grid-cols-4">
        <Stat label="Total submissions" value={String(profiles.length)} />
        <Stat label="Approved & live" value={String(approved)} />
        <Stat label="Waiting for review" value={String(pending)} highlight={pending > 0} />
        <Stat label="Hidden" value={String(hidden)} />
      </dl>

      <Dashboard profiles={profiles} />
    </div>
  );
}

function OutdatedBackend() {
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

function Stat({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="bg-card p-5 sm:p-6">
      <dt className="kicker text-muted">{label}</dt>
      <dd className={`mt-2 font-serif text-4xl ${highlight ? "text-brand" : "text-ink"}`}>{value}</dd>
    </div>
  );
}
