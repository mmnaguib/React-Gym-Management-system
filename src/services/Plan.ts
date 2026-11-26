import { IUpdateSettingDto } from "../interfaces/Setting";
import axiosInstance from "./axiosInstance";
export interface IPlan {
    id?: number;
  name: string;
  description?: string;
  price: number;
  durationInMonths: number;
  sessionsPerWeek: number | null;
  totalSessions: number | null;
  freezeDaysAllowed: number;
  isActive: boolean;
}
const PlanServices = {
    
    getPlans: async (includeInactive = false) => {
        const res = await axiosInstance.get(`/plans?includeInactive=${includeInactive}`);
        return res.data;
    },

    createPlan: async (data: IPlan) => {
        const res = await axiosInstance.post('plans', data);
        return res;
    },
    updatePlan: async (id:number,data: IPlan) => {
        const res = await axiosInstance.put(`plans/${id}`, data);
        return res;
    },
    deletePlan: async (id:number) => {
        const res = await axiosInstance.delete(`plans/${id}`);
        return res;
    }
}

export default PlanServices