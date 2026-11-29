import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isAdmin } from "@/lib/admin-auth";
import { adminUpdateProfile } from "@/lib/backend";
import { backendFailure, fail, validateData, validatePhoto } from "@/lib/api";

export async function POST(req: Request) {
  if (!(await isAdmin())) return fail("Your session has expired. Please log in again.", 401);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return fail("Invalid request.");
  }

  const id = typeof body.id === "string" ? body.id : "";
  if (!id) return fail("Missing profile id.");

  const result = validateData(body.data);
  if ("error" in result) return fail(result.error);

  let photo = null;
  if (body.photo) {
    photo = validatePhoto(body.photo);
    if (!photo) return fail("Please use a JPG, PNG or WebP photo under 3 MB.");
  }

  try {
    await adminUpdateProfile(id, result.data, photo);
    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true });
  } catch (err) {
    return backendFailure(err);
  }
}
