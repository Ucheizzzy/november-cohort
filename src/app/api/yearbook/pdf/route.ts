import { getYearbook } from "@/lib/backend";
import { renderYearbookPdf } from "@/lib/pdf/render";
import { site } from "@/lib/site";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const FILENAME = `${site.title.replace(/\s+/g, "-")}-Yearbook-${site.year}.pdf`;

/** Public download. Only available once an admin has published the PDF. */
export async function GET() {
  const { profiles, facilitators, pdfPublished } = await getYearbook();
  if (!pdfPublished) {
    return new Response("The yearbook PDF hasn't been published yet.", {
      status: 404,
      headers: { "Cache-Control": "no-store" },
    });
  }

  const pdf = await renderYearbookPdf(profiles, facilitators);
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${FILENAME}"`,
      // Vercel's CDN keeps a copy for 5 minutes, so repeat downloads are instant.
      "Cache-Control": "public, max-age=0, s-maxage=300",
    },
  });
}
