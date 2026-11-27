import axios from "axios";
import { API_BASE_URL } from "../config";
import { SHIFT_REQUIRED_EVENT } from "../utils/shiftUtils";
import { expireSession } from "../utils/Auth";

const axiosInstance = axios.create({ baseURL: API_BASE_URL });

axiosInstance.interceptors.request.use((config: any) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// لو السيرفر رفض عملية فلوس عشان مفيش وردية مفتوحة → نفتح شباك "افتح ورديتك" من أي صفحة
axiosInstance.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error?.response?.status === 409 && error.response.data?.code === "NO_OPEN_SHIFT") {
      window.dispatchEvent(new CustomEvent(SHIFT_REQUIRED_EVENT));
    }
    // التوكن انتهى أو اتلغى → صفحة الدخول (ماعدا طلب الدخول نفسه: 401 هناك = باسورد غلط)
    const url: string = error?.config?.url ?? "";
    if (error?.response?.status === 401 && !/auth\/login/i.test(url)) {
      expireSession();
    }
    return Promise.reject(error);
  },
);

export default axiosInstance;
