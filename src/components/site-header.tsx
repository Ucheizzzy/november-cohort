import Link from "next/link";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-paper/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-3" aria-label="Yearbook home">
          <Logo height={30} />
        </Link>

        <nav className="flex items-center gap-1 text-sm sm:gap-2">
          <Link href="/#class" className="hidden rounded-full px-3 py-2 text-ink-soft transition hover:text-ink sm:block">
            The Class
          </Link>
          <Link href="/#wall" className="hidden rounded-full px-3 py-2 text-ink-soft transition hover:text-ink sm:block">
            The Wall
          </Link>
          <ThemeToggle />
          <Link
            href="/sign"
            className="ml-1 rounded-full bg-ink px-4 py-2 font-medium whitespace-nowrap text-paper transition hover:opacity-85 sm:ml-2"
          >
            Sign the yearbook
          </Link>
        </nav>
      </div>
    </header>
  );
}
