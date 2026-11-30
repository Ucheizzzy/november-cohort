import Link from "next/link";
import { getYearbook } from "@/lib/backend";
import { FacultySection } from "@/components/faculty-section";

const PDF_URL = "/api/yearbook/pdf";
import { site } from "@/lib/site";
import type { Profile } from "@/lib/types";
import { EmptySeat, ProfileCard } from "@/components/profile-card";
import { Portrait } from "@/components/portrait";
import { Reveal } from "@/components/reveal";
import { Logo } from "@/components/logo";

export const revalidate = 60;

export default async function HomePage() {
  const { profiles, submitted, facilitators, pdfPublished } = await getYearbook();
  const quotes = profiles.filter((p) => p.quote);

  // Section numbers shift depending on whether the Faculty section is shown.
  let n = 0;
  const next = () => String(++n).padStart(2, "0");
  const facultyIndex = facilitators.length ? next() : "";
  const classIndex = next();
  const wallIndex = next();

  return (
    <>
      <Cover profiles={profiles} signed={submitted} pdfPublished={pdfPublished} />
      <NameTicker profiles={profiles} />

      <FacultySection facilitators={facilitators} index={facultyIndex} />

      {/* ── The Class ─────────────────────────────────────────── */}
      <section id="class" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-24 sm:px-6 lg:px-8 lg:py-32">
        <SectionHeading
          index={classIndex}
          label="The Class"
          title={
            <>
              Meet the class of <span className="whitespace-nowrap italic text-brand">November ’26</span>
            </>
          }
          intro={`The engineers who spent the season teaching machines to handle the busywork. Hover a portrait for their yearbook quote; open it for the full story.`}
        />

        <div className="mt-16 grid grid-cols-1 gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {profiles.map((p, i) => (
            <Reveal key={p.id} delay={(i % 4) * 0.08}>
              <ProfileCard profile={p} number={i + 1} />
            </Reveal>
          ))}
          <Reveal delay={(profiles.length % 4) * 0.08}>
            <EmptySeat number={profiles.length + 1} />
          </Reveal>
        </div>
      </section>

      {/* ── The Wall ──────────────────────────────────────────── */}
      {quotes.length > 0 && (
        <section id="wall" className="scroll-mt-16 border-y border-line bg-paper-2">
          <div className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8 lg:py-32">
            <SectionHeading
              index={wallIndex}
              label="The Wall"
              title={
                <>
                  In their <span className="italic text-brand">own words</span>
                </>
              }
              intro="Parting words, borrowed wisdom and the occasional bad joke. Every yearbook needs a wall like this."
            />

            <div className="mt-16 columns-1 gap-6 md:columns-2 lg:columns-3">
              {quotes.map((p, i) => (
                <Reveal key={p.id} delay={(i % 3) * 0.08} className="mb-6 break-inside-avoid">
                  <QuoteCard profile={p} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      <ClosingCall pdfPublished={pdfPublished} />
    </>
  );
}

function PdfDownload({ variant }: { variant: "light" | "dark" }) {
  return (
    <a
      href={PDF_URL}
      download
      className={`inline-flex items-center gap-2 rounded-full px-6 py-3.5 font-medium transition ${
        variant === "dark"
          ? "text-white ring-1 ring-white/25 hover:bg-white/10"
          : "text-ink ring-1 ring-line hover:bg-card"
      }`}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M12 3v12M7 10l5 5 5-5M5 21h14" />
      </svg>
      Download the yearbook (PDF)
    </a>
  );
}

/* ───────────────────────── Sections ───────────────────────── */

function Cover({ profiles, signed, pdfPublished }: { profiles: Profile[]; signed: number; pdfPublished: boolean }) {
  return (
    <section className="relative overflow-hidden">
      {/* soft brand glow */}
      <div aria-hidden className="pointer-events-none absolute -top-48 right-[-15%] h-[40rem] w-[40rem] rounded-full bg-brand opacity-[0.14] blur-3xl animate-drift dark:opacity-25" />
      <div aria-hidden className="pointer-events-none absolute -bottom-40 -left-40 h-[28rem] w-[28rem] rounded-full bg-blue opacity-[0.08] blur-3xl dark:opacity-15" />

      <div className="relative mx-auto grid max-w-7xl items-center gap-16 px-4 pt-14 pb-20 sm:px-6 lg:grid-cols-12 lg:px-8 lg:pt-24 lg:pb-28">
        <div className="lg:col-span-7">
          <Reveal>
            <p className="kicker text-muted">
              {site.school} <span className="mx-2 text-line">/</span> The Yearbook · Vol. 01
            </p>
          </Reveal>

          <Reveal delay={0.08}>
            <h1 className="mt-6 font-serif text-[clamp(3.6rem,11vw,9rem)] leading-[0.88] tracking-[-0.02em] text-ink">
              The November
              <br />
              <span className="italic text-brand pr-2">Cohort</span>
            </h1>
          </Reveal>

          <Reveal delay={0.16}>
            <p className="mt-8 max-w-xl text-lg leading-relaxed text-ink-soft">
              One cohort of builders. One season of workflows, agents and late-night debugging. This is who we
              are, in our own words.
            </p>
          </Reveal>

          <Reveal delay={0.24}>
            <dl className="mt-10 grid max-w-xl grid-cols-3 border-y border-line">
              <Stat label="Programme" value="AI Automation Eng." />
              <Stat label="Class of" value={site.year} />
              <Stat label="Signed" value={String(signed)} />
            </dl>
          </Reveal>

          <Reveal delay={0.32}>
            <div className="mt-10 flex flex-wrap items-center gap-3">
              <Link
                href="/sign"
                className="rounded-full bg-brand px-7 py-3.5 font-medium text-white shadow-[0_12px_40px_-12px_rgba(155,85,245,0.7)] transition hover:brightness-110"
              >
                Sign the yearbook
              </Link>
              <a
                href="#class"
                className="rounded-full px-6 py-3.5 font-medium text-ink ring-1 ring-line transition hover:bg-card"
              >
                Meet the class ↓
              </a>
              {pdfPublished && <PdfDownload variant="light" />}
            </div>
          </Reveal>
        </div>

        <div className="lg:col-span-5">
          <Collage profiles={profiles.slice(0, 3)} />
        </div>
      </div>
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-l border-line py-4 pl-4 first:border-l-0 first:pl-0">
      <dt className="kicker text-muted">{label}</dt>
      <dd className="mt-1.5 font-serif text-xl text-ink sm:text-2xl">{value}</dd>
    </div>
  );
}

const COLLAGE_SLOTS = [
  "left-0 top-12 w-[54%] -rotate-[7deg]",
  "right-0 top-0 w-[54%] rotate-[4deg] z-10",
  "left-[24%] bottom-0 w-[52%] -rotate-[1.5deg] z-20",
];

function Collage({ profiles }: { profiles: Profile[] }) {
  return (
    <Reveal delay={0.2}>
      <div className="relative mx-auto h-[26rem] max-w-md sm:h-[32rem]">
        {COLLAGE_SLOTS.map((slot, i) => {
          const p = profiles[i];
          return (
            <div
              key={slot}
              className={`absolute ${slot} rounded-[6px] bg-card p-2.5 pb-11 shadow-[0_30px_60px_-30px_rgba(14,15,26,0.45)] ring-1 ring-line transition duration-500 hover:z-30 hover:rotate-0 hover:scale-[1.03]`}
            >
              <Portrait
                src={p?.photoUrl ?? null}
                name={p?.fullName ?? ""}
                seed={p?.id ?? `slot-${i}`}
                sizes="(min-width: 1024px) 240px, 50vw"
                priority
                className="rounded-[3px]"
              />
              <p className="absolute right-3 bottom-3 left-3 truncate text-center font-serif text-lg text-ink-soft italic">
                {p ? p.preferredName || p.fullName.split(" ")[0] : "Your photo here"}
              </p>
            </div>
          );
        })}
      </div>
    </Reveal>
  );
}

function NameTicker({ profiles }: { profiles: Profile[] }) {
  const items = profiles.length
    ? profiles.map((p) => p.fullName)
    : [site.programme, site.cohort, site.school];
  const row = [...items, ...items];

  return (
    <div className="overflow-hidden border-y border-line py-5" aria-hidden>
      <div className="flex w-max animate-marquee items-center">
        {[...row, ...row].map((name, i) => (
          <span key={i} className="flex items-center whitespace-nowrap">
            <span className="px-6 font-serif text-2xl text-ink-soft italic sm:text-3xl">{name}</span>
            <span className="text-brand text-sm">✦</span>
          </span>
        ))}
      </div>
    </div>
  );
}

function SectionHeading({
  index,
  label,
  title,
  intro,
}: {
  index: string;
  label: string;
  title: React.ReactNode;
  intro: string;
}) {
  return (
    <Reveal>
      <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-8">
          <p className="kicker text-muted">
            <span className="text-brand">{index}</span> — {label}
          </p>
          <h2 className="mt-4 font-serif text-[clamp(2.6rem,6vw,5rem)] leading-[0.95] tracking-[-0.01em] text-ink">
            {title}
          </h2>
        </div>
        <p className="max-w-sm text-ink-soft lg:col-span-4 lg:justify-self-end">{intro}</p>
      </div>
    </Reveal>
  );
}

function QuoteCard({ profile }: { profile: Profile }) {
  return (
    <Link
      href={`/class/${profile.id}`}
      className="group block rounded-2xl bg-card p-7 ring-1 ring-line transition hover:-translate-y-0.5 hover:ring-violet/40"
    >
      <span aria-hidden className="block font-serif text-6xl leading-[0.6] text-brand">
        “
      </span>
      <blockquote className="mt-4 font-serif text-2xl leading-snug text-ink">{profile.quote}</blockquote>
      <div className="mt-6 flex items-center gap-3 border-t border-line pt-5">
        <Portrait
          src={profile.photoUrl}
          name={profile.fullName}
          seed={profile.id}
          sizes="40px"
          className="w-10 shrink-0 rounded-full [&_span]:text-base"
        />
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-ink">{profile.fullName}</p>
          {profile.mostLikelyTo && (
            <p className="truncate text-xs text-muted">Most likely to {lowerFirst(profile.mostLikelyTo)}</p>
          )}
        </div>
      </div>
    </Link>
  );
}

function lowerFirst(s: string) {
  const t = s.replace(/^most likely to\s*/i, "");
  return t.charAt(0).toLowerCase() + t.slice(1);
}

function ClosingCall({ pdfPublished }: { pdfPublished: boolean }) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8">
      <Reveal>
        <div className="relative overflow-hidden rounded-[2rem] bg-[#0b0b14] px-8 py-16 text-white sm:px-14 sm:py-20">
          <div aria-hidden className="pointer-events-none absolute -top-32 -right-24 h-96 w-96 rounded-full bg-brand opacity-40 blur-3xl" />
          <div className="relative grid gap-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-8">
              <Logo variant="onDark" height={28} />
              <h2 className="mt-10 font-serif text-[clamp(2.6rem,6vw,4.75rem)] leading-[0.95]">
                Your page is <span className="italic">waiting.</span>
              </h2>
              <p className="mt-5 max-w-lg text-white/70">
                Add your photo, your story and your yearbook quote. It takes about five minutes, and an admin will
                publish it once it’s reviewed.
              </p>
            </div>
            <div className="flex flex-col items-start gap-3 lg:col-span-4 lg:items-end lg:justify-self-end">
              <Link
                href="/sign"
                className="inline-block rounded-full bg-white px-7 py-3.5 font-medium text-[#0b0b14] transition hover:bg-white/90"
              >
                Sign the yearbook →
              </Link>
              {pdfPublished && <PdfDownload variant="dark" />}
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
