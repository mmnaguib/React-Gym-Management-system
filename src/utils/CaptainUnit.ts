import { countText, DAYS } from "./arabic";
export const num = (n: number) => n.toLocaleString('ar-EG')

export const dayNamesAr = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']

export const goalOptions = ['خسارة وزن', 'زيادة كتلة عضلية', 'لياقة عامة', 'شد وتنشيف']

export interface PlanInfo {
    status: 'Draft' | 'Published'
    startDate: string | null
    endDate: string | null
}

export interface AssignedTrainee {
    id: number
    firstName: string
    lastName: string
    phone: string
    goal: string | null
    trainingPlan: PlanInfo | null
    nutritionPlan: PlanInfo | null
    lastAttendance: string | null
}

export interface UnassignedTrainee {
    id: number
    firstName: string
    lastName: string
    phone: string
}

// بيرجع تسمية ولون لحالة خطة (تدريب أو تغذية) عشان نعرضها في الجدول
export const planStatusLabel = (plan: PlanInfo | null): { text: string; tone: 'none' | 'ok' | 'warn' | 'danger' } => {
    if (!plan) return { text: 'بدون خطة', tone: 'none' }
    if (!plan.endDate) return { text: plan.status === 'Published' ? 'سارية' : 'مسودة', tone: plan.status === 'Published' ? 'ok' : 'none' }

    const daysLeft = Math.ceil((new Date(plan.endDate).getTime() - Date.now()) / 86400000)
    if (daysLeft < 0) return { text: 'منتهية', tone: 'danger' }
    if (daysLeft === 0) return { text: 'تنتهي اليوم', tone: 'danger' }
    if (daysLeft <= 7) return { text: `تنتهي بعد ${daysLeft} ${daysLeft === 1 ? 'يوم' : 'أيام'}`, tone: 'warn' }
    return { text: 'سارية', tone: 'ok' }
}

export const isExpiringSoon = (plan: PlanInfo | null, withinDays = 7): boolean => {
    if (!plan?.endDate) return false
    const daysLeft = Math.ceil((new Date(plan.endDate).getTime() - Date.now()) / 86400000)
    return daysLeft >= 0 && daysLeft <= withinDays
}

export const formatRelativeDate = (iso: string | null): string => {
    if (!iso) return '—'
    const d = new Date(iso)
    const days = Math.floor((Date.now() - d.getTime()) / 86400000)
    if (days <= 0) return `اليوم ${d.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}`
    if (days === 1) return 'أمس'
    if (days < 7) return `منذ ${countText(days, DAYS)}`
    return d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' })
}

export interface ExerciseItem {
    id?: number
    exerciseId?: number | null
    name: string
    sets: number
    reps: number
    restSeconds: number | null
}

export interface TrainingDayForm {
    dayOfWeek: number // 0..6
    title: string
    exercises: ExerciseItem[]
}

export interface TrainingPlanForm {
    id?: number
    status: 'Draft' | 'Published'
    goal: string
    startDate: string
    endDate: string
    days: TrainingDayForm[]
}

export interface MealItemForm {
    id?: number
    name: string
    calories: number
    description: string
}

export interface NutritionPlanForm {
    id?: number
    status: 'Draft' | 'Published'
    calories: number
    protein: number
    carbs: number
    fat: number
    meals: MealItemForm[]
}

export interface BodyMeasurementForm {
    date: string
    weight: number
    // اختياري: بيتبعت أول مرة بس أو لو الطول اتغير
    height?: number | null
}

// مؤشر كتلة الجسم
export const calcBmi = (weight: number | null, heightCm: number | null) =>
    weight && heightCm ? weight / Math.pow(heightCm / 100, 2) : null

export const bmiLabel = (bmi: number) =>
    bmi < 18.5 ? 'نحافة' : bmi < 25 ? 'وزن طبيعي' : bmi < 30 ? 'وزن زائد' : 'سمنة'

export interface PlanTemplate {
    id: number
    name: string
    days: TrainingDayForm[]
}

export interface MeasurementPoint {
    date: string
    weight: number
    height: number
}

export interface TraineeSummary {
    firstName: string
    lastName: string
    phone: string
    goal: string | null
    startDate: string | null
    endDate: string | null
    height: number | null
    currentWeight: number | null
    startWeight: number | null
    goalWeight: number | null
    measurements: MeasurementPoint[]
    intakeGoals: string | null
    intakeTargetWeight: number | null
    likedFoods: string[]
    dislikedFoods: string[]
}

export const emptyExercise = (): ExerciseItem => ({ name: '', sets: 3, reps: 10, restSeconds: 60 })
export const emptyMeal = (): MealItemForm => ({ name: '', calories: 0, description: '' })

const todayIso = () => new Date().toISOString().slice(0, 10)
const plusWeeksIso = (weeks: number) => {
    const d = new Date()
    d.setDate(d.getDate() + weeks * 7)
    return d.toISOString().slice(0, 10)
}

export const emptyTrainingPlan = (): TrainingPlanForm => ({
    status: 'Draft',
    goal: goalOptions[0],
    startDate: todayIso(),
    endDate: plusWeeksIso(4),
    days: [],
})

export const emptyNutritionPlan = (): NutritionPlanForm => ({
    status: 'Draft',
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
    meals: [],
})