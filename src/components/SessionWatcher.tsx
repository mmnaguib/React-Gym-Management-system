import { useEffect, useRef } from "react";
import { toast } from "react-toastify";
import { expireSession, getToken, getTokenExpiry } from "../utils/Auth";
import { countText, MINUTES } from "../utils/arabic";

const CHECK_EVERY_MS = 30_000;
const WARN_BEFORE_MS = 5 * 60_000;

/**
 * بيراقب صلاحية التوكن:
 *  - قبلها بـ 5 دقايق: تنبيه "احفظ شغلك"
 *  - أول ما تنتهي: يرجّع لصفحة الدخول برسالة (بدل ما الصفحات تفشل من غير ما تقول حاجة)
 * وكمان أي رد 401 من السيرفر بيعمل نفس الحاجة (في axiosInstance).
 */
const SessionWatcher = () => {
  const warnedFor = useRef<string | null>(null);

  useEffect(() => {
    const check = () => {
      const token = getToken();
      const exp = getTokenExpiry();
      if (!token || !exp) return;

      const left = exp - Date.now();
      if (left <= 0) {
        expireSession();
        return;
      }
      if (left <= WARN_BEFORE_MS && warnedFor.current !== token) {
        warnedFor.current = token;
        const minutes = Math.max(1, Math.round(left / 60_000));
        toast.warn(
          `الجلسة هتنتهي خلال ${countText(minutes, MINUTES)} — احفظ اللي بتعمله، وهتحتاج تسجل دخول تاني.`,
          { autoClose: 15_000 },
        );
      }
    };

    check();
    const t = setInterval(check, CHECK_EVERY_MS);
    // لما المستخدم يرجع للتاب بعد ما كان سايبها
    const onVisible = () => document.visibilityState === "visible" && check();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return null;
};

export default SessionWatcher;
