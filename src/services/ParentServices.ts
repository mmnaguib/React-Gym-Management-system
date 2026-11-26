import axiosInstance from './axiosInstance'
import { SubscriptionRow } from '../utils/TraineeDetailUtils'
export interface IParentDto {
    firstName: string;
    lastName: string;
    phone: string;
    relation: string;
}
export interface ChildSummary {
    id: number
    firstName: string
    lastName: string
    subscriptions: SubscriptionRow[]
}

export interface ParentProfile {
    firstName: string
    lastName: string
    children: ChildSummary[]
}

export interface PaymentRequestRow {
    id: number
    amount: number
    paymentMethod: string
    status: 'Pending' | 'Approved' | 'Rejected'
    createdAt: string
}

export interface CreatePaymentRequestDto {
    subscriptionId: number
    amount: number
    paymentMethod: string
    notes?: string
}

const ParentServices = {
    getParents: async () => {
        const res = await axiosInstance.get('parents');
        return res.data;
    },
    saveParent: async (data: IParentDto) => {
        const res = await axiosInstance.post('parents', data);
        return res;
    },
    getMyChildren: async (): Promise<ParentProfile> => {
        const res = await axiosInstance.get('Parents/me')
        return res.data
    },

    getChildAttendance: async (childId: number, year: number, month: number): Promise<string[]> => {
        const res = await axiosInstance.get(`Parents/children/${childId}/attendance`, {
            params: { year, month },
        })
        return res.data
    },

    getPaymentRequests: async (childId: number): Promise<PaymentRequestRow[]> => {
        const res = await axiosInstance.get(`PaymentRequests/children/${childId}/payment-requests`)
        return res.data
    },

    requestPayment: async (childId: number, data: CreatePaymentRequestDto) => {
        const res = await axiosInstance.post(`PaymentRequests/children/${childId}/payment-requests`, data)
        return res.data
    },
}

export default ParentServices