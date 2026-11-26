import { IUpdateSettingDto } from "../interfaces/Setting";
import axiosInstance from "./axiosInstance";

const SettingServices = {
    getSettings: async () => {
        const res = await axiosInstance.get('settings');
        return res.data;
    },
    updateSettings: async (data: IUpdateSettingDto) => {
        const res = axiosInstance.put('settings', data);
        return res;
    },
    uploadLogo: async (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    const res = await axiosInstance.post('settings/upload-logo', formData,{ headers: { "Content-Type": "multipart/form-data" } })
    return res.data;
    }
}


export default SettingServices