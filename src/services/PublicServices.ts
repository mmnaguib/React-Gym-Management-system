import axiosInstance from "./axiosInstance";

export interface PublicPlan {
  id: number;
  name: string;
  price: number;
  durationInMonths: number;
  description: string | null;
  sessionsPerWeek: number | null;
  totalSessions: number | null;
}

export interface PublicCaptain {
  id: number;
  firstName: string;
  lastName: string;
  bio: string | null;
}

export interface PublicGym {
  gymName: string | null;
  gymAddress: string | null;
  gymPhone: string | null;
  logoUrl: string | null;
  primaryColor: string | null;
  about: string | null;
  workingHours: string | null;
  whatsAppNumber: string | null;
  facebookUrl: string | null;
  instagramUrl: string | null;
  plans: PublicPlan[];
  captains: PublicCaptain[];
}

const PublicServices = {
  getGym: async (): Promise<PublicGym> => {
    const res = await axiosInstance.get("public/gym");
    return res.data;
  },
};

export default PublicServices;
