export interface Exercise {
    id: number
    name: string
    muscleGroup: string
    level: string
    equipment?: string | null
    videoUrl?: string | null
    notes?: string | null
}

export type ExerciseFormData = Omit<Exercise, 'id'>

export const muscleGroups = ['الكل', 'صدر', 'ظهر', 'أكتاف', 'ذراعين', 'بطن', 'أرجل', 'كارديو']
export const muscleGroupsNoAll = muscleGroups.filter((m) => m !== 'الكل')
export const levels = ['مبتدئ', 'متوسط', 'متقدم']

export const emptyExerciseForm = (): ExerciseFormData => ({
    name: '',
    muscleGroup: muscleGroupsNoAll[0],
    level: levels[0],
    equipment: '',
    videoUrl: '',
    notes: '',
})