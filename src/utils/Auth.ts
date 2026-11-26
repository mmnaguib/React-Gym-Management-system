import { useMemo } from 'react'

// لازم يطابق المفتاح اللي بتخزن بيه التوكن في صفحة الدخول وفي axiosInstance
export const TOKEN_KEY = 'token'

const NAME_URI = 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'
const ROLE_URI = 'http://schemas.microsoft.com/ws/2008/06/identity/claims/role'

export interface CurrentUser {
  name: string
  role: string
}

const decodePayload = (token: string): Record<string, any> | null => {
  try {
    const part = token.split('.')[1]
    if (!part) return null
    const base64 = part.replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')
    const json = decodeURIComponent(
      atob(padded)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    )
    return JSON.parse(json)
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
  const token = localStorage.getItem(TOKEN_KEY)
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

export const getToken = () => localStorage.getItem(TOKEN_KEY)

export const logout = () => {
  localStorage.removeItem(TOKEN_KEY)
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
    return JSON.parse(payload.permissions)
  } catch {
    return {}
  }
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
  { module: 'Plans', path: '/plans' },
  { module: 'Payments', path: '/payments' },
  { module: 'Expenses', path: '/expenses' },
  { module: 'Reports', path: '/reports' },
  { module: 'TrainingPlans', path: '/captain' },
  { module: 'ExerciseLibrary', path: '/captain/exercises' },
  { module: 'StaffPermissions', path: '/staff' },
  { module: 'Settings', path: '/settings' },
]

export const NO_ACCESS_PATH = '/no-access'

export const staffHomePath = (): string =>
  STAFF_PAGES.find((p) => hasAccess(p.module))?.path ?? NO_ACCESS_PATH