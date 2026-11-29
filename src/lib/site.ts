/**
 * Public address, used for link previews when a page is shared.
 * On Vercel this is filled in automatically from the project's production
 * domain, so NEXT_PUBLIC_SITE_URL is only needed for a custom domain.
 */
function siteUrl() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL;
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return "http://localhost:3000";
}

export const site = {
  school: "10Alytics AI School",
  programme: "AI Automation Engineering",
  cohort: "November 2026 Cohort",
  title: "The November Cohort",
  year: "2026",
  url: siteUrl(),
};
