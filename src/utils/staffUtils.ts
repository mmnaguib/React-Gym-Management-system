export type StaffType = 'Manager' | 'Captain' | 'Reception'

export interface StaffRow {
    id: number
    firstName: string
    lastName: string
    phone: string
    type: StaffType
    isActive: boolean
    basicSalary: number
}

export interface PermissionEntry {
    staffType: StaffType
    permissionKey: string
    value: string
}

export interface AuditLogRow {
    id: number
    staffName: string
    action: string
    details: string | null
    time: string
}

export const staffTypeOptions: { value: StaffType; label: string }[] = [
    { value: 'Manager', label: 'مدير' },
    { value: 'Captain', label: 'كابتن' },
    { value: 'Reception', label: 'استقبال' },
]

export const staffTypeMeta: Record<StaffType, { label: string; cls: string }> = {
    Manager: { label: 'مدير', cls: 'warn' },
    Captain: { label: 'كابتن', cls: 'info' },
    Reception: { label: 'استقبال', cls: 'muted' },
}

export interface PermissionOption {
    value: string
    label: string
}

export interface PermissionDef {
    key: string
    label: string
    group?: string
    kind: 'boolean' | 'scoped'
    options?: PermissionOption[] // مطلوبة لو kind === 'scoped'
}

const yesNo: PermissionOption[] = [
    { value: 'Allowed', label: 'نعم' },
    { value: 'Denied', label: 'لا' },
]

const viewOnlyOpts = (viewLabel: string): PermissionOption[] => [
    { value: 'Allowed', label: 'نعم' },
    { value: 'ViewOnly', label: viewLabel },
    { value: 'Denied', label: 'لا' },
]

// لازم تطابق PermissionDomains في الباك إند (كل الموديولات)
export const permissionCatalog: PermissionDef[] = [
    { key: 'Dashboard', label: 'لوحة التحكم', kind: 'boolean' },
    {
        key: 'Attendance',
        label: 'الحضور',
        kind: 'scoped',
        options: [
            { value: 'Allowed', label: 'نعم' },
            { value: 'ViewOnly', label: 'عرض فقط' },
            { value: 'Denied', label: 'لا' },
        ],
    },
    {
        key: 'Trainees',
        label: 'العملاء',
        kind: 'scoped',
        options: [
            { value: 'Allowed', label: 'نعم' },
            { value: 'OwnOnly', label: 'متدربوه فقط' },
            { value: 'Denied', label: 'لا' },
        ],
    },
    { key: 'NewTrainee', label: 'تسجيل عميل جديد', kind: 'boolean' },
    { key: 'Leads', label: 'العملاء المحتملين', kind: 'boolean' },
    {
        key: 'Plans',
        label: 'الباقات والاشتراكات',
        kind: 'scoped',
        options: [
            { value: 'Allowed', label: 'نعم' },
            { value: 'ViewRenew', label: 'عرض وتجديد' },
            { value: 'Denied', label: 'لا' },
        ],
    },
    { key: 'Offers', label: 'العروض على الباقات', kind: 'scoped', options: viewOnlyOpts('عرض فقط') },
    { key: 'FollowUps', label: 'متابعة الغياب', kind: 'boolean' },
    { key: 'Payments', label: 'المدفوعات', kind: 'boolean' },
    { key: 'Refunds', label: 'المرتجعات (استرجاع فلوس)', kind: 'boolean' },
    { key: 'Shifts', label: 'الورديات والخزنة', kind: 'boolean' },
    { key: 'Products', label: 'المنتجات والمخزون', kind: 'scoped', options: viewOnlyOpts('بيع فقط') },
    { key: 'Expenses', label: 'المصروفات', kind: 'boolean' },
    {
        key: 'Reports',
        label: 'التقارير',
        kind: 'scoped',
        options: [
            { value: 'Allowed', label: 'نعم' },
            { value: 'OwnOnly', label: 'متدربوه فقط' },
            { value: 'Denied', label: 'لا' },
        ],
    },
    { key: 'TrainingPlans', label: 'خطط التدريب والتغذية', kind: 'boolean' },
    { key: 'ExerciseLibrary', label: 'مكتبة التمارين', kind: 'boolean' },
    { key: 'Machines', label: 'الأجهزة والصيانة', kind: 'boolean' },
    { key: 'StaffPermissions', label: 'الموظفون والصلاحيات', kind: 'boolean' },
    { key: 'Salaries', label: 'الرواتب', kind: 'boolean' },
    { key: 'AuditLog', label: 'سجل العمليات', kind: 'boolean' },
    { key: 'Settings', label: 'الإعدادات', kind: 'boolean' },
]

export const defaultValueFor = (def: PermissionDef) =>
    (def.kind === 'boolean' ? yesNo : def.options!)[def.options ? def.options.length - 1 : 1].value

export const optionLabel = (def: PermissionDef, value: string) =>
    (def.kind === 'boolean' ? yesNo : def.options!).find((o) => o.value === value)?.label ?? value

export const formatTime = (iso: string) =>
    new Date(iso).toLocaleString('ar-EG', {
        day: 'numeric',
        month: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
    })