// عنوان الـ API
// - محليًا: https://localhost:7217 (من .env.development)
// - على Vercel/Netlify: من متغير البيئة REACT_APP_API_URL في إعدادات المشروع
//   مثال: https://yourname-001-site1.xtempurl.com   (من غير / في الآخر)
// ملاحظة: CRA بيحط القيمة جوه الـ build، فأي تغيير فيها محتاج build جديد.
// رابط الـ API على SmarterASP (بيتستخدم في الـ build لو REACT_APP_API_URL مش متحدد)
export const PRODUCTION_API_URL = "https://mnaguib-002-site1.jtempurl.com";
const DEV_API_URL = "https://localhost:7217";

const raw =
  process.env.REACT_APP_API_URL ||
  (process.env.NODE_ENV === "production" ? PRODUCTION_API_URL : DEV_API_URL);

export const API_ORIGIN = raw.replace(/\/+$/, "");
export const API_BASE_URL = `${API_ORIGIN}/api/`;
