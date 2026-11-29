import Link from "next/link";
import { FacilitatorForm } from "@/components/facilitator-form";
import { requireAdmin } from "@/lib/admin-auth";
import { emptyFacilitator } from "@/lib/schema";

export const dynamic = "force-dynamic";

export default async function NewFacilitatorPage() {
  await requireAdmin();
  return (
    <div className="mx-auto max-w-7xl px-4 pt-10 pb-24 sm:px-6 lg:px-8 lg:pt-14">
      <Link href="/admin/facilitators" className="kicker text-muted transition hover:text-ink">
        ← Facilitators
      </Link>
      <h1 className="mt-8 mb-14 font-serif text-[clamp(2.8rem,7vw,5rem)] leading-[0.95] text-ink">
        Add a <span className="italic text-brand">facilitator</span>
      </h1>
      <FacilitatorForm mode={{ kind: "create" }} initial={emptyFacilitator} />
    </div>
  );
}
