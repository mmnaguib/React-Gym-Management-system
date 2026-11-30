import { FormEvent, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { CalendarOff, Plus, Trash2 } from "lucide-react";
import HolidayServices, {
  Holiday,
  HolidayType,
  holidayTypeLabel,
} from "../services/HolidayServices";
import { canEdit } from "../utils/Auth";
import { todayIso } from "../utils/reportUtils";
import "../assets/css/shifts.css";
import "../assets/css/captain.css";

const dayNamesAr = [
  "الأحد",
  "الاثنين",
  "الثلاثاء",
  "الأربعاء",
  "الخميس",
  "الجمعة",
  "السبت",
];
// ترتيب الأسبوع في مصر: السبت الأول
const WEEK_ORDER = [6, 0, 1, 2, 3, 4, 5];

const fmt = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("ar-EG", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

const errMsg = (e: any, fallback: string) =>
  e?.response?.data?.message ?? fallback;

/** الإجازة الأسبوعية الثابتة (الجمعة افتراضيًا) + الإجازات الرسمية والأخرى */
const HolidaysSettingsCard = () => {
  const editable = canEdit("Settings");
  const [weekly, setWeekly] = useState<number[]>([5]);
  const [savedWeekly, setSavedWeekly] = useState<number[]>([5]);
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingWeekly, setSavingWeekly] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const [type, setType] = useState<HolidayType>("Official");
  const [from, setFrom] = useState(todayIso());
  const [to, setTo] = useState(todayIso());

  const apply = (d: { weeklyOffDays: number[]; holidays: Holiday[] }) => {
    setWeekly(d.weeklyOffDays);
    setSavedWeekly(d.weeklyOffDays);
    setHolidays(d.holidays);
  };

  useEffect(() => {
    HolidayServices.get()
      .then(apply)
      .catch(() => toast.error("تعذر تحميل الإجازات"))
      .finally(() => setLoading(false));
  }, []);

  const toggleDay = (d: number) =>
    setWeekly((w) => (w.includes(d) ? w.filter((x) => x !== d) : [...w, d]));

  const weeklyChanged =
    [...weekly].sort().join(",") !== [...savedWeekly].sort().join(",");

  const saveWeekly = async () => {
    if (weekly.length >= 7)
      return toast.error("مينفعش كل أيام الأسبوع تبقى إجازة");
    setSavingWeekly(true);
    try {
      apply(await HolidayServices.updateWeekly(weekly));
      toast.success("تم حفظ الإجازة الأسبوعية");
    } catch (e) {
      toast.error(errMsg(e, "تعذر الحفظ"));
    } finally {
      setSavingWeekly(false);
    }
  };

  const openModal = () => {
    setName("");
    setType("Official");
    setFrom(todayIso());
    setTo(todayIso());
    setShowModal(true);
  };

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return toast.error("اكتب اسم الإجازة");
    if (!from) return toast.error("اختار تاريخ الإجازة");
    if (to && to < from) return toast.error("تاريخ النهاية قبل البداية");
    setSaving(true);
    try {
      apply(
        await HolidayServices.add({
          from,
          to: to || from,
          name: name.trim(),
          type,
        }),
      );
      toast.success("تمت إضافة الإجازة");
      setShowModal(false);
    } catch (err) {
      toast.error(errMsg(err, "تعذر إضافة الإجازة"));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (h: Holiday) => {
    if (!window.confirm(`متأكد من حذف إجازة "${h.name}"؟`)) return;
    try {
      apply(await HolidayServices.remove(h.id));
      toast.success("تم حذف الإجازة");
    } catch (err) {
      toast.error(errMsg(err, "تعذر الحذف"));
    }
  };

  const today = todayIso();
  const upcoming = holidays.filter((h) => h.to >= today);
  const past = holidays.filter((h) => h.to < today);

  return (
    <div className="shSettings">
      <hr />
      <h3>
        <CalendarOff size={18} /> الإجازات
      </h3>

      {loading ? (
        <p className="shHint">جاري التحميل...</p>
      ) : (
        <>
          <div className="rfField">
            <label>الإجازة الأسبوعية الثابتة</label>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {WEEK_ORDER.map((d) => {
                const on = weekly.includes(d);
                return (
                  <button
                    key={d}
                    type="button"
                    disabled={!editable}
                    aria-pressed={on}
                    onClick={() => toggleDay(d)}
                    className={`capPill ${on ? "warn" : ""}`}
                    style={{
                      cursor: editable ? "pointer" : "default",
                      border: on
                        ? "1px solid var(--warn, #f59e0b)"
                        : "1px solid var(--border, #ddd)",
                      padding: "6px 14px",
                      background: on ? undefined : "transparent",
                    }}
                  >
                    {dayNamesAr[d]}
                  </button>
                );
              })}
            </div>
          </div>
          <p className="shHint">
            في أيام الإجازة الحضور بيتقفل، ومش بتتحسب غياب في تقرير الغياب
            ومتابعة الغايبين، ومتوسط الحضور بيتحسب على أيام الشغل بس.
          </p>
          {editable && weeklyChanged && (
            <button
              type="button"
              className="outlineBtn"
              onClick={saveWeekly}
              disabled={savingWeekly}
            >
              {savingWeekly ? "جاري الحفظ..." : "حفظ الإجازة الأسبوعية"}
            </button>
          )}

          <div
            className="capHeader"
            style={{ marginTop: 18, marginBottom: 10 }}
          >
            <div>
              <strong>الإجازات الرسمية والأخرى</strong>
              <p className="capSub" style={{ margin: "4px 0 0" }}>
                زي الأعياد أو أيام الصيانة — يوم واحد أو فترة.
              </p>
            </div>
            {editable && (
              <button type="button" className="capAddBtn" onClick={openModal}>
                <Plus size={18} />
                إضافة إجازة
              </button>
            )}
          </div>

          {holidays.length === 0 ? (
            <p className="capEmpty">مفيش إجازات متسجلة.</p>
          ) : (
            <div className="capTableWrap">
              <table className="capTable">
                <thead>
                  <tr>
                    <th>الإجازة</th>
                    <th>النوع</th>
                    <th>من</th>
                    <th>إلى</th>
                    <th>الأيام</th>
                    {editable && <th></th>}
                  </tr>
                </thead>
                <tbody>
                  {[...upcoming, ...past].map((h) => {
                    const isPast = h.to < today;
                    return (
                      <tr key={h.id} style={isPast ? { opacity: 0.55 } : undefined}>
                        <td className="capTableName">{h.name}</td>
                        <td>
                          <span
                            className={`capPill ${h.type === "Official" ? "ok" : "warn"}`}
                          >
                            {holidayTypeLabel[h.type] ?? h.type}
                          </span>
                        </td>
                        <td className="capTableMuted">{fmt(h.from)}</td>
                        <td className="capTableMuted">{fmt(h.to)}</td>
                        <td className="capTableMuted">
                          {h.days.toLocaleString("ar-EG")}
                        </td>
                        {editable && (
                          <td>
                            <button
                              type="button"
                              className="capIconBtn danger"
                              aria-label="حذف"
                              onClick={() => handleDelete(h)}
                            >
                              <Trash2 size={16} />
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {showModal && (
        <div className="capModalOverlay" onClick={() => setShowModal(false)}>
          <form
            className="capModal"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleAdd}
          >
            <div className="capModalHeader">
              <h3>إضافة إجازة</h3>
            </div>

            <div className="machFormBody">
              <label className="machLabel">
                اسم الإجازة
                <input
                  type="text"
                  maxLength={100}
                  placeholder="مثلاً: عيد الفطر"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoFocus
                />
              </label>

              <label className="machLabel">
                النوع
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as HolidayType)}
                >
                  <option value="Official">إجازة رسمية</option>
                  <option value="Other">إجازة أخرى</option>
                </select>
              </label>

              <div className="machRow2">
                <label className="machLabel">
                  من
                  <input
                    type="date"
                    value={from}
                    onChange={(e) => {
                      setFrom(e.target.value);
                      if (!to || to < e.target.value) setTo(e.target.value);
                    }}
                  />
                </label>
                <label className="machLabel">
                  إلى
                  <input
                    type="date"
                    value={to}
                    min={from}
                    onChange={(e) => setTo(e.target.value)}
                  />
                </label>
              </div>
              <p className="gsHint">لو الإجازة يوم واحد خلّي "من" و"إلى" نفس اليوم.</p>
            </div>

            <div className="capSaveRow">
              <button
                type="button"
                className="capSaveBtn"
                onClick={() => setShowModal(false)}
              >
                إلغاء
              </button>
              <button type="submit" className="capPublishBtn" disabled={saving}>
                {saving ? "جاري الحفظ..." : "حفظ"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default HolidaysSettingsCard;
