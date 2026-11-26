import axiosInstance from './axiosInstance'
import { Exercise, ExerciseFormData } from '../utils/exerciseLibraryUtils'

const ExerciseServices = {
    getExercises: async (muscleGroup?: string, search?: string): Promise<Exercise[]> => {
        const res = await axiosInstance.get('Exercises', { params: { muscleGroup, search } })
        return res.data
    },
    createExercise: async (data: ExerciseFormData): Promise<Exercise> => {
        const res = await axiosInstance.post('Exercises', data)
        return res.data
    },
    updateExercise: async (id: number, data: ExerciseFormData): Promise<Exercise> => {
        const res = await axiosInstance.put(`Exercises/${id}`, data)
        return res.data
    },
    deleteExercise: async (id: number) => {
        const res = await axiosInstance.delete(`Exercises/${id}`)
        return res.data
    },
}

export default ExerciseServices