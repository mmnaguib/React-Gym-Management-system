import { ChangePasswordDto, ILoginDto } from "../interfaces/Login";
import axiosInstance from "./axiosInstance";

const AuthServices = {

    login: (data: ILoginDto) => {
        const res = axiosInstance.post('auth/login', data);
        return res;
    },

    changePassword: async (data: ChangePasswordDto) => {
        const res = await axiosInstance.post('auth/change-password', data)
        return res.data
    },
}

export default AuthServices
