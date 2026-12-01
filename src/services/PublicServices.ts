import axiosInstance from "./axiosInstance";

export interface PublicPlan {
  id: number;
  name: string;
  price: number;
  durationInMonths: number;
  durationUnit?: "Day" | "Week" | "Month";
  description: string | null;
  sessionsPerWeek: number | null;
  totalSessions: number | null;
  freezeDaysAllowed?: number;
  offerPrice?: number | null;
  offerName?: string | null;
  offerLabel?: string | null;
  offerEndDate?: string | null;
}

export interface PublicSlot {
  dayOfWeek: number;
  gender: number;
  startTime: string;
  endTime: string;
}

export interface PublicCaptain {
  id: number;
  firstName: string;
  lastName: string;
  bio: string | null;
}

export interface PublicMachine {
  id: number;
  name: string;
  brand: string | null;
  description: string | null;
  imageUrl: string | null;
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
  machines?: PublicMachine[];
  schedule?: PublicSlot[];
  weeklyOffDays?: number[];
  upcomingHolidays?: { name: string; from: string; to: string }[];
  closedToday?: string | null;
  activeMembers?: number | null;
}

export interface PublicLeadPayload {
  name: string;
  phone: string;
  gender: number | null;
  planId: number | null;
  message?: string;
  trial: boolean;
  website?: string; // فخ للبوتات
}

const PublicServices = {
  sendLead: async (data: PublicLeadPayload): Promise<{ message: string }> => {
    const res = await axiosInstance.post("public/lead", data);
    return res.data;
  },
  getGym: async (): Promise<PublicGym> => {
    const res = await axiosInstance.get("public/gym");
    return res.data;
  },
};

export default PublicServices;
