import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { UserCheck } from "lucide-react";
import MembershipServices, { MembershipSettings } from "../services/MembershipServices";
import { canEdit } from "../utils/Auth";
import "../assets/css/memberPhoto.css";
import "../assets/css/shifts.css";

/** إعدادات متابعة الغياب: بعد كام يوم العضو يعتبر غايب + رسالة الواتساب */
const MembershipSettingsCard = () => {
  const [form, setForm] = useState<MembershipSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const editable = canEdit("Settings");

  useEffect(() => {
    MembershipServices.getSettings()
      .then(setForm)
      .catch(() => setForm(null));
  }, []);

  if (!form) return null;

  const save = async () => {
    setSaving(true);
    try {
      await MembershipServices.updateSettings(form);
      toast.success("تم حفظ إعدادات المتابعة");
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? "تعذر الحفظ");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="shSettings mbSettings">
      <hr />
      <h3>
        <UserCheck size={18} /> متابعة الغياب
      </h3>

      <div className="rfField" style={{ maxWidth: 220 }}>
        <label htmlFor="mbDays">العضو يعتبر غايب بعد (يوم)</label>
        <input
          id="mbDays"
          type="number"
          min={2}
          max={60}
          disabled={!editable}
          value={form.absentDays}
          onChange={(e) =>
            setForm({ ...form, absentDays: Math.max(2, Math.min(60, Number(e.target.value) || 2)) })
          }
        />
      </div>

      <div className="rfField">
        <label htmlFor="mbMsg">رسالة الواتساب للغايبين</label>
        <textarea
          id="mbMsg"
          disabled={!editable}
          maxLength={1000}
          value={form.absentMessage}
          onChange={(e) => setForm({ ...form, absentMessage: e.target.value })}
        />
      </div>
      <p className="shHint">
        تقدر تستخدم: {"{name}"} اسم العضو · {"{gym}"} اسم الجيم · {"{days}"} أيام
        الغياب · {"{end}"} نهاية الاشتراك · {"{plan}"} الباقة
      </p>

      {editable && (
        <button type="button" className="outlineBtn" onClick={save} disabled={saving}>
          {saving ? "جاري الحفظ..." : "حفظ إعدادات المتابعة"}
        </button>
      )}
    </div>
  );
};

export default MembershipSettingsCard;
