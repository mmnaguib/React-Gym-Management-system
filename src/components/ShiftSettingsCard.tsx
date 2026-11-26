import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { Wallet } from "lucide-react";
import ShiftServices, { ShiftSettingsDto } from "../services/ShiftServices";
import { canEdit } from "../utils/Auth";
import { autoCloseText } from "../utils/shiftUtils";
import "../assets/css/shifts.css";

/** إعدادات الورديات: لازم وردية مفتوحة؟ + القفل التلقائي (بعد ساعات / في وقت ثابت / مقفول) */
const ShiftSettingsCard = () => {
  const [form, setForm] = useState<ShiftSettingsDto | null>(null);
  const [saving, setSaving] = useState(false);
  const editable = canEdit("Settings");

  useEffect(() => {
    ShiftServices.getSettings()
      .then(setForm)
      .catch(() => setForm(null));
  }, []);

  if (!form) return null;

  const update = <K extends keyof ShiftSettingsDto>(k: K, v: ShiftSettingsDto[K]) =>
    setForm((f) => (f ? { ...f, [k]: v } : f));

  const save = async () => {
    setSaving(true);
    try {
      await ShiftServices.updateSettings(form);
      toast.success("تم حفظ إعدادات الورديات");
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? "تعذر حفظ الإعدادات");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="shSettings">
      <hr />
      <h3>
        <Wallet size={18} /> الورديات والخزنة
      </h3>

      <label className="rfCheck">
        <input
          type="checkbox"
          checked={form.requireOpen}
          disabled={!editable}
          onChange={(e) => update("requireOpen", e.target.checked)}
        />
        <span>
          لازم وردية مفتوحة لتسجيل أي فلوس
          <small>
            أي دفعة أو بيعة أو مرتجع من غير وردية هيترفض، ويظهر للموظف شباك
            "افتح ورديتك".
          </small>
        </span>
      </label>

      <div className="rfField">
        <label>القفل التلقائي للوردية</label>
        <div className="shSeg">
          <button
            type="button"
            className={form.autoCloseMode === "hours" ? "active" : ""}
            disabled={!editable}
            onClick={() => update("autoCloseMode", "hours")}
          >
            بعد عدد ساعات
          </button>
          <button
            type="button"
            className={form.autoCloseMode === "time" ? "active" : ""}
            disabled={!editable}
            onClick={() => update("autoCloseMode", "time")}
          >
            في ساعة ثابتة
          </button>
          <button
            type="button"
            className={form.autoCloseMode === "off" ? "active" : ""}
            disabled={!editable}
            onClick={() => update("autoCloseMode", "off")}
          >
            مقفول
          </button>
        </div>
      </div>

      {form.autoCloseMode === "hours" && (
        <div className="rfField" style={{ maxWidth: 220 }}>
          <label htmlFor="shHours">عدد الساعات</label>
          <input
            id="shHours"
            type="number"
            min={1}
            max={48}
            disabled={!editable}
            value={form.autoCloseHours}
            onChange={(e) =>
              update("autoCloseHours", Math.max(1, Math.min(48, Number(e.target.value) || 1)))
            }
          />
        </div>
      )}
      {form.autoCloseMode === "time" && (
        <div className="rfField" style={{ maxWidth: 220 }}>
          <label htmlFor="shTime">الساعة</label>
          <input
            id="shTime"
            type="time"
            disabled={!editable}
            value={form.autoCloseTime}
            onChange={(e) => update("autoCloseTime", e.target.value)}
          />
        </div>
      )}

      <p className="shHint">
        الحالي: {autoCloseText(form)}. الوردية اللي بتتقفل تلقائي الكاش بتاعها
        ما بيتعدّش، فبتظهر "ما اتعدّتش" لحد ما الموظف أو المدير يكتب العدّ —
        أو تلقائي من رصيد البداية لما الوردية اللي بعدها تتفتح.
        {form.autoCloseMode === "time" &&
          " اختار ساعة بعد قفل الجيم (مثلًا ٣ الفجر)."}
      </p>

      {editable && (
        <button
          type="button"
          className="outlineBtn"
          onClick={save}
          disabled={saving}
        >
          {saving ? "جاري الحفظ..." : "حفظ إعدادات الورديات"}
        </button>
      )}
    </div>
  );
};

export default ShiftSettingsCard;
