import axiosInstance from "./axiosInstance";
import { LedgerResponse, RevenueSource, RevenueSummary } from "../utils/revenueUtils";
export interface IPaymentDto { subscriptionId: number; amount: number; paymentMethod: string; notes?: string }
export interface PaymentRequestItem {
    id: number
    traineeName: string
    planName: string
    amount: number
    paymentMethod: string
    notes: string | null
    createdAt: string
}
const PaymentServices = {
    getPayments: async () => {
        const res = await axiosInstance.get('payments');
        return res.data;
    },
    savePayment: async (data: IPaymentDto) => {
        const res = await axiosInstance.post('payments', data);
        return res;
    },
    // سجل موحّد: اشتراكات جديدة + تجديدات + منتجات
    getLedger: async (from: string, to: string, source?: RevenueSource): Promise<LedgerResponse> => {
        const res = await axiosInstance.get('Payments/ledger', { params: { from, to, source } })
        return res.data
    },
    getSummary: async (): Promise<RevenueSummary> => {
        const res = await axiosInstance.get('Payments/summary')
        return res.data
    },
    getArrears: async () => {
        const res = await axiosInstance.get('payments/arrears')
        return res.data
    },
    // الأنواع


    // جوه object الـ PaymentServices
    getPendingRequests: async (): Promise<PaymentRequestItem[]> => {
        const res = await axiosInstance.get('Payments/requests/pending')
        return res.data
    },
    approveRequest: async (id: number) => {
        const res = await axiosInstance.post(`Payments/requests/${id}/approve`)
        return res.data
    },
    rejectRequest: async (id: number, reason?: string) => {
        const res = await axiosInstance.post(`Payments/requests/${id}/reject`, { reason })
        return res.data
    },
}

export default PaymentServices