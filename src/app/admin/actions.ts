"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  adminConfigured,
  endAdminSession,
  isAdmin,
  passwordMatches,
  startAdminSession,
} from "@/lib/admin-auth";
import {
  adminDeleteFacilitator,
  adminDeleteProfile,
  adminMoveFacilitator,
  adminSetFacilitatorStatus,
  adminSetPdfPublished,
  adminSetStatus,
  BackendError,
} from "@/lib/backend";
import type { FacilitatorStatus, ProfileStatus } from "@/lib/types";

export type LoginState = { error?: string } | undefined;
export type ActionResult = { ok: true } | { ok: false; error: string };

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  if (!adminConfigured()) {
    return { error: "Admin access isn't set up yet. Add ADMIN_PASSWORD to the environment variables." };
  }
  const password = String(formData.get("password") ?? "");
  if (!passwordMatches(password)) {
    await new Promise((r) => setTimeout(r, 800)); // slows down password guessing
    return { error: "That password isn't right." };
  }
  await startAdminSession();
  redirect("/admin");
}

export async function logoutAction() {
  await endAdminSession();
  redirect("/admin/login");
}

const STATUSES: ProfileStatus[] = ["pending", "approved", "hidden"];

async function guarded(run: () => Promise<void>): Promise<ActionResult> {
  if (!(await isAdmin())) return { ok: false, error: "Your session has expired. Please log in again." };
  try {
    await run();
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (err) {
    console.error("Admin action failed:", err);
    const notFound = err instanceof BackendError && err.code === "not_found";
    return { ok: false, error: notFound ? "That profile no longer exists." : "Something went wrong. Please try again." };
  }
}

export async function setStatusAction(id: string, status: ProfileStatus) {
  if (!STATUSES.includes(status)) return { ok: false, error: "Unknown status." } as ActionResult;
  return guarded(() => adminSetStatus(id, status));
}

export async function deleteProfileAction(id: string) {
  return guarded(() => adminDeleteProfile(id));
}

/* ── Facilitators ── */

export async function setFacilitatorStatusAction(id: string, status: FacilitatorStatus) {
  if (status !== "visible" && status !== "hidden") return { ok: false, error: "Unknown status." } as ActionResult;
  return guarded(() => adminSetFacilitatorStatus(id, status));
}

export async function moveFacilitatorAction(id: string, direction: "up" | "down") {
  if (direction !== "up" && direction !== "down") return { ok: false, error: "Unknown direction." } as ActionResult;
  return guarded(() => adminMoveFacilitator(id, direction));
}

export async function deleteFacilitatorAction(id: string) {
  return guarded(() => adminDeleteFacilitator(id));
}

/* ── Yearbook PDF ── */

export async function setPdfPublishedAction(published: boolean) {
  return guarded(() => adminSetPdfPublished(Boolean(published)));
}
