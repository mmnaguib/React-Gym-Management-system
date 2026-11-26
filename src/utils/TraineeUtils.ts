export type MemberStatus = 'active' | 'soon' | 'expired' | 'suspended'

export interface TraineeRow {
  id: number
  firstName: string
  lastName: string
  phone: string | null
  cardNumber: string | null
  isMinor: boolean
  isSuspended: boolean
  planId: number | null
  planName: string | null
  subscriptionId: number | null
  endDate: string | null // yyyy-mm-dd
  price: number | null
  paid: number | null
  subscriptions?: any
}

export const num = (n: number) => n.toLocaleString('ar-EG')

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' })
export const daysLeft = (endDate: string) => {
  const end = new Date(endDate);
  const today = new Date();
  const endKey = new Date(end.getFullYear(), end.getMonth(), end.getDate()).getTime();
  const todayKey = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  return Math.round((endKey - todayKey) / 86400000);
};

export const getStatus = (t: TraineeRow, reminderDays: number = 7): MemberStatus => {
  if (t.isSuspended) return 'suspended';

  const endDate = t.endDate || t.subscriptions?.[0]?.endDate;
  if (!endDate) return 'expired';
  const left = daysLeft(endDate);
  if (left < 0) return 'expired';
  if (left <= reminderDays) return 'soon';
  return 'active';
};

export const statusMeta: Record<MemberStatus, { label: string; cls: string }> = {
  active: { label: 'ساري', cls: 'success' },
  soon: { label: 'ينتهي قريبًا', cls: 'warn' },
  expired: { label: 'منتهي', cls: 'danger' },
  suspended: { label: 'موقوف', cls: 'muted' },
}

export const statusOptions: { value: MemberStatus | ''; label: string }[] = [
  { value: '', label: 'الكل' },
  { value: 'active', label: 'ساري' },
  { value: 'soon', label: 'ينتهي قريبًا' },
  { value: 'expired', label: 'منتهي' },
  { value: 'suspended', label: 'موقوف' },
]

export const PAGE_SIZE = 6