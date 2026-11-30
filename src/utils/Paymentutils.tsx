import { IPaymentDto } from '../services/PaymentServices'
import { countText, DAYS } from "./arabic";

export type PaymentRow = IPaymentDto & { traineeName: string; planName: string;date:string;staffName:string }

export interface TraineeLite {
  id: number | string
  firstName: string
  lastName: string
  phone?: string
  phoneNumber?: string
}

// متأخرة واحدة (راجعة من GET payments/arrears)
export interface ArrearDto {
  subscriptionId: number
  traineeId: number
  traineeName: string
  phone?: string | null
  planName: string
  startDate: string // تاريخ بداية الاشتراك (yyyy-mm-dd)
  remaining: number
}

export const num = (n: number) => n.toLocaleString('ar-EG')

// yyyy-mm-dd بالتوقيت المحلي (للمقارنة بين التواريخ)
export const dayKey = (d: string | Date) => {
  const x = new Date(d)
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
}

export const daysSince = (date: string) => {
  const start = new Date(dayKey(date)).getTime()
  const today = new Date(dayKey(new Date())).getTime()
  return Math.max(0, Math.round((today - start) / 86400000))
}

export const sinceText = (days: number) => {
  if (days === 0) return 'من اليوم'
  if (days === 1) return 'منذ يوم'
  if (days === 2) return 'منذ يومين'
  if (days <= 10) return `منذ ${countText(days, DAYS)}`
  return `منذ ${countText(days, DAYS)}`
}

// ---------- طرق الدفع ----------
// القيم (value) لازم تطابق AllowedMethods في الـ API
export const methodOptions = [
  { value: 'Cash', label: 'نقدًا' },
  { value: 'Visa', label: 'فيزا' },
  { value: 'VodafoneCash', label: 'فودافون كاش' },
  { value: 'Transfer', label: 'تحويل' },
]

const methodLabels: Record<string, string> = {
  cash: 'نقدًا',
  visa: 'فيزا',
  card: 'فيزا',
  vodafonecash: 'فودافون كاش',
  transfer: 'تحويل',
}

export const methodLabel = (m: unknown) => methodLabels[String(m).toLowerCase()] ?? String(m ?? '')

// 01012345678 → 201012345678 (صيغة واتساب)
export const toWhatsappNumber = (phone?: string | null) => {
  const digits = (phone ?? '').replace(/\D/g, '')
  if (!digits) return ''
  if (digits.startsWith('20')) return digits
  if (digits.startsWith('0')) return `20${digits.slice(1)}`
  return digits
}