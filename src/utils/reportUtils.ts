import { SourceTotal } from './revenueUtils'

export const num = (n: number) => n.toLocaleString('ar-EG', { maximumFractionDigits: 2 })

export type GroupBy = 'daily' | 'weekly' | 'monthly'

export const groupByOptions: { value: GroupBy; label: string }[] = [
    { value: 'daily', label: 'يومي' },
    { value: 'weekly', label: 'أسبوعي' },
    { value: 'monthly', label: 'شهري' },
]

export const todayIso = () => {
    const d = new Date()
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export const daysAgoIso = (days: number) => {
    const d = new Date()
    d.setDate(d.getDate() - days)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

// ---------- تقرير الإيرادات ----------
export interface RevenuePoint {
    label: string // اسم اليوم/الأسبوع/الشهر جاهز من الـ API
    amount: number
    // تقسيم القيمة حسب المصدر (تقرير الإيرادات)
    newSubscription?: number
    renewal?: number
    product?: number
}

export interface MethodBreakdown {
    method: string // بالعربي جاهز من الـ API (نقدًا/فيزا/تحويل...)
    amount: number
    percent: number
}

export interface PlanBreakdown {
    planName: string
    newCount: number
    renewedCount: number
    revenue: number
}

export interface ProfitReport {
    revenue: number
    bySource: SourceTotal[]
    productsCost: number
    productsGrossProfit: number
    expenses: number
    netProfit: number
    margin: number
    byCategory: { category: string; amount: number; percent: number }[]
}

export interface TopProduct {
    productId: number
    name: string
    quantity: number
    revenue: number
    profit: number
}

export interface RevenueReport {
    totalRevenue: number
    previousRevenue: number
    growth: number
    groupBy: GroupBy
    bySource: SourceTotal[]
    products: { revenue: number; cost: number; grossProfit: number; margin: number; top: TopProduct[] }
    paymentsCount: number
    averagePayment: number
    bestDay: { label: string; amount: number } | null
    points: RevenuePoint[]
    byMethod: MethodBreakdown[]
    byPlan: PlanBreakdown[]
}