import axiosInstance from './axiosInstance'
import { AuditLogRow, PermissionEntry, StaffRow, StaffType } from '../utils/staffUtils'

export interface CreateStaffDto {
    firstName: string
    lastName: string
    phone: string
    type: StaffType
}

const StaffServices = {
    getStaff: async (): Promise<StaffRow[]> => {
        const res = await axiosInstance.get('Staffs')
        return res.data
    },

    addStaff: async (data: CreateStaffDto) => {
        const res = await axiosInstance.post('Staffs', data)
        return res.data
    },

    updateStaff: async (id: number, data: Partial<CreateStaffDto>) => {
        const res = await axiosInstance.put(`Staffs/${id}`, data)
        return res.data
    },

    setActive: async (id: number) => {
        const res = await axiosInstance.post(`Staffs/${id}/active`)
        return res.data
    },

    resetPassword: async (id: number): Promise<{ newPassword: string }> => {
        const res = await axiosInstance.post(`Staffs/${id}/reset-password`)
        return res.data
    },

    getPermissions: async (): Promise<PermissionEntry[]> => {
        const res = await axiosInstance.get('Permissions')
        return res.data
    },

    updatePermissions: async (items: PermissionEntry[]) => {
        const res = await axiosInstance.put('Permissions', items)
        return res.data
    },

    getAuditLogs: async (take = 20): Promise<AuditLogRow[]> => {
        const res = await axiosInstance.get('AuditLogs', { params: { take } })
        return res.data
    },
}

export default StaffServices