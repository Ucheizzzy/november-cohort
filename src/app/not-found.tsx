import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-2xl flex-col items-center justify-center px-4 py-24 text-center">
      <p className="kicker text-muted">404</p>
      <h1 className="mt-5 font-serif text-6xl leading-none text-ink">
        This page is <span className="italic text-brand">blank.</span>
      </h1>
      <p className="mt-5 text-ink-soft">
        It may not be approved yet, or the link has changed.
      </p>
      <Link href="/" className="mt-10 rounded-full bg-ink px-6 py-3 font-medium text-paper">
        Back to the yearbook
      </Link>
    </div>
  );
}
