// عنوان الـ API
// - محليًا: https://localhost:7217 (من .env.development)
// - على Vercel/Netlify: من متغير البيئة REACT_APP_API_URL في إعدادات المشروع
//   مثال: https://yourname-001-site1.xtempurl.com   (من غير / في الآخر)
// ملاحظة: CRA بيحط القيمة جوه الـ build، فأي تغيير فيها محتاج build جديد.
const raw = process.env.REACT_APP_API_URL || "https://localhost:7217";

export const API_ORIGIN = raw.replace(/\/+$/, "");
export const API_BASE_URL = `${API_ORIGIN}/api/`;
