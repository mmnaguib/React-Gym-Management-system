import axiosInstance from "./axiosInstance";
export interface ITraineePlanDto {
    traineeId: number
    planId: number
    startDate: string
    initialPayment: number
    paymentMethod: string | null
}
export interface RenewalRow {
    traineeId: number
    traineeName: string
    phone: string | null
    subscriptionId: number
    planId: number
    planName: string
    planPrice: number
    planActive: boolean
    endDate: string
    // موجب = فاضل كام يوم، سالب = منتهي من كام يوم
    daysLeft: number
    remaining: number
    // سعر التجديد بعد العرض الشغال (لو فيه)
    offerPrice?: number | null
    offerName?: string | null
}

export interface ChangePlanPayload {
    newPlanId: number
    newPrice?: number | null
    keepStartDate: boolean
    payment: number
    paymentMethod?: string | null
    notes?: string
}

export interface ChangePlanPreview {
    type: 'Upgrade' | 'Downgrade' | 'Change'
    oldPlan: { id: number; name: string; price: number; startDate: string; endDate: string; totalSessions: number | null; remainingSessions: number | null }
    newPlan: { id: number; name: string; planPrice: number; price: number; startDate: string; endDate: string; totalSessions: number | null; remainingSessions: number | null }
    discount: number
    paid: number
    balance: number
    priceDifference: number
}

export interface RenewPayload {
    initialPayment: number
    paymentMethod: string | null
    discountedPrice?: number | null
    notes?: string
}

const SubscrioptionServices = {
    getSubscribtions: async () => {
        const res = await axiosInstance.get('subscribtions');
        return res.data;
    },
    saveSubscribtion: async (data: ITraineePlanDto) => {
        const res = await axiosInstance.post('subscribtions', data);
        return res;
    },
    // التجديد بيعمل اشتراك جديد بنفس الباقة، وممكن يتسجل معاه دفعة
    renew: async (id: number, payload?: RenewPayload) => {
        const res = await axiosInstance.post(`subscribtions/${id}/renew`, payload ?? {});
        return res.data;
    },
    previewChangePlan: async (id: number, payload: ChangePlanPayload): Promise<ChangePlanPreview> => {
        const res = await axiosInstance.post(`subscribtions/${id}/change-plan/preview`, payload);
        return res.data;
    },
    changePlan: async (id: number, payload: ChangePlanPayload) => {
        const res = await axiosInstance.post(`subscribtions/${id}/change-plan`, payload);
        return res.data;
    },
    getPlanChanges: async (id: number) => {
        const res = await axiosInstance.get(`subscribtions/${id}/plan-changes`);
        return res.data;
    },
    getRenewals: async (days?: number, expiredDays = 30): Promise<RenewalRow[]> => {
        const res = await axiosInstance.get('subscribtions/renewals', { params: { days, expiredDays } });
        return res.data;
    }
}

export default SubscrioptionServices