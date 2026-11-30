import { FormEvent, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, ArrowLeft, Eye, EyeClosed, Tag } from "lucide-react";
import gymImg from "../assets/images/gym.jpg";
import "../assets/css/login.css";
import AuthServices from "../services/AuthServices";
import { toast } from "react-toastify";
import { useSettings } from "../context/SettingsContext";
import { SESSION_EXPIRED_KEY, getRawRole, roleHomePath, saveSession } from "../utils/Auth";
import { assetUrl } from "../utils/media";

const Login = () => {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { settings } = useSettings();
  const [expired, setExpired] = useState(false);

  // جاي من جلسة انتهت؟
  useEffect(() => {
    if (sessionStorage.getItem(SESSION_EXPIRED_KEY)) {
      sessionStorage.removeItem(SESSION_EXPIRED_KEY);
      setExpired(true);
    }
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");

    if (!username.trim() || !password) {
      setError("من فضلك أدخل اسم المستخدم وكلمة السر");
      return;
    }

    setLoading(true);
    try {
      const res = await AuthServices.login({ username, password });
      if (res.status === 200) {
        // التوكن اتحفظ في كوكي HttpOnly من السيرفر — هنا بنحفظ بيانات الجلسة بس
        saveSession(res.data.session);
        toast("تم تسجيل الدخول بنجاح");

        const role = getRawRole();
        navigate(roleHomePath(role), { replace: true });
      }
    } catch (err: any) {
      // نعرض رسالة السيرفر الحقيقية (حساب موقوف/مقفول مؤقتًا/بيانات غلط)، ولو السيرفر مش بيرد نقول كده
      const serverMessage: string | undefined = err?.response?.data?.message;
      if (serverMessage) setError(serverMessage);
      else if (!err?.response) setError("مش قادر أوصل للسيرفر، اتأكد من الإنترنت أو إن الـ API شغال");
      else setError("اسم المستخدم أو كلمة السر غير صحيحة");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="loginPage">
      <section className="loginBrand">
        <div className="loginBrandTop">
          <img
            className="loginLogo"
            src={assetUrl(settings.logoUrl) || gymImg}
            alt={settings.gymName || "شعار الجيم"}
          />
          <h2>{settings.gymName}</h2>
        </div>

        <div className="loginHero">
          <h1>إدارة الاشتراكات والحضور في مكان واحد</h1>
          <p>سجّل العملاء، تابع المدفوعات، وسجّل الحضور بالكارت أو يدويًا.</p>
        </div>

        {/* كارت يودّي للصفحة العامة: الباقات والأسعار للزوار */}
        <Link to="/gym" className="loginPlansCard">
          <span className="loginPlansIcon">
            <Tag size={20} />
          </span>
          <span>
            <strong>لسه مش مشترك؟</strong>
            <small>شوف الباقات والأسعار واشترك على واتساب</small>
          </span>
          <ArrowLeft size={20} />
        </Link>
      </section>

      <section className="loginFormSide">
        <form className="loginCard" onSubmit={handleSubmit} noValidate>
          <h2>تسجيل الدخول</h2>
          <p className="loginSub">أدخل بيانات حسابك للمتابعة</p>

          <div className="field">
            <label htmlFor="username">اسم المستخدم</label>
            <input
              id="username"
              type="text"
              autoComplete="username"
              autoFocus
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="password">كلمة السر</label>
            <div className="passwordWrap">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                className="togglePass"
                onClick={() => setShowPassword((s) => !s)}
              >
                {showPassword ? <EyeClosed size={30} /> : <Eye size={30} />}
              </button>
            </div>
          </div>

          {expired && !error && (
            <div
              className="loginError"
              role="status"
              style={{ background: "var(--warn-bg)", color: "var(--warn)" }}
            >
              <AlertCircle size={18} />
              <span>انتهت الجلسة لأسباب أمنية — سجّل دخول تاني وكمّل شغلك.</span>
            </div>
          )}

          {error && (
            <div className="loginError" role="alert">
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}

          <button type="submit" className="loginSubmit" disabled={loading}>
            {loading ? "جاري الدخول..." : "دخول"}
          </button>

          <p className="loginFooter">
            الحسابات بتتعمل من إدارة الجيم ·{" "}
            <Link to="/gym">شوف الباقات والأسعار</Link>
          </p>
        </form>
      </section>
    </div>
  );
};

export default Login;
