export const PRODUCTION_API_URL = "https://mnaguib-002-site1.jtempurl.com";
export const DEV_API_URL = "https://localhost:7217";

const useProxy = process.env.REACT_APP_USE_PROXY !== "false";

const direct =
  process.env.REACT_APP_API_URL ||
  (process.env.NODE_ENV === "production" ? PRODUCTION_API_URL : DEV_API_URL);

// "" = نفس الدومين (طلبات نسبية /api/...)
export const API_ORIGIN = useProxy ? "" : direct.replace(/\/+$/, "");
export const API_BASE_URL = `${API_ORIGIN}/api/`;

// أكتر من جيم على نفس السيرفر: كل نسخة من الواجهة (مشروع Vercel/Netlify لكل جيم)
// بتحدد جيمها بـ REACT_APP_GYM (لازم يطابق اسم الجيم في Tenants على السيرفر).
// فاضي = جيم واحد (زي الأول).
export const GYM_KEY = (process.env.REACT_APP_GYM || "").trim().toLowerCase();
