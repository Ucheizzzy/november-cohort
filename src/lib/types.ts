export type Profile = {
  id: string;
  createdAt: string;
  fullName: string;
  preferredName: string;
  location: string;
  headline: string;
  bio: string;
  quote: string;
  memory: string;
  mostLikelyTo: string;
  favoriteTool: string;
  funFact: string;
  linkedin: string;
  github: string;
  website: string;
  photoUrl: string | null;
};

export type ProfileStatus = "pending" | "approved" | "hidden";

export type OwnerProfile = Profile & {
  email: string;
  status: ProfileStatus;
};

export type AdminProfile = OwnerProfile & {
  updatedAt: string;
  editToken: string;
};
