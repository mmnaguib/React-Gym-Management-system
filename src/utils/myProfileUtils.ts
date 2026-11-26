export const num = (n: number) => n.toLocaleString('ar-EG')

export const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' })

export interface ExerciseItem {
    id: number
    name: string
    sets: number
    reps: number
    restSeconds: number | null
    completedToday: boolean
}

export interface TrainingDay {
    dayOfWeek: number // 0..6 زي JS Date.getDay()
    title: string
    exercises: ExerciseItem[]
}

export interface MealItem {
    name: string
    calories: number
    description: string
}

export interface MyProfileData {
    firstName: string
    lastName: string
    cardNumber: string | null
    photoUrl: string | null
    // لو الاشتراك متجمد النهاردة: آخر يوم تجميد
    frozenUntil: string | null
    hasCaptain: boolean
    needsIntake: boolean
    subscription: {
        planName: string
        startDate: string
        endDate: string
        daysLeft: number
        totalDays: number
        remaining: number
    } | null
    attendanceThisMonth: number
    trainingPlan: { days: TrainingDay[] } | null
    nutritionPlan: {
        calories: number
        protein: number
        carbs: number
        fat: number
        meals: MealItem[]
    } | null
    progress: {
        currentWeight: number
        startWeight: number
        goalWeight: number | null
    } | null
    recentPayments: { planName: string; date: string; amount: number }[]
}

export const dayNamesAr = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']

export const restLabel = (seconds: number | null) => {
    if (!seconds) return '—'
    if (seconds >= 60 && seconds % 60 === 0) return `${seconds / 60} دقيقة`
    return `${seconds} ث`
}

export const progressPercent = (current: number, start: number, goal: number | null) => {
    if (goal === null || goal === start) return 100
    const pct = ((start - current) / (start - goal)) * 100
    return Math.max(0, Math.min(100, Math.round(pct)))
}

// ---------- اختيار كابتن ----------
export interface AvailableCaptain {
    id: number
    firstName: string
    lastName: string
    bio: string | null
    traineeCount: number
}

// ---------- استبيان الالتحاق مع الكابتن ----------
export interface IntakeData {
    targetWeight: number | null
    goals: string | null
    likedFoods: string[]
    dislikedFoods: string[]
}

export interface IntakeSubmit {
    targetWeight: number | null
    goals: string
    likedFoods: string[]
    dislikedFoods: string[]
}

export const emptyIntakeSubmit = () => ({
    targetWeight: null as number | null,
    primaryGoal: "",
    experienceLevel: "",
    workoutDaysPerWeek: 4 as number | null,
    goals: "",
    injuries: "",
    activityLevel: "",
    sleepHours: 7 as number | null,
    mealsPerDay: 3 as number | null,
    foodAllergies: "",
    likedFoods: [] as string[],
    dislikedFoods: [] as string[],
});