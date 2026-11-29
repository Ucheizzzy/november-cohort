import "server-only";
import { demoProfiles } from "./demo";
import type { OwnerProfile, Profile } from "./types";
import type { ProfileInput } from "./schema";

const SCRIPT_URL = process.env.APPS_SCRIPT_URL;
const SCRIPT_SECRET = process.env.APPS_SCRIPT_SECRET;

/** Without backend credentials the site runs on sample data so the design can be previewed. */
export const isDemo = !SCRIPT_URL || !SCRIPT_SECRET;

export const PROFILES_TAG = "profiles";

type RawProfile = Omit<Profile, "photoUrl"> & { photoFileId: string };
type RawOwner = RawProfile & { email: string; status: OwnerProfile["status"] };

export type PhotoPayload = { base64: string; mimeType: string };

export class BackendError extends Error {
  constructor(public code: string) {
    super(code);
  }
}

function drivePhotoUrl(fileId: string): string | null {
  return fileId ? `https://lh3.googleusercontent.com/d/${encodeURIComponent(fileId)}=w1200` : null;
}

function toProfile({ photoFileId, ...rest }: RawProfile): Profile {
  return { ...rest, photoUrl: drivePhotoUrl(photoFileId) };
}

async function parse<T>(res: Response): Promise<T & { ok: boolean; error?: string }> {
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    // Apps Script returns an HTML page when the deployment is wrong (e.g. not shared with "Anyone").
    console.error("Apps Script returned non-JSON:", res.status, text.slice(0, 300));
    throw new BackendError("bad_backend_response");
  }
}

async function scriptGet<T>(params: Record<string, string>, revalidate: number | false) {
  const url = new URL(SCRIPT_URL!);
  url.search = new URLSearchParams({ ...params, key: SCRIPT_SECRET! }).toString();
  const res = await fetch(
    url,
    revalidate === false ? { cache: "no-store" } : { next: { revalidate, tags: [PROFILES_TAG] } },
  );
  const body = await parse<T>(res);
  if (!body.ok) throw new BackendError(body.error ?? "unknown_error");
  return body;
}

async function scriptPost<T>(payload: Record<string, unknown>) {
  // Apps Script answers POSTs with a 302 redirect; fetch follows it and returns the JSON.
  const res = await fetch(SCRIPT_URL!, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ ...payload, key: SCRIPT_SECRET }),
    redirect: "follow",
    cache: "no-store",
  });
  const body = await parse<T>(res);
  if (!body.ok) throw new BackendError(body.error ?? "unknown_error");
  return body;
}

const byName = (a: Profile, b: Profile) => a.fullName.localeCompare(b.fullName);

/** Approved profiles (alphabetical) plus how many classmates have submitted in total. */
export async function listProfiles(): Promise<{ profiles: Profile[]; submitted: number }> {
  if (isDemo) return { profiles: [...demoProfiles].sort(byName), submitted: demoProfiles.length };
  const body = await scriptGet<{ profiles: RawProfile[]; submitted: number }>({ action: "list" }, 60);
  return { profiles: body.profiles.map(toProfile).sort(byName), submitted: body.submitted };
}

export async function getProfileByToken(token: string): Promise<OwnerProfile | null> {
  if (isDemo) {
    return token === "demo" ? { ...demoProfiles[0], email: "amara@example.com", status: "pending" } : null;
  }
  try {
    const body = await scriptGet<{ profile: RawOwner }>({ action: "byToken", token }, false);
    const { email, status, ...rest } = body.profile;
    return { ...toProfile(rest), email, status };
  } catch (err) {
    if (err instanceof BackendError && err.code === "not_found") return null;
    throw err;
  }
}

export async function submitProfile(data: ProfileInput, photo: PhotoPayload) {
  if (isDemo) return { id: "demo-amara", editToken: "demo" };
  const body = await scriptPost<{ id: string; editToken: string }>({ action: "submit", data, photo });
  return { id: body.id, editToken: body.editToken };
}

export async function updateProfile(token: string, data: ProfileInput, photo: PhotoPayload | null) {
  if (isDemo) return { id: "demo-amara" };
  const body = await scriptPost<{ id: string }>({ action: "update", token, data, photo });
  return { id: body.id };
}
