import { isAdmin } from "@/lib/admin-auth";
import { adminGetData } from "@/lib/backend";
import { renderYearbookPdf } from "@/lib/pdf/render";
import type { Facilitator, Profile } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Admin preview: always available, always fresh, never cached. Same content rules as the public PDF. */
export async function GET() {
  if (!(await isAdmin())) return new Response("Not signed in", { status: 401 });

  const data = await adminGetData();
  // Only public fields go into the PDF: never email, phone or edit tokens.
  const profiles: Profile[] = data.profiles
    .filter((p) => p.status === "approved")
    .map((p) => ({
      id: p.id,
      createdAt: p.createdAt,
      fullName: p.fullName,
      preferredName: p.preferredName,
      location: p.location,
      headline: p.headline,
      bio: p.bio,
      quote: p.quote,
      memory: p.memory,
      mostLikelyTo: p.mostLikelyTo,
      favoriteTool: p.favoriteTool,
      funFact: p.funFact,
      linkedin: p.linkedin,
      github: p.github,
      website: p.website,
      photoUrl: p.photoUrl,
    }))
    .sort((a, b) => a.fullName.localeCompare(b.fullName));
  const facilitators: Facilitator[] = data.facilitators
    .filter((f) => f.status === "visible")
    .map((f) => ({
      id: f.id,
      sortOrder: f.sortOrder,
      fullName: f.fullName,
      role: f.role,
      bio: f.bio,
      note: f.note,
      linkedin: f.linkedin,
      photoUrl: f.photoUrl,
    }));

  const pdf = await renderYearbookPdf(profiles, facilitators);
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'inline; filename="yearbook-preview.pdf"',
      "Cache-Control": "no-store",
    },
  });
}
