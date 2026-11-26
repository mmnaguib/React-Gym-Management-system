import axiosInstance from './axiosInstance'
import { GroupBy, ProfitReport, RevenueReport } from '../utils/reportUtils'

const ReportServices = {
    getRevenue: async (from: string, to: string, groupBy: GroupBy): Promise<RevenueReport> => {
        const res = await axiosInstance.get('Reports/revenue', { params: { from, to, groupBy } })
        return res.data
    },
    getAttendance: async (from: string, to: string) => {
        const res = await axiosInstance.get('Reports/attendance', { params: { from, to } })
        return res.data
    },
    getSubscriptions: async (from: string, to: string) => {
        const res = await axiosInstance.get('Reports/subscriptions', { params: { from, to } })
        return res.data
    },
    getProfit: async (from: string, to: string): Promise<ProfitReport> => {
        const res = await axiosInstance.get('Reports/profit', { params: { from, to } })
        return res.data
    },
    getAbsences: async (from: string, to: string) => {
        const res = await axiosInstance.get('Reports/absences', { params: { from, to } })
        return res.data
    },
}

export default ReportServices