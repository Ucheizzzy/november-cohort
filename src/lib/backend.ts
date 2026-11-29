import "server-only";
import { demoFacilitators, demoProfiles } from "./demo";
import type {
  AdminFacilitator,
  AdminProfile,
  Facilitator,
  FacilitatorStatus,
  OwnerProfile,
  Profile,
  ProfileStatus,
  Yearbook,
} from "./types";
import type { FacilitatorInput, ProfileInput } from "./schema";

const SCRIPT_URL = process.env.APPS_SCRIPT_URL;
const SCRIPT_SECRET = process.env.APPS_SCRIPT_SECRET;

/** Without backend credentials the site runs on sample data so the design can be previewed. */
export const isDemo = !SCRIPT_URL || !SCRIPT_SECRET;

export const PROFILES_TAG = "profiles";

type RawProfile = Omit<Profile, "photoUrl"> & { photoFileId: string };
type RawOwner = RawProfile & { email: string; phone?: string; status: OwnerProfile["status"] };
type RawFacilitator = Omit<Facilitator, "photoUrl" | "sortOrder"> & { photoFileId: string; sortOrder: string | number };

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

function toFacilitator({ photoFileId, sortOrder, ...rest }: RawFacilitator): Facilitator {
  return { ...rest, sortOrder: Number(sortOrder) || 0, photoUrl: drivePhotoUrl(photoFileId) };
}

/**
 * Everything the public site shows: approved students (alphabetical), the
 * submission count, visible facilitators (in display order) and whether the
 * PDF is published. Cached for 60 seconds.
 */
export async function getYearbook(): Promise<Yearbook> {
  if (isDemo) {
    return {
      profiles: [...demoProfiles].sort(byName),
      submitted: demoProfiles.length,
      facilitators: demoFacilitators,
      pdfPublished: true,
    };
  }
  const body = await scriptGet<{
    profiles: RawProfile[];
    submitted: number;
    facilitators?: RawFacilitator[];
    settings?: Record<string, string>;
  }>({ action: "list" }, 60);
  return {
    profiles: body.profiles.map(toProfile).sort(byName),
    submitted: body.submitted,
    // Older Apps Script deployments don't return these yet.
    facilitators: (body.facilitators ?? []).map(toFacilitator),
    pdfPublished: body.settings?.pdfPublished === "true",
  };
}

/** Approved profiles (alphabetical) plus how many classmates have submitted in total. */
export async function listProfiles(): Promise<{ profiles: Profile[]; submitted: number }> {
  const { profiles, submitted } = await getYearbook();
  return { profiles, submitted };
}

export async function getProfileByToken(token: string): Promise<OwnerProfile | null> {
  if (isDemo) {
    return token === "demo"
      ? { ...demoProfiles[0], email: "amara@example.com", phone: "", status: "pending" }
      : null;
  }
  try {
    const body = await scriptGet<{ profile: RawOwner }>({ action: "byToken", token }, false);
    const { email, phone, status, ...rest } = body.profile;
    return { ...toProfile(rest), email, phone: phone ?? "", status };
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

/* ───────────────────────── Admin (server-only, caller must check the session) ───────────────────────── */

type RawAdmin = RawOwner & { updatedAt: string; editToken: string };
type RawAdminFacilitator = RawFacilitator & {
  email: string;
  phone: string;
  status: FacilitatorStatus;
  createdAt: string;
  updatedAt: string;
};

const demoStatuses: ProfileStatus[] = ["approved", "pending", "approved", "hidden", "approved", "pending"];

export type AdminData = {
  profiles: AdminProfile[];
  facilitators: AdminFacilitator[];
  pdfPublished: boolean;
  /** The deployed Apps Script predates facilitators and settings: redeploy a new version. */
  backendOutdated: boolean;
};

/** Every student and facilitator regardless of status, plus settings. Never cached. */
export async function adminGetData(): Promise<AdminData> {
  if (isDemo) {
    return {
      profiles: demoProfiles.map((p, i) => ({
        ...p,
        email: `${p.fullName.split(" ")[0].toLowerCase()}@example.com`,
        phone: "+234 801 234 5678",
        status: demoStatuses[i % demoStatuses.length],
        updatedAt: p.createdAt,
        editToken: "demo",
      })),
      facilitators: demoFacilitators.map((f) => ({
        ...f,
        email: "facilitator@example.com",
        phone: "",
        status: "visible" as const,
        createdAt: "2026-11-01T09:00:00.000Z",
        updatedAt: "2026-11-01T09:00:00.000Z",
      })),
      pdfPublished: false,
      backendOutdated: false,
    };
  }
  const body = await scriptGet<{
    profiles: RawAdmin[];
    facilitators?: RawAdminFacilitator[];
    settings?: Record<string, string>;
  }>({ action: "adminList" }, false);

  return {
    profiles: body.profiles.map(({ email, phone, status, updatedAt, editToken, ...rest }) => ({
      ...toProfile(rest),
      email,
      phone: phone ?? "",
      status,
      updatedAt,
      editToken,
    })),
    // `facilitators` is missing until the new Apps Script version is deployed.
    facilitators: (body.facilitators ?? []).map(({ email, phone, status, createdAt, updatedAt, ...rest }) => ({
      ...toFacilitator(rest),
      email,
      phone,
      status,
      createdAt,
      updatedAt,
    })),
    pdfPublished: body.settings?.pdfPublished === "true",
    backendOutdated: !Array.isArray(body.facilitators),
  };
}

export async function adminListProfiles(): Promise<AdminProfile[]> {
  return (await adminGetData()).profiles;
}

export async function adminSetStatus(id: string, status: ProfileStatus) {
  if (isDemo) return;
  await scriptPost({ action: "adminSetStatus", id, status });
}

export async function adminUpdateProfile(id: string, data: ProfileInput, photo: PhotoPayload | null) {
  if (isDemo) return;
  await scriptPost({ action: "adminUpdate", id, data, photo });
}

export async function adminDeleteProfile(id: string) {
  if (isDemo) return;
  await scriptPost({ action: "adminDelete", id });
}

/* ── Facilitators ── */

/** Creates a facilitator when id is null, otherwise updates it. */
export async function adminSaveFacilitator(id: string | null, data: FacilitatorInput, photo: PhotoPayload | null) {
  if (isDemo) return { id: id ?? "demo-facilitator" };
  const body = await scriptPost<{ id: string }>({ action: "facilitatorSave", id, data, photo });
  return { id: body.id };
}

export async function adminSetFacilitatorStatus(id: string, status: FacilitatorStatus) {
  if (isDemo) return;
  await scriptPost({ action: "facilitatorSetStatus", id, status });
}

export async function adminMoveFacilitator(id: string, direction: "up" | "down") {
  if (isDemo) return;
  await scriptPost({ action: "facilitatorMove", id, direction });
}

export async function adminDeleteFacilitator(id: string) {
  if (isDemo) return;
  await scriptPost({ action: "facilitatorDelete", id });
}

/* ── Settings ── */

export async function adminSetPdfPublished(published: boolean) {
  if (isDemo) return;
  await scriptPost({ action: "setSetting", settingKey: "pdfPublished", value: published ? "true" : "false" });
}
