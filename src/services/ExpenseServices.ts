import axiosInstance from "./axiosInstance";

export interface Expense {
  id: number;
  date: string; // YYYY-MM-DD
  category: string;
  amount: number;
  notes: string | null;
  staffName: string;
  paymentMethod: string;
  cashShiftId: number | null;
  // اتصرف من وردية اتقفلت → المبلغ والطريقة ثابتين
  locked: boolean;
}

export interface ExpenseForm {
  date: string;
  category: string;
  amount: number;
  notes: string;
  paymentMethod: string;
  // الكاش اتصرف من درج الوردية المفتوحة
  fromDrawer: boolean;
}

const ExpenseServices = {
  getExpenses: async (params: { from?: string; to?: string; category?: string }): Promise<Expense[]> => {
    const res = await axiosInstance.get("expenses", { params });
    return res.data;
  },
  getCategories: async (): Promise<string[]> => {
    const res = await axiosInstance.get("expenses/categories");
    return res.data;
  },
  updateCategories: async (categories: string[]): Promise<string[]> => {
    const res = await axiosInstance.put("expenses/categories", { categories });
    return res.data.categories;
  },
  create: async (data: ExpenseForm) => {
    const res = await axiosInstance.post("expenses", data);
    return res.data;
  },
  update: async (id: number, data: ExpenseForm) => {
    const res = await axiosInstance.put(`expenses/${id}`, data);
    return res.data;
  },
  remove: async (id: number) => {
    const res = await axiosInstance.delete(`expenses/${id}`);
    return res.data;
  },
};

export default ExpenseServices;
