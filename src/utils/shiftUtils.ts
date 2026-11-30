import { countText, MINUTES } from "./arabic";
// التواريخ جاية من السيرفر بالتوقيت المحلي (DateTime.Now) من غير Z

export const shiftTime = (iso: string) =>
    new Date(iso).toLocaleTimeString('ar-EG', { hour: 'numeric', minute: '2-digit' })

export const shiftDate = (iso: string) =>
    new Date(iso).toLocaleDateString('ar-EG', { weekday: 'short', day: 'numeric', month: 'short' })

export const durationMinutes = (fromIso: string, toIso?: string | null) =>
    Math.max(0, Math.round(((toIso ? new Date(toIso) : new Date()).getTime() - new Date(fromIso).getTime()) / 60000))

export const durationText = (fromIso: string, toIso?: string | null) => {
    const m = durationMinutes(fromIso, toIso)
    const h = Math.floor(m / 60)
    const r = m % 60
    if (h === 0) return `${countText(r, MINUTES)}`
    return r === 0
        ? `${h.toLocaleString('ar-EG')} ساعة`
        : `${h.toLocaleString('ar-EG')} س ${r.toLocaleString('ar-EG')} د`
}

// وردية مفتوحة أكتر من كده غالبًا حد نسي يقفلها
export const LONG_SHIFT_HOURS = 14

export const diffTone = (d: number | null | undefined) =>
    d == null ? 'flat' : d < 0 ? 'down' : d > 0 ? 'up' : 'zero'

export const diffText = (d: number | null | undefined) => {
    if (d == null) return '—'
    if (d === 0) return 'مظبوط'
    const v = Math.abs(Math.round(d * 100) / 100).toLocaleString('ar-EG')
    return d < 0 ? `عجز ${v} ج.م` : `زيادة ${v} ج.م`
}

// ===== أحداث بين الصفحات =====
// الـ API رفض عملية عشان مفيش وردية → شباك الفتح يظهر
export const SHIFT_REQUIRED_EVENT = 'shift:required'
// وردية اتفتحت/اتقفلت → أي حاجة بتعرض حالة الوردية تحدّث نفسها
export const SHIFT_CHANGED_EVENT = 'shift:changed'
export const notifyShiftChanged = () => window.dispatchEvent(new CustomEvent(SHIFT_CHANGED_EVENT))

// الموظف قال "مش ماسك الدرج" — ما نسألوش تاني لحد ما يسجل دخول من جديد
export const PROMPT_DISMISSED_KEY = 'shiftPromptDismissed'

export const AUTO_CLOSED_BY = 'إقفال تلقائي'

export const autoCloseText = (s: { autoCloseMode: string; autoCloseHours: number; autoCloseTime: string }) =>
    s.autoCloseMode === 'hours'
        ? `بعد ${s.autoCloseHours.toLocaleString('ar-EG')} ساعة من فتحها`
        : s.autoCloseMode === 'time'
            ? `كل يوم الساعة ${s.autoCloseTime}`
            : 'مقفول'
