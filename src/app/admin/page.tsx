import { requireAdmin } from "@/lib/admin-auth";
import { adminGetData, BackendError, type AdminData } from "@/lib/backend";
import { AdminShell, OutdatedBackend, Stat } from "./admin-shell";
import { Dashboard } from "./dashboard";
import { PdfPanel } from "./pdf-panel";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  await requireAdmin();

  let data: AdminData;
  try {
    data = await adminGetData();
  } catch (err) {
    if (err instanceof BackendError && err.code === "unknown_action") return <OutdatedBackend />;
    throw err;
  }

  const { profiles } = data;
  const count = (s: string) => profiles.filter((p) => p.status === s).length;
  const approved = count("approved");
  const pending = count("pending");
  const hidden = count("hidden");

  return (
    <AdminShell active="students" backendOutdated={data.backendOutdated}>
      <PdfPanel
        published={data.pdfPublished}
        disabled={data.backendOutdated}
        approved={approved}
        facilitators={data.facilitators.filter((f) => f.status === "visible").length}
      />

      <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-line ring-1 ring-line lg:grid-cols-4">
        <Stat label="Total submissions" value={String(profiles.length)} />
        <Stat label="Approved & live" value={String(approved)} />
        <Stat label="Waiting for review" value={String(pending)} highlight={pending > 0} />
        <Stat label="Hidden" value={String(hidden)} />
      </dl>

      <Dashboard profiles={profiles} />
    </AdminShell>
  );
}
