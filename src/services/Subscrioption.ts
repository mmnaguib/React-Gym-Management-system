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
    getRenewals: async (days?: number, expiredDays = 30): Promise<RenewalRow[]> => {
        const res = await axiosInstance.get('subscribtions/renewals', { params: { days, expiredDays } });
        return res.data;
    }
}

export default SubscrioptionServices