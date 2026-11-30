import axiosInstance from './axiosInstance'

export type OfferDiscountType = 'Percent' | 'Amount'
export type OfferStatus = 'Running' | 'Upcoming' | 'Stopped' | 'Ended'

export interface Offer {
    id: number
    name: string
    planId: number | null
    planName: string
    discountType: OfferDiscountType
    value: number
    discountLabel: string
    priceAfter: number | null
    startDate: string
    endDate: string
    days: number
    daysLeft: number
    isActive: boolean
    status: OfferStatus
    staffName: string
    createdAt: string
    usedCount: number
    totalDiscount: number
}

export interface OfferForm {
    name: string
    planId: number | null
    discountType: OfferDiscountType
    value: number
    startDate: string
    endDate?: string | null
    durationDays?: number | null
    isActive: boolean
}

export const offerStatusMeta: Record<OfferStatus, { label: string; cls: string }> = {
    Running: { label: 'شغال', cls: 'success' },
    Upcoming: { label: 'لسه هيبدأ', cls: 'info' },
    Stopped: { label: 'متوقف', cls: 'muted' },
    Ended: { label: 'خلص', cls: 'muted' },
}

const OfferServices = {
    getAll: async (): Promise<Offer[]> => (await axiosInstance.get('Offers')).data,
    create: async (data: OfferForm) => (await axiosInstance.post('Offers', data)).data,
    update: async (id: number, data: OfferForm) => (await axiosInstance.put(`Offers/${id}`, data)).data,
    toggle: async (id: number) => (await axiosInstance.post(`Offers/${id}/toggle`)).data,
    remove: async (id: number) => (await axiosInstance.delete(`Offers/${id}`)).data,
}

export default OfferServices
