import Link from "next/link";
import type { Profile } from "@/lib/types";
import { Portrait } from "./portrait";

export const pad = (n: number) => String(n).padStart(2, "0");

export function ProfileCard({ profile, number }: { profile: Profile; number: number }) {
  return (
    <Link href={`/class/${profile.id}`} className="group block focus:outline-none" aria-label={profile.fullName}>
      <figure>
        <div className="relative overflow-hidden rounded-2xl ring-1 ring-line transition duration-500 group-hover:-translate-y-1 group-hover:shadow-[0_24px_60px_-24px_rgba(91,61,245,0.45)] group-focus-visible:ring-2 group-focus-visible:ring-violet">
          <Portrait
            src={profile.photoUrl}
            name={profile.fullName}
            seed={profile.id}
            className="transition duration-700 group-hover:scale-[1.03] [&_img]:saturate-[0.85] group-hover:[&_img]:saturate-100"
          />
          {profile.quote && (
            <figcaption className="absolute inset-0 flex items-end bg-linear-to-t from-black/80 via-black/30 to-transparent p-5 opacity-0 transition duration-500 group-hover:opacity-100 group-focus-visible:opacity-100">
              <p className="translate-y-3 font-serif text-xl leading-snug text-white italic transition duration-500 group-hover:translate-y-0">
                “{profile.quote}”
              </p>
            </figcaption>
          )}
        </div>

        <div className="mt-4 flex items-baseline justify-between gap-3">
          <span className="kicker text-muted">No. {pad(number)}</span>
          {profile.location && <span className="kicker truncate text-muted">{profile.location}</span>}
        </div>
        <h3 className="mt-1 font-serif text-[1.75rem] leading-tight text-ink">{profile.fullName}</h3>
        <p className="mt-1 line-clamp-2 text-sm text-ink-soft">{profile.headline}</p>
      </figure>
    </Link>
  );
}

/** Placeholder for a classmate who hasn't signed (or been approved) yet. */
export function EmptySeat({ number }: { number: number }) {
  return (
    <Link href="/sign" className="group block">
      <div className="flex aspect-[4/5] flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-line bg-paper-2/50 text-center transition group-hover:border-violet/60">
        <span className="font-serif text-6xl text-muted/40 italic transition group-hover:text-brand">{pad(number)}</span>
        <span className="kicker text-muted">Awaiting signature</span>
      </div>
      <div className="mt-4">
        <span className="kicker text-muted">No. {pad(number)}</span>
        <p className="mt-1 font-serif text-[1.75rem] leading-tight text-muted italic">This could be you</p>
      </div>
    </Link>
  );
}
