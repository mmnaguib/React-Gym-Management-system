export interface PaymentRow {
  id: number
  date: string
  amount: number
  paymentMethod: string
  notes: string | null
  staffName: string | null
  remainingBalance: number
}

export interface SubscriptionRow {
  id: number
  planId: number
  planName: string
  startDate: string // yyyy-mm-dd
  endDate: string
  price: number
  totalSessions: number | null
  payments: PaymentRow[]
  // التجميد (من GET trainees/{id})
  freezeDaysAllowed?: number
  freezes?: { id: number; startDate: string; endDate: string; days: number; reason: string; staffName: string }[]
}

export interface ParentInfo {
  id: number
  firstName: string
  lastName: string
  phone: string | null
}

export interface TraineeDetail {
  id: number
  firstName: string
  lastName: string
  phone: string | null
  cardNumber: string | null
  photoUrl?: string | null
  birthDate: string
  isSuspended: boolean
  parent: ParentInfo | null
  subscriptions: SubscriptionRow[]
}

export const num = (n: number) => n.toLocaleString('ar-EG')

export const dayKey = (d: string | Date) => {
  const x = new Date(d)
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
}

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' })

export const calcAge = (birthDate: string) => {
  const b = new Date(birthDate)
  const t = new Date()
  let a = t.getFullYear() - b.getFullYear()
  const m = t.getMonth() - b.getMonth()
  if (m < 0 || (m === 0 && t.getDate() < b.getDate())) a--
  return a
}

export const paidOf = (s: SubscriptionRow) => s.payments.reduce((sum, p) => sum + p.amount, 0)
export const remainingOf = (s: SubscriptionRow) => Math.max(s.price - paidOf(s), 0)

// الاشتراك الحالي: الساري الآن، أو آخر واحد لو كله منتهي
export const currentSubscription = (subs: SubscriptionRow[]): SubscriptionRow | null => {
  if (subs.length === 0) return null
  const today = dayKey(new Date())
  return subs.find((s) => dayKey(s.endDate) >= today) ?? subs[0]
}

export type MemberStatus = 'active' | 'soon' | 'expired' | 'suspended'

export const statusMeta: Record<MemberStatus, { label: string; cls: string }> = {
  active: { label: 'ساري', cls: 'success' },
  soon: { label: 'ينتهي قريبًا', cls: 'warn' },
  expired: { label: 'منتهي', cls: 'danger' },
  suspended: { label: 'موقوف', cls: 'muted' },
}

export const getOverallStatus = (
  trainee: TraineeDetail,
  current: SubscriptionRow | null,
  reminderDays: number
): MemberStatus => {
  if (trainee.isSuspended) return 'suspended'
  if (!current) return 'expired'
  const today = new Date()
  const end = new Date(current.endDate)
  const left = Math.round(
    (new Date(end.getFullYear(), end.getMonth(), end.getDate()).getTime() -
      new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()) /
      86400000
  )
  if (left < 0) return 'expired'
  if (left <= reminderDays) return 'soon'
  return 'active'
}

// ---------- التقويم ----------
// الأسبوع العربي يبدأ سبت؛ أول عمود (يمين في RTL) = سبت وآخر عمود (شمال) = جمعة
export const weekDays = ['سبت', 'أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة']

// JS: الأحد = 0 ... السبت = 6. نحوّلها لترتيب سبت..جمعة (0..6)
const toWeekColumn = (jsDay: number) => (jsDay + 1) % 7

export interface CalendarCell {
  day: number
  dateIso: string
}

// شبكة الشهر مقسّمة أسابيع؛ خانات برّه الشهر بتبقى null
export const buildMonthGrid = (year: number, month: number): (CalendarCell | null)[][] => {
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const firstCol = toWeekColumn(new Date(year, month, 1).getDay())

  const cells: (CalendarCell | null)[] = Array(firstCol).fill(null)
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({
      day: d,
      dateIso: `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
    })
  }
  while (cells.length % 7 !== 0) cells.push(null)

  const weeks: (CalendarCell | null)[][] = []
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7))
  return weeks
}

export type DayStatus = 'present' | 'absent' | 'holiday' | null

export const getDayStatus = (
  dateIso: string,
  attendanceDates: Set<string>,
  subscriptions: SubscriptionRow[],
  weeklyOffDay: number // 0=أحد ... 6=سبت (JS getDay)
): DayStatus => {
  const date = new Date(dateIso)
  if (date.getDay() === weeklyOffDay) return 'holiday'
  if (attendanceDates.has(dateIso)) return 'present'

  const today = dayKey(new Date())
  if (dateIso > today) return null // المستقبل: فاضي

  const withinSubscription = subscriptions.some(
    (s) => dayKey(s.startDate) <= dateIso && dateIso <= dayKey(s.endDate)
  )
  return withinSubscription ? 'absent' : null
}

export const dayStatusMeta: Record<Exclude<DayStatus, null>, { label: string; cls: string }> = {
  present: { label: 'حضر', cls: 'present' },
  absent: { label: 'غاب', cls: 'absent' },
  holiday: { label: 'إجازة', cls: 'holiday' },
}
