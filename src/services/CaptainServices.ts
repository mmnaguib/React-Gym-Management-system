import axiosInstance from './axiosInstance'
import {
    AssignedTrainee,
    BodyMeasurementForm,
    MeasurementPoint,
    NutritionPlanForm,
    PlanTemplate,
    TraineeSummary,
    TrainingPlanForm,
    UnassignedTrainee,
} from '../utils/CaptainUnit'

const CaptainServices = {
    // المتدربين المعينين على الكابتن الحالي
    getMyTrainees: async (): Promise<AssignedTrainee[]> => {
        const res = await axiosInstance.get('Captains/me/trainees')
        return res.data
    },

    // المتدربين اللي مش متعينين على أي كابتن (علشان نضيفهم)
    getUnassignedTrainees: async (): Promise<UnassignedTrainee[]> => {
        const res = await axiosInstance.get('Captains/unassigned-trainees')
        return res.data
    },

    // إضافة متدرب للكابتن الحالي
    assignTrainee: async (traineeId: number) => {
        const res = await axiosInstance.post(`Captains/me/trainees/${traineeId}`)
        return res.data
    },

    // شيل متدرب من عند الكابتن
    unassignTrainee: async (traineeId: number) => {
        const res = await axiosInstance.delete(`Captains/me/trainees/${traineeId}`)
        return res.data
    },

    // خطة التدريب
    getTrainingPlan: async (traineeId: number): Promise<TrainingPlanForm | null> => {
        const res = await axiosInstance.get(`Captains/trainees/${traineeId}/training-plan`)
        return res.data
    },
    saveTrainingPlan: async (
        traineeId: number,
        plan: TrainingPlanForm,
        saveAsTemplateName?: string
    ) => {
        const res = await axiosInstance.put(`Captains/trainees/${traineeId}/training-plan`, {
            ...plan,
            saveAsTemplateName,
        })
        return res.data
    },

    // خطة التغذية
    getNutritionPlan: async (traineeId: number): Promise<NutritionPlanForm | null> => {
        const res = await axiosInstance.get(`Captains/trainees/${traineeId}/nutrition-plan`)
        return res.data
    },
    saveNutritionPlan: async (traineeId: number, plan: NutritionPlanForm) => {
        const res = await axiosInstance.put(`Captains/trainees/${traineeId}/nutrition-plan`, plan)
        return res.data
    },

    // قياسات الجسم
    addMeasurement: async (traineeId: number, m: BodyMeasurementForm) => {
        const res = await axiosInstance.post(`Captains/trainees/${traineeId}/measurements`, m)
        return res.data
    },
    getMeasurements: async (traineeId: number): Promise<MeasurementPoint[]> => {
        const res = await axiosInstance.get(`Captains/trainees/${traineeId}/measurements`)
        return res.data
    },

    getTraineeSummary: async (traineeId: number): Promise<TraineeSummary> => {
        const res = await axiosInstance.get(`Captains/trainees/${traineeId}/summary`)
        return res.data
    },

    // قوالب خطط التدريب
    getTemplates: async (): Promise<PlanTemplate[]> => {
        const res = await axiosInstance.get('Templates')
        return res.data
    },
    deleteTemplate: async (id: number) => {
        const res = await axiosInstance.delete(`Templates/${id}`)
        return res.data
    },
}

export default CaptainServices