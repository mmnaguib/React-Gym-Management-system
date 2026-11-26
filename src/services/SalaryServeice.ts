import axiosInstance from "./axiosInstance";

const BASE_URL = "EmployeeSalaryAdjustments";
export interface ISalary {
    employeeId: number;
    type: string;
    amount: number;
    reason: string;
    month: string;
}
export interface Employee {
    id: number;
    fullName: string;
    basicSalary: number;
    type: string;
}

export interface Adjustment {
    id: number;
    type: string;
    amount: number;
    reason: string;
    month: string;
}

export interface Salary {
    employeeId: number;
    name: string;
    basicSalary: number;
    totalBonuses: number;
    totalDeductions: number;
    netSalary: number;
    status: string;
}
const SalaryServices = {
    getStaffWithSalary: async () => {
        const res = await axiosInstance.get(`${BASE_URL}/salaries`);
        return res.data;
    },

    getAdjustments: async (employeeId: number, month: string) => {
        const res = await axiosInstance.get(
            `${BASE_URL}/${employeeId}/adjustments`,
            { params: { month } }
        );
        return res.data;
    },

    addAdjustment: async (data: ISalary) => {
        const res = await axiosInstance.post(BASE_URL, data);
        return res.data;
    },

    calculateSalary: async (employeeId: number, month: string) => {
        const res = await axiosInstance.get(
            `${BASE_URL}/${employeeId}/salaries/calculate`,
            { params: { month } }
        );
        return res.data;
    },

    paySalary: async (employeeId: number, month: string) => {
        const res = await axiosInstance.post(
            `${BASE_URL}/salaries/pay`,
            null,
            {
                params: {
                    id: employeeId,
                    month
                }
            }
        );
        return res.data;
    }
};

export default SalaryServices;