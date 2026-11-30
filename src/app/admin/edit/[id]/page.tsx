import Link from "next/link";
import { notFound } from "next/navigation";
import { ProfileForm } from "@/components/profile-form";
import { requireAdmin } from "@/lib/admin-auth";
import { adminListProfiles } from "@/lib/backend";
import type { ProfileInput } from "@/lib/schema";

export const dynamic = "force-dynamic";

export default async function AdminEditPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const profile = (await adminListProfiles()).find((p) => p.id === id);
  if (!profile) notFound();

  const initial: ProfileInput = {
    fullName: profile.fullName,
    preferredName: profile.preferredName,
    email: profile.email,
    phone: profile.phone,
    location: profile.location,
    headline: profile.headline,
    bio: profile.bio,
    quote: profile.quote,
    memory: profile.memory,
    mostLikelyTo: profile.mostLikelyTo,
    favoriteTool: profile.favoriteTool,
    funFact: profile.funFact,
    linkedin: profile.linkedin,
    github: profile.github,
    website: profile.website,
  };

  return (
    <div className="mx-auto max-w-7xl px-4 pt-10 pb-24 sm:px-6 lg:px-8 lg:pt-14">
      <Link href="/admin" className="kicker text-muted transition hover:text-ink">
        ← Editor’s desk
      </Link>
      <header className="mt-8 mb-14 max-w-3xl">
        <p className="kicker text-muted">Admin edit</p>
        <h1 className="mt-4 font-serif text-[clamp(2.8rem,7vw,5rem)] leading-[0.95] text-ink">
          {profile.fullName}
        </h1>
        <p className="mt-4 text-ink-soft">
          Admin changes keep the page’s current status ({profile.status}).
        </p>
      </header>
      <ProfileForm
        mode={{ kind: "admin", id: profile.id, status: profile.status, photoUrl: profile.photoUrl }}
        initial={initial}
      />
    </div>
  );
}
