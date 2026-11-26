import axiosInstance from "./axiosInstance";

export interface FreezeItem {
    id: number
    subscriptionId: number
    startDate: string
    endDate: string
    days: number
    reason: string
    staffName: string
    createdAt: string
    endedEarlyAt: string | null
    endedEarlyBy: string | null
    isActive: boolean
    isUpcoming: boolean
}

export interface FreezeInfo {
    subscriptionId: number
    endDate: string
    allowedDays: number
    usedDays: number
    remainingDays: number
    canExceed: boolean // مدير
    items: FreezeItem[]
}

export interface AtRiskRow {
    traineeId: number
    traineeName: string
    phone: string | null
    photoUrl: string | null
    subscriptionId: number
    planName: string
    endDate: string
    daysLeft: number
    lastAttendance: string | null
    neverAttended: boolean
    daysAbsent: number
    lastFollowUp: { date: string; staffName: string; channel: string; reason: string; note: string | null } | null
    daysSinceFollowUp: number | null
}

export interface AtRiskResponse {
    threshold: number
    message: string // قالب رسالة الواتساب
    total: number
    items: AtRiskRow[]
}

export interface MembershipSettings {
    absentDays: number
    absentMessage: string
}

export type FollowUpChannel = "WhatsApp" | "Call"
export type FollowUpReason = "Absent" | "Renewal" | "Arrears"

const MembershipServices = {
    // ===== التجميد =====
    getFreezes: async (subscriptionId: number): Promise<FreezeInfo> =>
        (await axiosInstance.get(`Membership/subscriptions/${subscriptionId}/freezes`)).data,
    freeze: async (subscriptionId: number, body: { startDate?: string; days: number; reason: string }) =>
        (await axiosInstance.post(`Membership/subscriptions/${subscriptionId}/freeze`, body)).data,
    endFreeze: async (freezeId: number) =>
        (await axiosInstance.post(`Membership/freezes/${freezeId}/end`)).data,

    // ===== الغياب والمتابعة =====
    getAtRisk: async (days?: number): Promise<AtRiskResponse> =>
        (await axiosInstance.get("Membership/at-risk", { params: days ? { days } : undefined })).data,
    addFollowUp: async (body: { traineeId: number; reason: FollowUpReason; channel: FollowUpChannel; note?: string }) =>
        (await axiosInstance.post("Membership/follow-ups", body)).data,

    // ===== الإعدادات =====
    getSettings: async (): Promise<MembershipSettings> => (await axiosInstance.get("Membership/settings")).data,
    updateSettings: async (data: MembershipSettings) => (await axiosInstance.put("Membership/settings", data)).data,
};

export default MembershipServices;
