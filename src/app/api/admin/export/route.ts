import { isAdmin } from "@/lib/admin-auth";
import { adminListProfiles } from "@/lib/backend";

export const dynamic = "force-dynamic";

const COLUMNS = [
  "fullName", "preferredName", "email", "phone", "status", "location", "headline", "bio", "quote",
  "mostLikelyTo", "favoriteTool", "memory", "funFact", "linkedin", "github", "website",
  "photoUrl", "createdAt", "updatedAt",
] as const;

function cell(value: unknown) {
  let s = String(value ?? "");
  // Stop spreadsheet apps treating text as a formula.
  if (/^[=+\-@]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function GET(req: Request) {
  if (!(await isAdmin())) return new Response("Not signed in", { status: 401 });

  const origin = new URL(req.url).origin;
  const profiles = await adminListProfiles();
  const header = [...COLUMNS, "editLink"];
  const rows = profiles.map((p) => [...COLUMNS.map((c) => cell(p[c])), cell(`${origin}/edit/${p.editToken}`)].join(","));
  const csv = "﻿" + [header.join(","), ...rows].join("\r\n");
  const date = new Date().toISOString().slice(0, 10);

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="yearbook-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
