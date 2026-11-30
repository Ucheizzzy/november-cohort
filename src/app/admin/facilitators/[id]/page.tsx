import Link from "next/link";
import { notFound } from "next/navigation";
import { FacilitatorForm } from "@/components/facilitator-form";
import { requireAdmin } from "@/lib/admin-auth";
import { adminGetData } from "@/lib/backend";

export const dynamic = "force-dynamic";

export default async function EditFacilitatorPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const f = (await adminGetData()).facilitators.find((x) => x.id === id);
  if (!f) notFound();

  return (
    <div className="mx-auto max-w-7xl px-4 pt-10 pb-24 sm:px-6 lg:px-8 lg:pt-14">
      <Link href="/admin/facilitators" className="kicker text-muted transition hover:text-ink">
        ← Facilitators
      </Link>
      <h1 className="mt-8 mb-14 font-serif text-[clamp(2.8rem,7vw,5rem)] leading-[0.95] text-ink">{f.fullName}</h1>
      <FacilitatorForm
        mode={{ kind: "edit", id: f.id, photoUrl: f.photoUrl }}
        initial={{
          fullName: f.fullName,
          role: f.role,
          email: f.email,
          phone: f.phone,
          bio: f.bio,
          note: f.note,
          linkedin: f.linkedin,
        }}
      />
    </div>
  );
}
