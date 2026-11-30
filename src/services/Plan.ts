import axiosInstance from "./axiosInstance";
export type PlanDurationUnit = "Day" | "Week" | "Month";

export interface IPlan {
    id?: number;
    name: string;
    description?: string;
    price: number;
    // عدد وحدات المدة (الاسم القديم) + الوحدة: يوم/أسبوع/شهر
    durationInMonths: number;
    durationUnit?: PlanDurationUnit;
    sessionsPerWeek: number | null;
    totalSessions: number | null;
    freezeDaysAllowed: number;
    isActive: boolean;
    // العرض الشغال النهارده (لو فيه) — السعر بعد الخصم
    offerPrice?: number | null;
    offer?: { id: number; name: string; discountLabel: string; discount: number; endDate: string } | null;
}

// السعر اللي العميل هيدفعه النهارده (بعد العرض لو فيه)
export const effectivePrice = (p: Pick<IPlan, "price" | "offerPrice">) => p.offerPrice ?? p.price;
const PlanServices = {

    getPlans: async (includeInactive = false) => {
        const res = await axiosInstance.get(`/plans?includeInactive=${includeInactive}`);
        return res.data;
    },

    createPlan: async (data: IPlan) => {
        const res = await axiosInstance.post('plans', data);
        return res;
    },
    updatePlan: async (id: number, data: IPlan) => {
        const res = await axiosInstance.put(`plans/${id}`, data);
        return res;
    },
    deletePlan: async (id: number) => {
        const res = await axiosInstance.delete(`plans/${id}`);
        return res;
    }
}

export default PlanServices