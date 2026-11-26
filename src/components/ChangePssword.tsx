import { FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { AlertCircle } from "lucide-react";
import AuthServices from "../services/AuthServices";
import { logout } from "../utils/Auth";
import "../assets/css/login.css";

const ChangePassword = () => {
  const navigate = useNavigate();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");

    if (!currentPassword) return setError("اكتب كلمة السر الحالية");
    if (newPassword.length < 6)
      return setError("كلمة السر الجديدة لازم تكون ٦ أحرف على الأقل");
    if (newPassword !== confirmPassword)
      return setError("كلمتا السر غير متطابقتين");
    if (newPassword === currentPassword)
      return setError("اختار كلمة سر مختلفة عن الحالية");

    setLoading(true);
    try {
      await AuthServices.changePassword({ currentPassword, newPassword });
      toast("تم تغيير كلمة السر، سجّل الدخول من جديد");
      logout();
      navigate("/login", { replace: true });
    } catch (err: any) {
      const data = err?.response?.data;
      setError(
        typeof data?.message === "string" && data.message
          ? data.message
          : "تعذر تغيير كلمة السر",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="loginPage">
      <section className="loginBrand">
        <div className="loginHero">
          <h1>لازم تغيّر كلمة السر</h1>
          <p>
            قبل ما تكمل استخدام الحساب، غيّر كلمة السر المؤقتة لكلمة سر تانية
            تعرفها إنت بس.
          </p>
        </div>
      </section>

      <section className="loginFormSide">
        <form className="loginCard" onSubmit={handleSubmit} noValidate>
          <h2>تغيير كلمة السر</h2>
          <p className="loginSub">مطلوب قبل ما تقدر تستخدم الحساب</p>

          <div className="field">
            <label htmlFor="currentPassword">كلمة السر الحالية</label>
            <input
              id="currentPassword"
              type="password"
              autoComplete="current-password"
              autoFocus
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="newPassword">كلمة السر الجديدة</label>
            <input
              id="newPassword"
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="confirmPassword">تأكيد كلمة السر الجديدة</label>
            <input
              id="confirmPassword"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>

          {error && (
            <div className="loginError" role="alert">
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}

          <button type="submit" className="loginSubmit" disabled={loading}>
            {loading ? "جاري الحفظ..." : "تغيير كلمة السر"}
          </button>
        </form>
      </section>
    </div>
  );
};

export default ChangePassword;
