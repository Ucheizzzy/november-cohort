import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { listProfiles } from "@/lib/backend";
import { site } from "@/lib/site";
import type { Profile } from "@/lib/types";
import { Portrait } from "@/components/portrait";
import { pad } from "@/components/profile-card";
import { Reveal } from "@/components/reveal";

export const revalidate = 60;

type Params = { params: Promise<{ id: string }> };

async function load(id: string) {
  const { profiles } = await listProfiles();
  const index = profiles.findIndex((p) => p.id === id);
  if (index < 0) return null;
  return {
    profile: profiles[index],
    number: index + 1,
    prev: profiles[(index - 1 + profiles.length) % profiles.length],
    next: profiles[(index + 1) % profiles.length],
    count: profiles.length,
  };
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const data = await load((await params).id);
  if (!data) return { title: "Not found" };
  const { profile } = data;
  return {
    title: profile.fullName,
    description: profile.quote ? `“${profile.quote}” — ${profile.headline}` : profile.headline,
    openGraph: {
      title: `${profile.fullName} · ${site.title}`,
      description: profile.quote || profile.headline,
      images: profile.photoUrl ? [{ url: profile.photoUrl }] : undefined,
    },
  };
}

export default async function ProfilePage({ params }: Params) {
  const data = await load((await params).id);
  if (!data) notFound();
  const { profile: p, number, prev, next, count } = data;

  const details = [
    { label: "Most likely to", value: p.mostLikelyTo.replace(/^most likely to\s*/i, "") },
    { label: "Go-to AI tool", value: p.favoriteTool },
    { label: "Favourite cohort memory", value: p.memory },
    { label: "Fun fact", value: p.funFact },
  ].filter((d) => d.value);

  const links = [
    { label: "LinkedIn", href: p.linkedin },
    { label: "GitHub", href: p.github },
    { label: "Website", href: p.website },
  ].filter((l) => l.href);

  return (
    <article className="mx-auto max-w-7xl px-4 pt-10 pb-24 sm:px-6 lg:px-8 lg:pt-14">
      <Link href="/#class" className="kicker text-muted transition hover:text-ink">
        ← The Class
      </Link>

      <div className="mt-10 grid gap-12 lg:grid-cols-12 lg:gap-16">
        {/* Portrait column */}
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-28">
            <Reveal>
              <div className="rounded-[10px] bg-card p-3 pb-4 shadow-[0_40px_80px_-40px_rgba(14,15,26,0.5)] ring-1 ring-line">
                <Portrait
                  src={p.photoUrl}
                  name={p.fullName}
                  seed={p.id}
                  priority
                  sizes="(min-width: 1024px) 40vw, 92vw"
                  className="rounded-[6px]"
                />
                <div className="mt-4 flex items-center justify-between px-1">
                  <span className="kicker text-muted">
                    No. {pad(number)} / {pad(Math.max(count, site.classSize))}
                  </span>
                  <span className="kicker text-muted">{site.cohort}</span>
                </div>
              </div>
            </Reveal>
          </div>
        </div>

        {/* Story column */}
        <div className="lg:col-span-7">
          <Reveal delay={0.05}>
            <p className="kicker text-brand">{p.headline}</p>
            <h1 className="mt-4 font-serif text-[clamp(3rem,8vw,6.5rem)] leading-[0.9] tracking-[-0.02em] text-ink">
              {p.fullName}
            </h1>
            {(p.preferredName || p.location) && (
              <p className="mt-5 text-lg text-ink-soft">
                {p.preferredName && (
                  <>
                    Call me <span className="font-serif text-2xl italic text-ink">{p.preferredName}</span>
                  </>
                )}
                {p.preferredName && p.location && <span className="mx-3 text-line">·</span>}
                {p.location && <>Based in {p.location}</>}
              </p>
            )}
          </Reveal>

          {p.quote && (
            <Reveal delay={0.1}>
              <blockquote className="relative mt-12 border-l-2 border-violet/60 pl-8">
                <span aria-hidden className="absolute -top-6 left-6 font-serif text-8xl leading-none text-brand">
                  “
                </span>
                <p className="pt-6 font-serif text-[clamp(1.75rem,3.4vw,2.6rem)] leading-[1.15] text-ink italic">
                  {p.quote}
                </p>
              </blockquote>
            </Reveal>
          )}

          <Reveal delay={0.15}>
            <div className="mt-14">
              <p className="kicker text-muted">The story</p>
              <div className="mt-5 max-w-2xl space-y-5 text-[1.075rem] leading-[1.8] text-ink-soft">
                {p.bio
                  .split(/\n+/)
                  .filter(Boolean)
                  .map((para, i) => (
                    <p key={i} className={i === 0 ? "drop-cap" : undefined}>
                      {para}
                    </p>
                  ))}
              </div>
            </div>
          </Reveal>

          {details.length > 0 && (
            <Reveal delay={0.2}>
              <dl className="mt-14 grid border-t border-line sm:grid-cols-2">
                {details.map((d) => (
                  <div key={d.label} className="border-b border-line py-6 sm:odd:pr-8 sm:even:border-l sm:even:pl-8">
                    <dt className="kicker text-muted">{d.label}</dt>
                    <dd className="mt-2 font-serif text-2xl leading-snug text-ink">{d.value}</dd>
                  </div>
                ))}
              </dl>
            </Reveal>
          )}

          {links.length > 0 && (
            <Reveal delay={0.25}>
              <div className="mt-10 flex flex-wrap gap-3">
                {links.map((l) => (
                  <a
                    key={l.label}
                    href={l.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-full px-5 py-2.5 text-sm font-medium text-ink ring-1 ring-line transition hover:bg-card hover:ring-violet/50"
                  >
                    {l.label} ↗
                  </a>
                ))}
              </div>
            </Reveal>
          )}
        </div>
      </div>

      {count > 1 && <ClassmateNav prev={prev} next={next} />}
    </article>
  );
}

function ClassmateNav({ prev, next }: { prev: Profile; next: Profile }) {
  return (
    <nav className="mt-24 grid gap-4 border-t border-line pt-10 sm:grid-cols-2" aria-label="Classmates">
      <Link href={`/class/${prev.id}`} className="group rounded-2xl p-6 ring-1 ring-line transition hover:bg-card">
        <span className="kicker text-muted">← Previous</span>
        <p className="mt-2 font-serif text-3xl text-ink transition group-hover:text-brand">{prev.fullName}</p>
      </Link>
      <Link
        href={`/class/${next.id}`}
        className="group rounded-2xl p-6 text-right ring-1 ring-line transition hover:bg-card"
      >
        <span className="kicker text-muted">Next →</span>
        <p className="mt-2 font-serif text-3xl text-ink transition group-hover:text-brand">{next.fullName}</p>
      </Link>
    </nav>
  );
}
