export type ConversationType = 'CaptainTrainee' | 'ParentGym'

export interface ConversationSummary {
    id: number
    type: ConversationType
    traineeId: number | null
    parentId: number | null
    captainId: number | null
    lastMessageAt: string
    otherName: string
    lastMessage: { body: string; isMine: boolean } | null
    unreadCount: number
}

export interface ChatMessageItem {
    id: number
    senderRole: string
    senderName: string
    body: string
    sentAt: string
    isMine: boolean
    isRead: boolean
    // رسالة لسه بتتبعت (optimistic) أو فشلت
    pending?: boolean
    failed?: boolean
}

export interface MessagesResponse {
    messages: ChatMessageItem[]
    lastReadMineId: number | null
}

export interface OpenConversationResult {
    id: number
    otherName: string
}

// السيرفر بيرجع UTC من غير Z أحيانًا — نضمن إنها تتقري كـ UTC
const parse = (iso: string) => new Date(/Z|[+-]\d\d:?\d\d$/.test(iso) ? iso : `${iso}Z`)

export const timeLabel = (iso: string) =>
    parse(iso).toLocaleTimeString('ar-EG', { hour: 'numeric', minute: '2-digit' })

const sameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()

export const dayKey = (iso: string) => parse(iso).toDateString()

export const dayLabel = (iso: string) => {
    const d = parse(iso)
    const today = new Date()
    const yesterday = new Date()
    yesterday.setDate(today.getDate() - 1)
    if (sameDay(d, today)) return 'النهاردة'
    if (sameDay(d, yesterday)) return 'امبارح'
    return d.toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' })
}

// وقت مختصر لقائمة المحادثات: ساعة لو النهاردة، وإلا التاريخ
export const shortStamp = (iso: string) => {
    const d = parse(iso)
    if (sameDay(d, new Date())) return timeLabel(iso)
    return d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' })
}

export const initials = (name?: string) => {
    const parts = (name ?? '').trim().split(/\s+/).filter(Boolean)
    if (parts.length === 0) return '؟'
    return parts.slice(0, 2).map((p) => p.charAt(0)).join('')
}

export const badgeCount = (n: number) => (n > 99 ? '99+' : n.toLocaleString('ar-EG'))
