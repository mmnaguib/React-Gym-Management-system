import { ChangeEvent, useEffect, useRef, useState } from "react";
import { AlertCircle, Check, ExternalLink } from "lucide-react";
import PageTitle from "../components/PageTitle";
import SettingServices from "../services/SettingServices";
import { GymSettings, useSettings } from "../context/SettingsContext";
import { assetUrl } from "../utils/media";
import "../assets/css/settings.css";
import GymScheduleSettings from "./GymScheduleSettings";
import ShiftSettingsCard from "../components/ShiftSettingsCard";
import MembershipSettingsCard from "../components/MembershipSettingsCard";
import HolidaysSettingsCard from "../components/HolidaysSettingsCard";

const presetColors = [
  { value: "#5B4DFF", name: "بنفسجي كهربائي" },
  { value: "#2563EB", name: "أزرق" },
  { value: "#E5484D", name: "أحمر" },
  { value: "#F2711C", name: "برتقالي" },
  { value: "#0D9488", name: "تركواز" },
  { value: "#18181B", name: "أسود" },
];

const MAX_LOGO_SIZE = 2 * 1024 * 1024;

type FormState = Omit<GymSettings, "logoUrl">;

const toForm = (s: GymSettings): FormState => ({
  gymName: s.gymName,
  gymAddress: s.gymAddress,
  gymPhone: s.gymPhone,
  subscriptionReminderDays: s.subscriptionReminderDays,
  primaryColor: s.primaryColor,
  gymAbout: s.gymAbout,
  workingHours: s.workingHours,
  whatsAppNumber: s.whatsAppNumber,
  facebookUrl: s.facebookUrl,
  instagramUrl: s.instagramUrl,
});

const isUrl = (v: string) => !v.trim() || /^https?:\/\/\S+$/i.test(v.trim());

const Settings = () => {
  const { settings, setSettings, loading } = useSettings();
  const [form, setForm] = useState<FormState>(toForm(settings));
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  // نسخة حديثة من الإعدادات المحفوظة نقرأها بعد أي await
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  // نملا الفورم مرة واحدة بعد ما الإعدادات توصل من الـ API
  useEffect(() => {
    if (!loading) setForm(toForm(settingsRef.current));
  }, [loading]);

  // لو خرج من الصفحة من غير حفظ نرجّع اللون المحفوظ
  useEffect(() => {
    return () => {
      document.documentElement.style.setProperty(
        "--primary",
        settingsRef.current.primaryColor,
      );
    };
  }, []);

  const showSaved = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setSaved(false);
    setForm((f) => ({ ...f, [key]: value }));
  };

  const pickColor = (value: string) => {
    update("primaryColor", value);
    document.documentElement.style.setProperty("--primary", value); // معاينة فورية
  };

  // Save Settings
  const handleSave = async () => {
    setError("");
    setSaved(false);

    if (!form.gymName.trim()) {
      setError("اكتب اسم الجيم");
      return;
    }
    const days = Number(form.subscriptionReminderDays);
    if (!Number.isInteger(days) || days < 1 || days > 60) {
      setError("أيام التنبيه لازم تكون رقم من ١ إلى ٦٠");
      return;
    }

    if (!isUrl(form.facebookUrl) || !isUrl(form.instagramUrl)) {
      setError("لينكات السوشيال لازم تبدأ بـ https://");
      return;
    }

    try {
      setSaving(true);
      await SettingServices.updateSettings({
        ...form,
        gymName: form.gymName.trim(),
        gymAddress: form.gymAddress.trim(),
        gymPhone: form.gymPhone.trim(),
        subscriptionReminderDays: days,
        gymAbout: form.gymAbout.trim(),
        workingHours: form.workingHours.trim(),
        whatsAppNumber: form.whatsAppNumber.trim(),
        facebookUrl: form.facebookUrl.trim(),
        instagramUrl: form.instagramUrl.trim(),
      });
      setSettings({
        ...settingsRef.current,
        ...form,
        subscriptionReminderDays: days,
      });
      showSaved();
    } catch (err) {
      console.error(err);
      setError("حدث خطأ أثناء الحفظ");
    } finally {
      setSaving(false);
    }
  };

  // Upload Logo (بيترفع فور اختيار الصورة زي ما كان)
  const handleLogoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!["image/png", "image/jpeg"].includes(file.type)) {
      setError("الصورة لازم تكون PNG أو JPG");
      e.target.value = "";
      return;
    }
    if (file.size > MAX_LOGO_SIZE) {
      setError("حجم الصورة أكبر من ٢ ميجا");
      e.target.value = "";
      return;
    }

    setError("");
    try {
      setUploading(true);
      const result = await SettingServices.uploadLogo(file);
      setSettings({ ...settingsRef.current, logoUrl: result.logoUrl });
      showSaved();
    } catch (err) {
      console.error(err);
      setError("فشل رفع الصورة");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  if (loading) return <p>جاري التحميل...</p>;

  const logo = settings.logoUrl;
  const previewName = form.gymName.trim() || "اسم الجيم";
  const previewSub =
    [form.gymAddress.trim(), form.gymPhone.trim()]
      .filter(Boolean)
      .join(" — ") || "العنوان — التليفون";
  const isPreset = presetColors.some(
    (c) => c.value.toLowerCase() === form.primaryColor.toLowerCase(),
  );

  return (
    <div>
      <PageTitle
        title="إعدادات الجيم"
        desc="أي تغيير هنا يظهر فورًا في الهيدر وصفحة الدخول والتقارير"
      />

      <div className="settingsGrid">
        {/* ---------- الفورم ---------- */}
        <div className="stCard">
          <h3>بيانات الجيم</h3>

          <div className="stField">
            <label htmlFor="gymName">اسم الجيم</label>
            <input
              id="gymName"
              type="text"
              placeholder="اكتب اسم الجيم"
              value={form.gymName}
              onChange={(e) => update("gymName", e.target.value)}
            />
          </div>

          <div className="stField">
            <label>الشعار</label>
            <div className="logoRow">
              <div className={`logoBox ${logo ? "filled" : ""}`}>
                {logo ? (
                  <img src={assetUrl(logo)} alt="شعار الجيم" />
                ) : (
                  <span>معاينة</span>
                )}
              </div>
              <div>
                <button
                  type="button"
                  className="outlineBtn"
                  disabled={uploading}
                  onClick={() => fileRef.current?.click()}
                >
                  {uploading ? "جاري الرفع..." : "رفع صورة"}
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/png,image/jpeg"
                  hidden
                  onChange={handleLogoUpload}
                />
                <p className="hint">PNG أو JPG — حتى ٢ ميجا</p>
              </div>
            </div>
          </div>

          <div className="stField">
            <label htmlFor="gymAddress">العنوان</label>
            <input
              id="gymAddress"
              type="text"
              placeholder="المحافظة، المدينة، الشارع"
              value={form.gymAddress}
              onChange={(e) => update("gymAddress", e.target.value)}
            />
          </div>

          <div className="stField">
            <label htmlFor="gymPhone">رقم التليفون</label>
            <input
              id="gymPhone"
              type="tel"
              inputMode="tel"
              dir="ltr"
              className="ltrInput"
              placeholder="01XXXXXXXXX"
              value={form.gymPhone}
              onChange={(e) => update("gymPhone", e.target.value)}
            />
          </div>

          <hr />

          <h3>إعدادات إضافية</h3>

          <div className="stField narrow">
            <label htmlFor="reminderDays">
              تنبيه قبل انتهاء الاشتراك (أيام)
            </label>
            <input
              id="reminderDays"
              type="number"
              min={1}
              max={60}
              value={form.subscriptionReminderDays}
              onChange={(e) =>
                update("subscriptionReminderDays", Number(e.target.value))
              }
            />
          </div>

          <div className="stField">
            <label>اللون الأساسي</label>
            <div className="colors">
              {presetColors.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  aria-label={c.name}
                  aria-pressed={
                    form.primaryColor.toLowerCase() === c.value.toLowerCase()
                  }
                  className={`swatch ${
                    form.primaryColor.toLowerCase() === c.value.toLowerCase()
                      ? "selected"
                      : ""
                  }`}
                  style={{ backgroundColor: c.value }}
                  onClick={() => pickColor(c.value)}
                />
              ))}

              {/* لون مخصص (نفس input الـ color اللي كان عندك) */}
              <label
                className={`swatch custom ${!isPreset ? "selected" : ""}`}
                style={
                  !isPreset ? { background: form.primaryColor } : undefined
                }
                title="لون مخصص"
              >
                <input
                  type="color"
                  value={form.primaryColor}
                  onChange={(e) => pickColor(e.target.value)}
                />
              </label>
            </div>
          </div>

          <hr />

          <div className="stSectionHead">
            <h3>الصفحة العامة للجيم</h3>
            <a href="/gym" target="_blank" rel="noreferrer" className="stLink">
              فتح الصفحة <ExternalLink size={14} />
            </a>
          </div>
          <p className="hint stSectionHint">
            الصفحة دي بتظهر للزوار من غير تسجيل دخول: الباقات والأسعار والكباتن
            وبيانات التواصل. شاركها على السوشيال.
          </p>

          <div className="stField">
            <label htmlFor="gymAbout">نبذة عن الجيم</label>
            <textarea
              id="gymAbout"
              rows={3}
              maxLength={500}
              placeholder="مثلاً: جيم مجهز بأحدث الأجهزة، كباتن معتمدين، وأجواء تشجعك تكمل."
              value={form.gymAbout}
              onChange={(e) => update("gymAbout", e.target.value)}
            />
          </div>

          <div className="stField">
            <label htmlFor="workingHours">مواعيد العمل</label>
            <input
              id="workingHours"
              type="text"
              placeholder="يوميًا من ٨ الصبح لـ ١٢ بالليل — الجمعة إجازة"
              value={form.workingHours}
              onChange={(e) => update("workingHours", e.target.value)}
            />
          </div>

          <div className="stField">
            <label htmlFor="whatsAppNumber">رقم واتساب الاشتراكات</label>
            <input
              id="whatsAppNumber"
              type="tel"
              inputMode="tel"
              dir="ltr"
              className="ltrInput"
              placeholder="لو فاضي هيستخدم رقم التليفون"
              value={form.whatsAppNumber}
              onChange={(e) => update("whatsAppNumber", e.target.value)}
            />
          </div>

          <div className="stField">
            <label htmlFor="facebookUrl">لينك فيسبوك</label>
            <input
              id="facebookUrl"
              type="url"
              dir="ltr"
              className="ltrInput"
              placeholder="https://facebook.com/..."
              value={form.facebookUrl}
              onChange={(e) => update("facebookUrl", e.target.value)}
            />
          </div>

          <div className="stField">
            <label htmlFor="instagramUrl">لينك إنستجرام</label>
            <input
              id="instagramUrl"
              type="url"
              dir="ltr"
              className="ltrInput"
              placeholder="https://instagram.com/..."
              value={form.instagramUrl}
              onChange={(e) => update("instagramUrl", e.target.value)}
            />
          </div>

          <GymScheduleSettings />
          <HolidaysSettingsCard />
          <ShiftSettingsCard />
          <MembershipSettingsCard />
          <div className="saveRow">
            <button
              type="button"
              className="saveBtn"
              onClick={handleSave}
              disabled={saving}
            >
              {saving ? "جاري الحفظ..." : "حفظ الإعدادات"}
            </button>
            {saved && (
              <span className="msg success" role="status">
                <Check size={16} /> تم حفظ الإعدادات
              </span>
            )}
            {error && (
              <span className="msg danger" role="alert">
                <AlertCircle size={16} /> {error}
              </span>
            )}
          </div>
        </div>

        {/* ---------- المعاينة ---------- */}
        <aside className="stCard previewCard">
          <h3>معاينة</h3>
          <div className="previewBox">
            <div className={`previewLogo ${logo ? "filled" : ""}`}>
              {logo ? <img src={assetUrl(logo)} alt="" /> : <span>الشعار</span>}
            </div>
            <div>
              <div className="previewName">{previewName}</div>
              <div className="previewSub">{previewSub}</div>
            </div>
          </div>
          <p className="hint">
            هكذا يظهر اسم الجيم والشعار في القائمة الجانبية وصفحة الدخول
            والتقارير المطبوعة.
          </p>
        </aside>
      </div>
    </div>
  );
};

export default Settings;
