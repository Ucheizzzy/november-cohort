import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProfileForm } from "@/components/profile-form";
import { getProfileByToken } from "@/lib/backend";

export const metadata: Metadata = {
  title: "Edit your page",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function EditPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const profile = await getProfileByToken(token);
  if (!profile) notFound();

  const { id, status, photoUrl, createdAt: _createdAt, ...data } = profile;
  void _createdAt;

  return (
    <div className="mx-auto max-w-7xl px-4 pt-12 pb-24 sm:px-6 lg:px-8 lg:pt-16">
      <header className="mb-14 max-w-3xl">
        <p className="kicker text-muted">Private edit link</p>
        <h1 className="mt-5 font-serif text-[clamp(3rem,8vw,6rem)] leading-[0.9] tracking-[-0.02em] text-ink">
          Edit your <span className="italic text-brand">page</span>
        </h1>
      </header>
      <ProfileForm mode={{ kind: "edit", token, status, photoUrl, id }} initial={data} />
    </div>
  );
}
