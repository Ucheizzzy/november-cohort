import { z } from "zod";

export const LIMITS = {
  fullName: 80,
  preferredName: 40,
  email: 120,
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

const text = (max: number) => z.string().trim().max(max, `Keep it under ${max} characters`);

const optionalUrl = text(200).refine(
  (v) => v === "" || /^https?:\/\/[^\s.]+\.[^\s]+$/i.test(v),
  "Paste the full link, starting with https://",
);

export const profileSchema = z.object({
  fullName: text(LIMITS.fullName).min(2, "Please enter your full name"),
  preferredName: text(LIMITS.preferredName),
  email: text(LIMITS.email).regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Enter a valid email address"),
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

export const MAX_PHOTO_BYTES = 3 * 1024 * 1024;
