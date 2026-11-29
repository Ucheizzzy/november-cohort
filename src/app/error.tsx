"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-2xl flex-col items-center justify-center px-4 py-24 text-center">
      <p className="kicker text-muted">Something went wrong</p>
      <h1 className="mt-5 font-serif text-6xl leading-none text-ink">
        The pages are <span className="italic text-brand">stuck.</span>
      </h1>
      <p className="mt-5 text-ink-soft">We couldn’t load the yearbook just now. Please try again in a moment.</p>
      <button onClick={reset} className="mt-10 rounded-full bg-ink px-6 py-3 font-medium text-paper">
        Try again
      </button>
    </div>
  );
}
