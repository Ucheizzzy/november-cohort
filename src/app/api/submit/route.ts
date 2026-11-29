import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isDemo, submitProfile } from "@/lib/backend";
import { accessCodeMatches, backendFailure, fail, validateData, validatePhoto } from "@/lib/api";

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return fail("Invalid request.");
  }

  if (!isDemo && !process.env.ACCESS_CODE) {
    console.error("ACCESS_CODE is not set: submissions are disabled.");
    return fail("Submissions are not open yet.", 503);
  }
  if (process.env.ACCESS_CODE && !accessCodeMatches(body.accessCode)) {
    return fail("That access code isn't right. Check the cohort group chat.", 401);
  }

  const result = validateData(body.data);
  if ("error" in result) return fail(result.error);

  const photo = validatePhoto(body.photo);
  if (!photo) return fail("Please add a photo (JPG, PNG or WebP, under 3 MB).");

  try {
    const saved = await submitProfile(result.data, photo);
    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true, editToken: saved.editToken });
  } catch (err) {
    return backendFailure(err);
  }
}
