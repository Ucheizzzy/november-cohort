import type { Metadata } from "next";
import { ProfileForm } from "@/components/profile-form";
import { emptyProfile } from "@/lib/schema";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Sign the yearbook",
  description: `Add your page to the ${site.cohort} yearbook.`,
};

export default function SignPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 pt-12 pb-24 sm:px-6 lg:px-8 lg:pt-16">
      <header className="mb-14 max-w-3xl">
        <p className="kicker text-muted">
          {site.programme} <span className="mx-2 text-line">/</span> {site.cohort}
        </p>
        <h1 className="mt-5 font-serif text-[clamp(3rem,8vw,6rem)] leading-[0.9] tracking-[-0.02em] text-ink">
          Sign the <span className="italic text-brand">yearbook</span>
        </h1>
        <p className="mt-6 max-w-xl text-lg text-ink-soft">
          Three short steps. Your page goes to an admin for a quick review, then it’s live for the whole class.
        </p>
      </header>
      <ProfileForm mode={{ kind: "create" }} initial={emptyProfile} />
    </div>
  );
}
