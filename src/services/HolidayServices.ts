import axiosInstance from './axiosInstance'

export type HolidayType = 'Official' | 'Other'

export interface Holiday {
    id: number
    from: string // yyyy-MM-dd
    to: string
    name: string
    type: HolidayType
    days: number
}

export interface HolidaysData {
    weeklyOffDays: number[] // 0 = الأحد ... 5 = الجمعة ... 6 = السبت
    holidays: Holiday[]
}

export const holidayTypeLabel: Record<HolidayType, string> = {
    Official: 'إجازة رسمية',
    Other: 'إجازة أخرى',
}

const HolidayServices = {
    get: async (): Promise<HolidaysData> => {
        const res = await axiosInstance.get('Holidays')
        return res.data
    },
    updateWeekly: async (days: number[]): Promise<HolidaysData> => {
        const res = await axiosInstance.put('Holidays/weekly', { days })
        return res.data.data
    },
    add: async (data: { from: string; to?: string; name: string; type: HolidayType }): Promise<HolidaysData> => {
        const res = await axiosInstance.post('Holidays', data)
        return res.data.data
    },
    remove: async (id: number): Promise<HolidaysData> => {
        const res = await axiosInstance.delete(`Holidays/${id}`)
        return res.data.data
    },
}

export default HolidayServices
