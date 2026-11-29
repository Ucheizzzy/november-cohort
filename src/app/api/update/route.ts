import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { updateProfile } from "@/lib/backend";
import { backendFailure, fail, validateData, validatePhoto } from "@/lib/api";

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return fail("Invalid request.");
  }

  const token = typeof body.token === "string" ? body.token.trim() : "";
  if (!token) return fail("Missing edit link.", 401);

  const result = validateData(body.data);
  if ("error" in result) return fail(result.error);

  let photo = null;
  if (body.photo) {
    photo = validatePhoto(body.photo);
    if (!photo) return fail("Please use a JPG, PNG or WebP photo under 3 MB.");
  }

  try {
    await updateProfile(token, result.data, photo);
    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true });
  } catch (err) {
    return backendFailure(err);
  }
}
