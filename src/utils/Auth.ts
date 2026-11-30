import { useMemo } from 'react'
import axiosInstance from '../services/axiosInstance'

// التوكن نفسه في كوكي HttpOnly (مش متاح للجافاسكربت).
// اللي بيتخزن هنا "بيانات الجلسة" بس اللي السيرفر رجّعها وقت الدخول (الاسم/الدور/الصلاحيات/الانتهاء)
// — للعرض وإخفاء الروابط، والسيرفر هو اللي بيتحقق فعليًا من كل طلب.
export const TOKEN_KEY = 'session'
const LEGACY_TOKEN_KEY = 'token'

// شيل التوكن القديم من localStorage لو لسه موجود
try {
  localStorage.removeItem(LEGACY_TOKEN_KEY)
} catch {
  /* تجاهل */
}

export interface SessionInfo {
  name?: string | null
  fullName?: string | null
  roles?: string[]
  staffType?: string | null
  profileId?: string | null
  permissions?: string | null
  mustChangePassword?: boolean
  exp?: number
}

/** بيتنادى بعد الدخول / تغيير كلمة السر بالبيانات اللي السيرفر رجّعها */
export const saveSession = (session: SessionInfo) =>
  localStorage.setItem(TOKEN_KEY, JSON.stringify(session))

const NAME_URI = 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'
const ROLE_URI = 'http://schemas.microsoft.com/ws/2008/06/identity/claims/role'

export interface CurrentUser {
  name: string
  role: string
}

// بيرجّع بيانات الجلسة بنفس شكل الـ JWT payload القديم (عشان باقي الدوال تفضل زي ما هي)
const decodePayload = (raw: string): Record<string, any> | null => {
  try {
    const sess: SessionInfo = JSON.parse(raw)
    if (!sess || typeof sess !== 'object') return null
    return {
      name: sess.name,
      fullName: sess.fullName,
      role: sess.roles ?? [],
      staffType: sess.staffType,
      profileId: sess.profileId,
      permissions: sess.permissions,
      mustChangePassword: sess.mustChangePassword ? 'true' : 'false',
      exp: sess.exp,
    }
  } catch {
    return null
  }
}

const roleLabels: Record<string, string> = {
  admin: 'مدير النظام',
  manager: 'مدير النظام',
  captain: 'كابتن',
  coach: 'كابتن',
  reception: 'استقبال',
  staff: 'موظف',
  trainee: 'متدرب',
  parent: 'ولي أمر',
}

const toLabel = (value: string) => roleLabels[value.toLowerCase()] ?? value

export const getCurrentUser = (): CurrentUser | null => {
  const token = getToken()
  if (!token) return null

  const payload = decodePayload(token)
  if (!payload) return null

  // التوكن منتهي
  if (payload.exp && payload.exp * 1000 < Date.now()) return null

  const name: string =
    payload.fullName ?? payload.name ?? payload.unique_name ?? payload[NAME_URI] ?? 'مستخدم'

  // الأفضل: staffType (مدير/كابتن/استقبال)، وإلا دور Identity
  let role: unknown = payload.staffType
  if (!role) {
    const roles = payload.role ?? payload[ROLE_URI]
    role = Array.isArray(roles) ? roles[0] : roles
  }

  return { name, role: role ? toLabel(String(role)) : '' }
}

export const useCurrentUser = () => useMemo(() => getCurrentUser(), [])

// ---------- الدور الخام (للتوجيه والحماية، مش للعرض) ----------
// بنرجّعه بحروف صغيرة دايمًا عشان المقارنة متبقاش حساسة لحالة الحروف
export type AppRole = 'staff' | 'trainee' | 'parent'

// موجودة = فيه جلسة متسجلة (القيمة بيانات الجلسة مش التوكن)
export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export const logout = () => {
  localStorage.removeItem(TOKEN_KEY)
  // السيرفر يمسح كوكي التوكن
  axiosInstance.post('auth/logout').catch(() => undefined)
  // الدخول الجاي يسأله عن الوردية من تاني
  sessionStorage.removeItem('shiftPromptDismissed')
}

// ---------- انتهاء الجلسة ----------
export const SESSION_EXPIRED_KEY = 'sessionExpired'

// وقت انتهاء التوكن بالملّي ثانية (null لو مفيش توكن)
export const getTokenExpiry = (): number | null => {
  const token = getToken()
  if (!token) return null
  const payload = decodePayload(token)
  return payload?.exp ? payload.exp * 1000 : null
}

/** يقفل الجلسة ويرجّع لصفحة الدخول برسالة "انتهت الجلسة" */
export const expireSession = () => {
  if (!getToken()) return
  logout()
  sessionStorage.setItem(SESSION_EXPIRED_KEY, '1')
  // reload كامل عشان أي state قديم في الصفحة يتمسح
  window.location.replace('/')
}

export const getRawRole = (): AppRole | null => {
  const token = getToken()
  if (!token) return null

  const payload = decodePayload(token)
  if (!payload) return null
  if (payload.exp && payload.exp * 1000 < Date.now()) return null

  const roles = payload.role ?? payload[ROLE_URI]
  const role = Array.isArray(roles) ? roles[0] : roles
  return role ? (String(role).toLowerCase() as AppRole) : null
}

export const isAuthenticated = () => getRawRole() !== null

// لازم يغيّر كلمة السر المؤقتة قبل ما يستخدم أي صفحة تانية
export const getMustChangePassword = (): boolean => {
  const token = getToken()
  if (!token) return false

  const payload = decodePayload(token)
  if (!payload) return false
  if (payload.exp && payload.exp * 1000 < Date.now()) return false

  const raw = payload.mustChangePassword
  if (raw === undefined || raw === null) return false
  return String(raw).toLowerCase() === 'true'
}

// الصفحة الرئيسية لكل دور بعد تسجيل الدخول
export const roleHomePath = (role: AppRole | null) => {
  switch (role) {
    case 'staff':
      return staffHomePath()
    case 'trainee':
      return '/me'
    case 'parent':
      return '/parent'
    default:
      return '/'
  }
}

export type PermissionValue = 'Allowed' | 'ViewOnly' | 'OwnOnly' | 'ViewRenew' | 'Denied' | string
export type Permissions = Record<string, PermissionValue>

export const getPermissions = (): Permissions => {
  const token = getToken()
  if (!token) return {}

  const payload = decodePayload(token)
  if (!payload) return {}
  if (payload.exp && payload.exp * 1000 < Date.now()) return {}

  if (!payload.permissions) return {}
  try {
    const perms: Permissions = JSON.parse(payload.permissions)
    // توكن قديم قبل فصل الموديولات الجديدة → ناخد قيمتها من الموديول اللي كان بيغطيها
    // (نفس InheritsFrom في الباك إند) لحد ما الموظف يدخل تاني
    for (const [child, parent] of Object.entries(INHERITS_FROM)) {
      if (perms[child] === undefined && perms[parent] !== undefined) {
        const pv = perms[parent]
        perms[child] = pv === 'Denied' ? 'Denied' : pv === 'Allowed' ? 'Allowed' : 'ViewOnly'
      }
    }
    return perms
  } catch {
    return {}
  }
}

const INHERITS_FROM: Record<string, string> = {
  Shifts: 'Payments',
  Products: 'Payments',
  Refunds: 'Payments',
  Offers: 'Plans',
  FollowUps: 'Trainees',
  Machines: 'StaffPermissions',
  Salaries: 'StaffPermissions',
  AuditLog: 'StaffPermissions',
  Leads: 'NewTrainee',
}

// بيرجع true لو عنده أي درجة وصول للموديول ده (مش Denied) - دي الأنسب لإظهار/إخفاء رابط
export const hasAccess = (module: string): boolean => {
  const value = getPermissions()[module]
  return value !== undefined && value !== 'Denied'
}
export const getPermission = (module: string): PermissionValue | undefined => getPermissions()[module]

export const useHasAccess = (module: string) => useMemo(() => hasAccess(module), [module])

export const canEdit = (module: string): boolean => getPermissions()[module] === 'Allowed'
export const STAFF_PAGES: { module: string; path: string }[] = [
  { module: 'Dashboard', path: '/dashboard' },
  { module: 'Attendance', path: '/attendance' },
  { module: 'Trainees', path: '/trainees' },
  { module: 'NewTrainee', path: '/trainees/new' },
  { module: 'Leads', path: '/leads' },
  { module: 'Plans', path: '/plans' },
  { module: 'Payments', path: '/payments' },
  { module: 'Shifts', path: '/shifts' },
  { module: 'Offers', path: '/offers' },
  { module: 'Products', path: '/products' },
  { module: 'Expenses', path: '/expenses' },
  { module: 'Reports', path: '/reports' },
  { module: 'TrainingPlans', path: '/captain' },
  { module: 'ExerciseLibrary', path: '/captain/exercises' },
  { module: 'StaffPermissions', path: '/staff' },
  { module: 'Salaries', path: '/salaries' },
  { module: 'Machines', path: '/machines' },
  { module: 'AuditLog', path: '/audit-log' },
  { module: 'Settings', path: '/settings' },
]

export const NO_ACCESS_PATH = '/no-access'

export const staffHomePath = (): string =>
  STAFF_PAGES.find((p) => hasAccess(p.module))?.path ?? NO_ACCESS_PATH