import { z } from "zod";

export const LIMITS = {
  fullName: 80,
  preferredName: 40,
  email: 120,
  phone: 30,
  location: 60,
  headline: 90,
  bio: 700,
  quote: 200,
  memory: 300,
  mostLikelyTo: 100,
  favoriteTool: 60,
  funFact: 200,
  linkedin: 200,
  github: 200,
  website: 200,
} as const;

export const FACILITATOR_LIMITS = {
  fullName: 80,
  role: 90,
  email: 120,
  phone: 30,
  bio: 900,
  note: 600,
  linkedin: 200,
} as const;

const text = (max: number) => z.string().trim().max(max, `Keep it under ${max} characters`);

const optionalUrl = text(200).refine(
  (v) => v === "" || /^https?:\/\/[^\s.]+\.[^\s]+$/i.test(v),
  "Paste the full link, starting with https://",
);

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const email = text(120).regex(EMAIL, "Enter a valid email address");
const optionalEmail = text(120).refine((v) => v === "" || EMAIL.test(v), "Enter a valid email address");

/** Optional; digits with an optional leading +, spaces, dashes or brackets. */
const phone = text(30).refine(
  (v) => v === "" || (/^\+?[\d\s()-]+$/.test(v) && v.replace(/\D/g, "").length >= 7),
  "Enter a valid phone number, e.g. +234 801 234 5678",
);

export const profileSchema = z.object({
  fullName: text(LIMITS.fullName).min(2, "Please enter your full name"),
  preferredName: text(LIMITS.preferredName),
  email,
  phone,
  location: text(LIMITS.location),
  headline: text(LIMITS.headline).min(2, "Add a short headline"),
  bio: text(LIMITS.bio).min(40, "Tell us a little more (at least 40 characters)"),
  quote: text(LIMITS.quote).min(2, "Every yearbook needs a quote"),
  memory: text(LIMITS.memory),
  mostLikelyTo: text(LIMITS.mostLikelyTo),
  favoriteTool: text(LIMITS.favoriteTool),
  funFact: text(LIMITS.funFact),
  linkedin: optionalUrl,
  github: optionalUrl,
  website: optionalUrl,
});

export type ProfileInput = z.infer<typeof profileSchema>;
export type ProfileField = keyof ProfileInput;

export const emptyProfile: ProfileInput = {
  fullName: "",
  preferredName: "",
  email: "",
  phone: "",
  location: "",
  headline: "",
  bio: "",
  quote: "",
  memory: "",
  mostLikelyTo: "",
  favoriteTool: "",
  funFact: "",
  linkedin: "",
  github: "",
  website: "",
};

export const facilitatorSchema = z.object({
  fullName: text(FACILITATOR_LIMITS.fullName).min(2, "Please enter the full name"),
  role: text(FACILITATOR_LIMITS.role).min(2, "Add a role, e.g. Lead Facilitator"),
  email: optionalEmail,
  phone,
  bio: text(FACILITATOR_LIMITS.bio),
  note: text(FACILITATOR_LIMITS.note),
  linkedin: optionalUrl,
});

export type FacilitatorInput = z.infer<typeof facilitatorSchema>;
export type FacilitatorField = keyof FacilitatorInput;

export const emptyFacilitator: FacilitatorInput = {
  fullName: "",
  role: "",
  email: "",
  phone: "",
  bio: "",
  note: "",
  linkedin: "",
};

export const MAX_PHOTO_BYTES = 3 * 1024 * 1024;
