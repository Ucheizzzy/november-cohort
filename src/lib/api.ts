import "server-only";
import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { BackendError, type PhotoPayload } from "./backend";
import { MAX_PHOTO_BYTES, profileSchema, type ProfileInput } from "./schema";

const MESSAGES: Record<string, string> = {
  already_submitted:
    "There's already a profile with this email. Use the private edit link you received to update it, or ask an admin to resend it.",
  email_taken: "Another classmate is already using this email.",
  not_found: "This edit link isn't valid any more. Ask an admin for a new one.",
  photo_required: "Please add a photo.",
  bad_photo_type: "Please use a JPG, PNG or WebP photo.",
  photo_too_large: "That photo is too large. Try a smaller one.",
  missing_fields: "Some required details are missing.",
};

export function fail(message: string, status = 400) {
  return NextResponse.json({ ok: false, error: message }, { status });
}

export function backendFailure(err: unknown) {
  if (err instanceof BackendError && MESSAGES[err.code]) return fail(MESSAGES[err.code], 400);
  console.error("Backend error:", err);
  return fail("Something went wrong saving your profile. Please try again in a minute.", 502);
}

export function validateData(input: unknown): { data: ProfileInput } | { error: string } {
  const parsed = profileSchema.safeParse(input);
  if (parsed.success) return { data: parsed.data };
  return { error: parsed.error.issues[0]?.message ?? "Please check your details." };
}

const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);

export function validatePhoto(input: unknown): PhotoPayload | null {
  if (!input || typeof input !== "object") return null;
  const { base64, mimeType } = input as Record<string, unknown>;
  if (typeof base64 !== "string" || typeof mimeType !== "string" || !ALLOWED_MIME.has(mimeType)) return null;
  const clean = base64.replace(/^data:[^,]+,/, "");
  if (!clean || !/^[A-Za-z0-9+/=]+$/.test(clean)) return null;
  if ((clean.length * 3) / 4 > MAX_PHOTO_BYTES) return null;
  return { base64: clean, mimeType };
}

export function accessCodeMatches(given: unknown): boolean {
  const expected = process.env.ACCESS_CODE?.trim().toLowerCase();
  if (!expected || typeof given !== "string") return false;
  const a = Buffer.from(given.trim().toLowerCase());
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
