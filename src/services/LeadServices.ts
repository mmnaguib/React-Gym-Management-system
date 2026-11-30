import axiosInstance from './axiosInstance'

export type LeadStatus = 'New' | 'Contacted' | 'Interested' | 'Trial' | 'Converted' | 'Lost'

export interface Lead {
    id: number
    name: string
    phone: string
    gender: number | null
    source: string
    status: LeadStatus
    interestedPlanId: number | null
    interestedPlanName: string | null
    notes: string | null
    nextFollowUp: string | null
    lostReason: string | null
    convertedTraineeId: number | null
    createdAt: string
    lastContactAt: string | null
    staffName: string
    activitiesCount?: number
    activities?: { id: number; date: string; type: string; note: string | null; staffName: string }[]
}

export interface LeadsResponse {
    items: Lead[]
    stats: {
        total: number
        byStatus: { status: LeadStatus; label: string; count: number }[]
        due: number
        newThisMonth: number
        conversionRate: number
    }
}

export interface LeadForm {
    name: string
    phone: string
    gender: number | null
    source: string
    status: LeadStatus
    interestedPlanId: number | null
    notes: string
    nextFollowUp: string | null
    lostReason?: string
    force?: boolean
}

export const leadStatusMeta: Record<LeadStatus, { label: string; cls: string }> = {
    New: { label: 'جديد', cls: 'info' },
    Contacted: { label: 'تم التواصل', cls: 'muted' },
    Interested: { label: 'مهتم', cls: 'warn' },
    Trial: { label: 'حصة تجريبية', cls: 'warn' },
    Converted: { label: 'اشترك', cls: 'success' },
    Lost: { label: 'غير مهتم', cls: 'danger' },
}

export const leadSources: { value: string; label: string }[] = [
    { value: 'WalkIn', label: 'زيارة للجيم' },
    { value: 'Phone', label: 'مكالمة' },
    { value: 'WhatsApp', label: 'واتساب' },
    { value: 'Facebook', label: 'فيسبوك' },
    { value: 'Instagram', label: 'إنستجرام' },
    { value: 'Website', label: 'صفحة الجيم' },
    { value: 'Referral', label: 'ترشيح من عميل' },
    { value: 'Other', label: 'أخرى' },
]

export const activityTypes: { value: string; label: string }[] = [
    { value: 'Call', label: 'مكالمة' },
    { value: 'WhatsApp', label: 'واتساب' },
    { value: 'Visit', label: 'زيارة' },
    { value: 'Note', label: 'ملاحظة' },
]

export const sourceLabel = (v: string) => leadSources.find((s) => s.value === v)?.label ?? v
export const activityLabel = (v: string) =>
    v === 'StatusChange' ? 'تغيير الحالة' : activityTypes.find((a) => a.value === v)?.label ?? v

const LeadServices = {
    getAll: async (params: { status?: string; source?: string; search?: string; due?: boolean }): Promise<LeadsResponse> =>
        (await axiosInstance.get('Leads', { params })).data,
    get: async (id: number): Promise<Lead> => (await axiosInstance.get(`Leads/${id}`)).data,
    create: async (data: LeadForm) => (await axiosInstance.post('Leads', data)).data,
    update: async (id: number, data: LeadForm) => (await axiosInstance.put(`Leads/${id}`, data)).data,
    addActivity: async (
        id: number,
        data: { type: string; note?: string; newStatus?: string | null; nextFollowUp?: string | null; clearFollowUp?: boolean },
    ) => (await axiosInstance.post(`Leads/${id}/activity`, data)).data,
    convert: async (id: number, traineeId: number) =>
        (await axiosInstance.post(`Leads/${id}/convert`, { traineeId })).data,
    remove: async (id: number) => (await axiosInstance.delete(`Leads/${id}`)).data,
}

export default LeadServices
