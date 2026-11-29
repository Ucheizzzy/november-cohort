import { site } from "@/lib/site";
import { Mark } from "./logo";

export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 py-10 sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div className="flex items-center gap-4">
          <Mark size={24} />
          <p className="text-sm text-muted">
            {site.school} · {site.programme}
            <br className="sm:hidden" />
            <span className="hidden sm:inline"> · </span>
            {site.cohort}
          </p>
        </div>
        <p className="font-serif text-lg italic text-ink-soft">Made by the class, for the class.</p>
      </div>
    </footer>
  );
}
