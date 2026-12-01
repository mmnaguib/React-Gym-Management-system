import axiosInstance from "./axiosInstance"
export interface IMachine {
    id?: number;
    name: string;
    brand: string;
    dateOfPurchase: string;
    conditionOfDevice: string;
    dateOfLastentaince?: string | null
    // الصفحة العامة (اختياري)
    description?: string | null;
    imageUrl?: string | null;
    showOnPublicPage?: boolean;
}
const MachineServices = {
    getAllMachines: async () => {
        const res = await axiosInstance.get('machines');
        return res.data
    },
    saveMachine: async (data: IMachine) => {
        const res = await axiosInstance.post('machines', data);
        return res.data
    },
    updateMachine: async (id: number, data: IMachine) => {
        const res = await axiosInstance.put(`machines/${id}`, data);
        return res.data
    },
    uploadImage: async (id: number, file: File): Promise<{ imageUrl: string }> => {
        const fd = new FormData();
        fd.append('file', file);
        const res = await axiosInstance.post(`machines/${id}/image`, fd);
        return res.data
    },
    deleteImage: async (id: number) => {
        const res = await axiosInstance.delete(`machines/${id}/image`);
        return res.data
    },
    makeMaintenance: (id: number, data: { date: string; cost: number; notes: string }) =>
        axiosInstance.post(`/machines/${id}/maintain`, data).then((r) => r.data),
}

export default MachineServices