// ===== الأرقام العربية وقواعد العدد =====

const LATIN = /[0-9]/g
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩'

/** أي أرقام لاتينية في نص → أرقام عربية (٠١٢٣...) */
export const toArabicDigits = (text: string) =>
  text.replace(LATIN, (d) => AR_DIGITS[Number(d)])

/** أرقام عربية/فارسية → لاتينية (للإدخال والحسابات) */
export const toLatinDigits = (text: string) =>
  text
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))

/** رقم بالعربي مع فواصل الآلاف */
export const arNum = (n: number | null | undefined, maxFraction = 2) =>
  (n ?? 0).toLocaleString('ar-EG', { maximumFractionDigits: maxFraction })

/** مبلغ بالجنيه */
export const arMoney = (n: number | null | undefined) => `${arNum(n)} ج.م`

export interface CountForms {
  one: string // ١: يوم واحد
  two: string // ٢: يومان
  few: string // ٣–١٠: أيام
  many: string // ١١–٩٩: يومًا
  single?: string // ١٠٠+ (مفرد مجرور): يوم — الافتراضي = one من غير "واحد"
}

/**
 * العدد والمعدود حسب قواعد العربية:
 *  ١ يوم واحد · ٢ يومان · ٣–١٠ أيام · ١١–٩٩ يومًا · ١٠٠ يوم · ١٠٣ أيام · ١١٥ يومًا
 */
export const countText = (n: number, f: CountForms) => {
  const abs = Math.abs(Math.round(n))
  if (abs === 1) return f.one
  if (abs === 2) return f.two
  const rest = abs % 100
  const word =
    rest >= 3 && rest <= 10 ? f.few : rest >= 11 && rest <= 99 ? f.many : f.single ?? f.one
  return `${arNum(abs, 0)} ${word}`
}

export const DAYS: CountForms = { one: 'يوم واحد', two: 'يومان', few: 'أيام', many: 'يومًا', single: 'يوم' }
export const WEEKS: CountForms = { one: 'أسبوع واحد', two: 'أسبوعان', few: 'أسابيع', many: 'أسبوعًا', single: 'أسبوع' }
export const MONTHS: CountForms = { one: 'شهر واحد', two: 'شهران', few: 'أشهر', many: 'شهرًا', single: 'شهر' }
export const YEARS: CountForms = { one: 'سنة واحدة', two: 'سنتان', few: 'سنوات', many: 'سنة', single: 'سنة' }
export const SESSIONS: CountForms = { one: 'حصة واحدة', two: 'حصتان', few: 'حصص', many: 'حصة', single: 'حصة' }
export const TIMES: CountForms = { one: 'مرة واحدة', two: 'مرتان', few: 'مرات', many: 'مرة', single: 'مرة' }
export const MEMBERS: CountForms = { one: 'عميل واحد', two: 'عميلان', few: 'عملاء', many: 'عميلًا', single: 'عميل' }
export const SUBSCRIPTIONS: CountForms = { one: 'اشتراك واحد', two: 'اشتراكان', few: 'اشتراكات', many: 'اشتراكًا', single: 'اشتراك' }
export const OPERATIONS: CountForms = { one: 'عملية واحدة', two: 'عمليتان', few: 'عمليات', many: 'عملية', single: 'عملية' }
export const MINUTES: CountForms = { one: 'دقيقة واحدة', two: 'دقيقتان', few: 'دقائق', many: 'دقيقة', single: 'دقيقة' }
export const ITEMS: CountForms = { one: 'صنف واحد', two: 'صنفان', few: 'أصناف', many: 'صنفًا', single: 'صنف' }

export const daysText = (n: number) => countText(n, DAYS)
export const sessionsText = (n: number) => countText(n, SESSIONS)

export type DurationUnit = 'Day' | 'Week' | 'Month'

/** مدة باقة: "شهر واحد"، "٣ أشهر"، "سنة واحدة"، "أسبوعان"، "يوم واحد" */
export const durationText = (value: number, unit: DurationUnit | string = 'Month') => {
  const v = Math.max(1, value || 1)
  if (unit === 'Day') return countText(v, DAYS)
  if (unit === 'Week') return countText(v, WEEKS)
  if (v % 12 === 0) return countText(v / 12, YEARS)
  return countText(v, MONTHS)
}

/** وصف قصير للمدة في اسم الباقة: يومي/أسبوعي/شهري/سنوي */
export const durationAdjective = (value: number, unit: DurationUnit | string = 'Month') => {
  const v = Math.max(1, value || 1)
  if (unit === 'Day') return v === 1 ? 'يومي' : durationText(v, unit)
  if (unit === 'Week') return v === 1 ? 'أسبوعي' : durationText(v, unit)
  if (v === 1) return 'شهري'
  if (v === 12) return 'سنوي'
  if (v === 6) return 'نصف سنوي'
  if (v === 3) return 'ربع سنوي'
  return durationText(v, unit)
}

/** مدة تقريبية بالأيام (للمقارنة وحساب "السعر في الشهر") */
export const approxDays = (value: number, unit: DurationUnit | string = 'Month') =>
  unit === 'Day' ? value : unit === 'Week' ? value * 7 : value * 30

/** تاريخ نهاية اشتراك (نفس منطق السيرفر) — yyyy-mm-dd */
export const endDateFor = (startIso: string, value: number, unit: DurationUnit | string = 'Month') => {
  const d = new Date(`${startIso}T00:00:00`)
  const v = Math.max(1, value || 1)
  if (unit === 'Day') d.setDate(d.getDate() + v - 1)
  else if (unit === 'Week') d.setDate(d.getDate() + v * 7 - 1)
  else {
    const day = d.getDate()
    d.setDate(1)
    d.setMonth(d.getMonth() + v)
    const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
    d.setDate(Math.min(day, last))
  }
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
