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

/** What a student sees on their own edit page (includes private contact details). */
export type OwnerProfile = Profile & {
  email: string;
  phone: string;
  status: ProfileStatus;
};

export type AdminProfile = OwnerProfile & {
  updatedAt: string;
  editToken: string;
};

export type Facilitator = {
  id: string;
  sortOrder: number;
  fullName: string;
  role: string;
  bio: string;
  note: string;
  linkedin: string;
  photoUrl: string | null;
};

export type FacilitatorStatus = "visible" | "hidden";

export type AdminFacilitator = Facilitator & {
  email: string;
  phone: string;
  status: FacilitatorStatus;
  createdAt: string;
  updatedAt: string;
};

export type Yearbook = {
  profiles: Profile[];
  submitted: number;
  facilitators: Facilitator[];
  pdfPublished: boolean;
};
