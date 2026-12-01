import axios from "axios";
import { API_BASE_URL, GYM_KEY } from "../config";
import { SHIFT_REQUIRED_EVENT } from "../utils/shiftUtils";
import { expireSession } from "../utils/Auth";

// التوكن في كوكي HttpOnly بيتبعت تلقائي (withCredentials) — الجافاسكربت مش بيشوفه خالص.
// الهيدر X-Requested-With لازم عشان السيرفر يقبل الكوكي (حماية من CSRF).
const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    "X-Requested-With": "gym-web",
    ...(GYM_KEY ? { "X-Gym": GYM_KEY } : {}),
  },
});

// لو السيرفر رفض عملية فلوس عشان مفيش وردية مفتوحة → نفتح شباك "افتح ورديتك" من أي صفحة
axiosInstance.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error?.response?.status === 409 && error.response.data?.code === "NO_OPEN_SHIFT") {
      window.dispatchEvent(new CustomEvent(SHIFT_REQUIRED_EVENT));
    }
    // اشتراك الجيم في السيستم متوقف → رسالة واضحة بدل أخطاء غريبة في كل صفحة
    if (error?.response?.status === 402 && error.response.data?.code === "GYM_SUSPENDED") {
      window.dispatchEvent(new CustomEvent("gym-suspended", { detail: error.response.data?.message }));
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
