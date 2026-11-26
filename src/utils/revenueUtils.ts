// مصادر الإيراد — لازم تطابق RevenueSources في الـ API
export type RevenueSource = 'NewSubscription' | 'Renewal' | 'Product'

export const revenueSources: RevenueSource[] = ['NewSubscription', 'Renewal', 'Product']

export const sourceMeta: Record<RevenueSource, { label: string; short: string; color: string; soft: string }> = {
    NewSubscription: { label: 'اشتراكات جديدة', short: 'اشتراك جديد', color: 'var(--primary)', soft: 'var(--primary-soft)' },
    Renewal: { label: 'تجديدات', short: 'تجديد', color: 'var(--success)', soft: 'var(--success-bg)' },
    Product: { label: 'مبيعات المنتجات', short: 'منتجات', color: 'var(--warn)', soft: 'var(--warn-bg)' },
}

export interface SourceTotal {
    source: RevenueSource
    label: string
    amount: number
    count: number
    percent: number
    average: number
    // المرتجعات (موجبة) — amount صافي بعد خصمها
    refunds?: number
    refundsCount?: number
    // في تقرير الإيرادات بس
    previousAmount?: number
    growth?: number
}

export interface LedgerItem {
    key: string
    source: RevenueSource
    refId: number
    date: string
    amount: number
    paymentMethod: string | null
    methodLabel: string
    staffName: string
    traineeId: number | null
    traineeName: string | null
    description: string
    notes: string | null
    subscriptionId: number | null
    // المرتجعات بتظهر كسطور بمبلغ سالب
    isRefund: boolean
    originalRefId: number | null
    refundedAmount: number
    cashShiftId: number | null
}

export interface LedgerResponse {
    from: string
    to: string
    total: number
    bySource: SourceTotal[]
    items: LedgerItem[]
}

export interface RevenueSummary {
    todayTotal: number
    todayBySource: SourceTotal[]
    monthTotal: number
    monthCount: number
    monthBySource: SourceTotal[]
}

export const money = (n: number) => `${Math.round(n).toLocaleString('ar-EG')} ج.م`

export const pct = (n: number) => `${n.toLocaleString('ar-EG', { maximumFractionDigits: 1 })}٪`

// +12٪ / -5٪ — للمقارنة بالفترة السابقة
export const growthText = (g: number) =>
    `${g > 0 ? '▲' : g < 0 ? '▼' : ''} ${Math.abs(g).toLocaleString('ar-EG', { maximumFractionDigits: 1 })}٪`

export const growthTone = (g: number) => (g > 0 ? 'up' : g < 0 ? 'down' : 'flat')

export const findSource = (list: SourceTotal[] | undefined, s: RevenueSource) =>
    list?.find((x) => x.source === s)
