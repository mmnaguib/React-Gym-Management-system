import axiosInstance from "./axiosInstance";

export interface MethodLine {
    method: string
    label: string
    payments: number
    sales: number
    refunds: number
    net: number
}

export interface ShiftSummary {
    openingCash: number
    byMethod: MethodLine[]
    cashIn: number
    cashOut: number
    expenses?: number      // مصروفات اتصرفت كاش من الدرج
    expensesCount?: number
    paymentsCount: number
    salesCount: number
    refundsCount: number
    totalRevenue: number
    expectedCash: number
}

export interface Shift {
    id: number
    staffUserId: string
    staffName: string
    openedAt: string
    openingCash: number
    openNotes: string | null
    closedAt: string | null
    closedByName: string | null
    countedCash: number | null
    expectedCash: number | null
    difference: number | null
    closeNotes: string | null
    isOpen: boolean
    autoClosed: boolean
}

export interface ShiftSettingsDto {
    requireOpen: boolean
    autoCloseMode: 'off' | 'hours' | 'time'
    autoCloseHours: number
    autoCloseTime: string // HH:mm
}

export interface PendingCountShift {
    id: number
    openedAt: string
    closedAt: string
    expectedCash: number | null
}

export interface CurrentShiftResponse {
    shift: Shift | null
    summary: ShiftSummary | null
    suggestedOpeningCash: number | null
    lastShift: {
        id: number
        staffName: string
        closedAt: string
        countedCash: number | null
        expectedCash: number | null
        closeNotes: string | null
        autoClosed: boolean
    } | null
    unassignedToday: number
    // وقت القفل التلقائي للوردية المفتوحة (null لو مقفول)
    autoCloseAt: string | null
    // ورديات ليّا اتقفلت تلقائي ومحدش عدّها
    pendingCount: PendingCountShift[]
    settings: ShiftSettingsDto
}

export interface ShiftRow {
    id: number
    staffUserId: string
    staffName: string
    openedAt: string
    closedAt: string | null
    openingCash: number
    countedCash: number | null
    expectedCash: number | null
    difference: number | null
    closeNotes: string | null
    isOpen: boolean
    autoClosed: boolean
    revenue: number
    transactions: number
    refundsCount: number
}

export interface ShiftListResponse {
    isManager: boolean
    staff: { staffUserId: string; staffName: string }[] | null
    totals: { shifts: number; revenue: number; shortage: number; surplus: number; withDifference: number }
    items: ShiftRow[]
}

export interface ShiftTransaction {
    kind: 'Payment' | 'Sale' | 'Refund' | 'Expense'
    id: number
    date: string
    amount: number
    paymentMethod: string | null
    methodLabel: string
    description: string
}

export interface ShiftMovement {
    id: number
    type: 'In' | 'Out'
    amount: number
    reason: string
    date: string
    staffName: string
}

export interface ShiftDetails {
    shift: Shift
    summary: ShiftSummary
    movements: ShiftMovement[]
    transactions: ShiftTransaction[]
}

const ShiftServices = {
    getCurrent: async (): Promise<CurrentShiftResponse> => (await axiosInstance.get("Shifts/current")).data,
    open: async (openingCash: number, notes?: string) =>
        (await axiosInstance.post("Shifts/open", { openingCash, notes })).data,
    addMovement: async (id: number, type: "In" | "Out", amount: number, reason: string) =>
        (await axiosInstance.post(`Shifts/${id}/movements`, { type, amount, reason })).data,
    close: async (id: number, countedCash: number, notes?: string) =>
        (await axiosInstance.post(`Shifts/${id}/close`, { countedCash, notes })).data,
    getList: async (from: string, to: string, staffUserId?: string): Promise<ShiftListResponse> =>
        (await axiosInstance.get("Shifts", { params: { from, to, staffUserId: staffUserId || undefined } })).data,
    getDetails: async (id: number): Promise<ShiftDetails> => (await axiosInstance.get(`Shifts/${id}`)).data,
    // كتابة العدّ لوردية اتقفلت تلقائي
    countLater: async (id: number, countedCash: number, notes?: string) =>
        (await axiosInstance.post(`Shifts/${id}/count`, { countedCash, notes })).data,
    getSettings: async (): Promise<ShiftSettingsDto> => (await axiosInstance.get("Shifts/settings")).data,
    updateSettings: async (data: ShiftSettingsDto) => (await axiosInstance.put("Shifts/settings", data)).data,
};

export default ShiftServices;
