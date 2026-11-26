export interface ScanResult {
  attendanceId: number
  traineeId: number
  traineeName: string
  photoUrl?: string | null
  planName: string
  endDate: string
  status: 'active' | 'expired' // حالة الاشتراك وقت الحضور
}

export interface AttendanceRow {
  id: number
  traineeName: string
  checkInTime: string // ISO
  method: 'Card' | 'Manual'
  staffName: string | null // موجودة في التسجيل اليدوي بس
  canCancel: boolean
}

export interface TraineeMatch {
  id: number
  firstName: string
  lastName: string
  phone: string | null
  cardNumber?: string | null
  photoUrl?: string | null
}

export const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('ar-EG', { hour: 'numeric', minute: '2-digit' })

export const formatEndDate = (iso: string) =>
  new Date(iso).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' })

export const methodLabel = (m: AttendanceRow['method']) => (m === 'Card' ? 'كارت' : 'يدوي')