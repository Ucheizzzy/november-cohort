import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isAdmin } from "@/lib/admin-auth";
import { adminSaveFacilitator } from "@/lib/backend";
import { backendFailure, fail, validatePhoto } from "@/lib/api";
import { facilitatorSchema } from "@/lib/schema";

/** Creates a facilitator (no id) or updates one (with id). Admin only. */
export async function POST(req: Request) {
  if (!(await isAdmin())) return fail("Your session has expired. Please log in again.", 401);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return fail("Invalid request.");
  }

  const id = typeof body.id === "string" && body.id ? body.id : null;

  const parsed = facilitatorSchema.safeParse(body.data);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Please check the details.");

  let photo = null;
  if (body.photo) {
    photo = validatePhoto(body.photo);
    if (!photo) return fail("Please use a JPG, PNG or WebP photo under 3 MB.");
  }

  try {
    const saved = await adminSaveFacilitator(id, parsed.data, photo);
    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true, id: saved.id });
  } catch (err) {
    return backendFailure(err);
  }
}
