import type { Facilitator } from "@/lib/types";
import { Portrait } from "./portrait";
import { Reveal } from "./reveal";

/**
 * "The Faculty": a dark band that stands apart from the student sections.
 * One facilitator gets a featured spread; two or more sit side by side.
 */
export function FacultySection({ facilitators, index }: { facilitators: Facilitator[]; index: string }) {
  if (facilitators.length === 0) return null;
  const single = facilitators.length === 1;

  return (
    <section id="faculty" className="relative scroll-mt-16 overflow-hidden bg-[#0b0b14] text-white">
      <div aria-hidden className="pointer-events-none absolute -top-40 -left-32 h-[34rem] w-[34rem] rounded-full bg-brand opacity-25 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -right-40 -bottom-48 h-[30rem] w-[30rem] rounded-full bg-blue opacity-20 blur-3xl" />

      <div className="relative mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8 lg:py-32">
        <Reveal>
          <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-8">
              <p className="kicker text-white/60">
                <span className="text-brand">{index}</span> — The Faculty
              </p>
              <h2 className="mt-4 font-serif text-[clamp(2.6rem,6vw,5rem)] leading-[0.95] tracking-[-0.01em]">
                {single ? "The person who " : "The people who "}
                <span className="italic text-brand">taught us</span>
              </h2>
            </div>
            <p className="max-w-sm text-white/65 lg:col-span-4 lg:justify-self-end">
              Every cohort has someone who stayed late, answered the questions and believed in the work. Here’s
              ours, in their own words.
            </p>
          </div>
        </Reveal>

        {single ? (
          <Featured f={facilitators[0]} />
        ) : (
          <div className={`mt-16 grid gap-10 ${facilitators.length === 2 ? "md:grid-cols-2" : "md:grid-cols-2 lg:grid-cols-3"}`}>
            {facilitators.map((f, i) => (
              <Reveal key={f.id} delay={i * 0.1}>
                <Card f={f} />
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function Featured({ f }: { f: Facilitator }) {
  return (
    <div className="mt-16 grid gap-12 lg:grid-cols-12 lg:items-center lg:gap-16">
      <Reveal className="lg:col-span-5">
        <div className="rounded-[10px] bg-white/[0.06] p-3 pb-4 ring-1 ring-white/10">
          <Portrait src={f.photoUrl} name={f.fullName} seed={f.id} sizes="(min-width: 1024px) 40vw, 92vw" className="rounded-[6px]" />
        </div>
      </Reveal>
      <Reveal delay={0.1} className="lg:col-span-7">
        <p className="kicker text-white/60">{f.role}</p>
        <h3 className="mt-4 font-serif text-[clamp(2.8rem,6vw,5rem)] leading-[0.92]">{f.fullName}</h3>
        {f.note && (
          <blockquote className="relative mt-10 border-l-2 border-violet/70 pl-8">
            <span aria-hidden className="absolute -top-6 left-6 font-serif text-8xl leading-none text-brand">
              “
            </span>
            <p className="pt-6 font-serif text-[clamp(1.6rem,3vw,2.3rem)] leading-[1.2] italic text-white/95">{f.note}</p>
          </blockquote>
        )}
        {f.bio && <p className="mt-10 max-w-2xl leading-relaxed text-white/70">{f.bio}</p>}
        <LinkedIn href={f.linkedin} />
      </Reveal>
    </div>
  );
}

function Card({ f }: { f: Facilitator }) {
  return (
    <article className="flex h-full flex-col rounded-2xl bg-white/[0.05] p-3 ring-1 ring-white/10">
      <Portrait src={f.photoUrl} name={f.fullName} seed={f.id} sizes="(min-width: 768px) 45vw, 92vw" className="rounded-xl" />
      <div className="flex flex-1 flex-col px-3 pt-6 pb-4">
        <p className="kicker text-white/60">{f.role}</p>
        <h3 className="mt-2 font-serif text-4xl leading-tight">{f.fullName}</h3>
        {f.note && (
          <p className="mt-5 border-t border-white/10 pt-5 font-serif text-2xl leading-snug italic text-white/90">
            <span className="text-brand">“</span>
            {f.note}
            <span className="text-brand">”</span>
          </p>
        )}
        {f.bio && <p className="mt-5 text-sm leading-relaxed text-white/65">{f.bio}</p>}
        <div className="mt-auto">
          <LinkedIn href={f.linkedin} />
        </div>
      </div>
    </article>
  );
}

function LinkedIn({ href }: { href: string }) {
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="mt-8 inline-block rounded-full px-5 py-2.5 text-sm font-medium text-white ring-1 ring-white/20 transition hover:bg-white/10"
    >
      LinkedIn ↗
    </a>
  );
}
