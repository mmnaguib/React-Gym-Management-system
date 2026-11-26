import axiosInstance from "./axiosInstance"

export interface ScheduleSlot {
    id: number
    // الـ API بيرجّعه كاسم إنجليزي ("Saturday") عشان JsonStringEnumConverter — بنحوّله لرقم في getAll
    dayOfWeek: number
    gender: number
    startTime: string
    endTime: string
}

const DAY_NAMES_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

// يقبل رقم (0-6) أو اسم إنجليزي ويرجّع رقم اليوم (0 = الأحد)
export const toDayIndex = (d: number | string): number => {
    if (typeof d === 'number') return d
    const byName = DAY_NAMES_EN.findIndex((n) => n.toLowerCase() === d.toLowerCase())
    if (byName >= 0) return byName
    const asNum = Number(d)
    return Number.isInteger(asNum) ? asNum : -1
}

const GymScheduleServices = {
    getAll: (): Promise<ScheduleSlot[]> =>
        axiosInstance
            .get('/GymSchedule')
            .then((r) => (r.data as any[]).map((s) => ({ ...s, dayOfWeek: toDayIndex(s.dayOfWeek) }))),
    add: (data: { dayOfWeek: number; gender: number; startTime: string; endTime: string }) =>
        axiosInstance.post('/GymSchedule', data).then((r) => r.data),
    remove: (id: number) => axiosInstance.delete(`/GymSchedule/${id}`).then((r) => r.data),
}

export default GymScheduleServices