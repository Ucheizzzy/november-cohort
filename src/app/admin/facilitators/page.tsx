import Link from "next/link";
import { requireAdmin } from "@/lib/admin-auth";
import { adminGetData, BackendError, type AdminData } from "@/lib/backend";
import { AdminShell, OutdatedBackend } from "../admin-shell";
import { FacilitatorList } from "./facilitator-list";

export const dynamic = "force-dynamic";

export default async function AdminFacilitatorsPage() {
  await requireAdmin();

  let data: AdminData;
  try {
    data = await adminGetData();
  } catch (err) {
    if (err instanceof BackendError && err.code === "unknown_action") return <OutdatedBackend />;
    throw err;
  }

  return (
    <AdminShell active="facilitators" backendOutdated={data.backendOutdated}>
      <div className="mt-10 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-serif text-4xl leading-none text-ink">Facilitators</h2>
          <p className="mt-3 max-w-xl text-sm text-ink-soft">
            Shown in <b>The Faculty</b> section of the site and the PDF, in this order. One facilitator gets a
            featured layout; two or more are shown side by side.
          </p>
        </div>
        {!data.backendOutdated && (
          <Link
            href="/admin/facilitators/new"
            className="self-start rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-paper transition hover:opacity-85 sm:self-auto"
          >
            + Add facilitator
          </Link>
        )}
      </div>

      <FacilitatorList facilitators={data.facilitators} />
    </AdminShell>
  );
}
