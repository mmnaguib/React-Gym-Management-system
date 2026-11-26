import { FormEvent, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { Plus, Trash2 } from "lucide-react";
import GymScheduleServices, {
  ScheduleSlot,
} from "../services/GymScheduleServices";
import "../assets/css/captain.css";
// import "../assets/css/gymSchedule.css";

const dayNamesAr = [
  "الأحد",
  "الاثنين",
  "الثلاثاء",
  "الأربعاء",
  "الخميس",
  "الجمعة",
  "السبت",
];

// ترتيب أيام الأسبوع في مصر: السبت الأول
const WEEK_ORDER = [6, 0, 1, 2, 3, 4, 5];
const weekPos = (d: number) => WEEK_ORDER.indexOf(d);

const genderLabel = (g: number) => (g === 1 ? "بنات" : "شباب");

const formatTime = (t: string) => {
  const [h, m] = t.split(":");
  const hour = Number(h);
  const period = hour >= 12 ? "م" : "ص";
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12}:${m} ${period}`;
};

const GymScheduleSettings = () => {
  const [slots, setSlots] = useState<ScheduleSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);

  const [dayOfWeek, setDayOfWeek] = useState(6); // السبت افتراضيًا
  const [gender, setGender] = useState(1);
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("17:00");

  const load = () => {
    setLoading(true);
    GymScheduleServices.getAll()
      .then((list) =>
        setSlots(
          [...list].sort(
            (a, b) =>
              weekPos(a.dayOfWeek) - weekPos(b.dayOfWeek) ||
              a.gender - b.gender ||
              a.startTime.localeCompare(b.startTime),
          ),
        ),
      )
      .catch(() => toast.error("تعذر تحميل جدول المواعيد"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (startTime === endTime)
      return toast.error("وقت البداية والنهاية لازم يكونوا مختلفين");
    setSaving(true);
    try {
      await GymScheduleServices.add({
        dayOfWeek,
        gender,
        startTime: `${startTime}:00`,
        endTime: `${endTime}:00`,
      });
      toast.success("تمت إضافة الموعد");
      setShowModal(false);
      load();
    } catch {
      toast.error("تعذر إضافة الموعد");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("متأكد من حذف الموعد ده؟")) return;
    try {
      await GymScheduleServices.remove(id);
      toast.success("تم الحذف");
      load();
    } catch {
      toast.error("تعذر الحذف");
    }
  };

  return (
    <div className="capCard" style={{ marginTop: 20 }}>
      <div className="capHeader" style={{ marginBottom: 14 }}>
        <div>
          <h3 style={{ margin: 0 }}>مواعيد الرجال والبنات</h3>
          <p className="capSub" style={{ margin: "4px 0 0" }}>
            لو الجدول فاضي لجنس معيّن، مفيش أي قيد عليه. لو فيه مواعيد، التسجيل
            بيتقفل تلقائيًا خارجها.
          </p>
        </div>
        <button
          type="button"
          className="capAddBtn"
          onClick={() => setShowModal(true)}
        >
          <Plus size={18} />
          إضافة موعد
        </button>
      </div>

      {loading ? (
        <p className="capEmpty">جاري التحميل...</p>
      ) : slots.length === 0 ? (
        <p className="capEmpty">
          مفيش مواعيد متحددة — الحضور مفتوح للجميع في أي وقت.
        </p>
      ) : (
        <div className="capTableWrap">
          <table className="capTable">
            <thead>
              <tr>
                <th>اليوم</th>
                <th>الفئة</th>
                <th>من</th>
                <th>إلى</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {slots.map((s) => (
                <tr key={s.id}>
                  <td className="capTableName">
                    {dayNamesAr[s.dayOfWeek] ?? "—"}
                  </td>
                  <td>
                    <span
                      className={`capPill ${s.gender === 1 ? "warn" : "ok"}`}
                    >
                      {genderLabel(s.gender)}
                    </span>
                  </td>
                  <td className="capTableMuted">{formatTime(s.startTime)}</td>
                  <td className="capTableMuted">{formatTime(s.endTime)}</td>
                  <td>
                    <button
                      type="button"
                      className="capIconBtn danger"
                      onClick={() => handleDelete(s.id)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <div className="capModalOverlay" onClick={() => setShowModal(false)}>
          <form
            className="capModal"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleAdd}
          >
            <div className="capModalHeader">
              <h3>إضافة موعد</h3>
            </div>

            <div className="machFormBody">
              <label className="machLabel">
                اليوم
                <select
                  value={dayOfWeek}
                  onChange={(e) => setDayOfWeek(Number(e.target.value))}
                >
                  {WEEK_ORDER.map((i) => (
                    <option key={i} value={i}>
                      {dayNamesAr[i]}
                    </option>
                  ))}
                </select>
              </label>

              <label className="machLabel">
                الفئة
                <select
                  value={gender}
                  onChange={(e) => setGender(Number(e.target.value))}
                >
                  <option value={1}>بنات</option>
                  <option value={0}>شباب</option>
                </select>
              </label>

              <div className="machRow2">
                <label className="machLabel">
                  من الساعة
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                  />
                </label>
                <label className="machLabel">
                  إلى الساعة
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                  />
                </label>
              </div>
              <p className="gsHint">
                لو الموعد بيعدي نص الليل (زي 6 مساءً لحد 1 صباحًا)، اكتب "إلى"
                أصغر من "من" عادي — النظام بيفهمها صح.
              </p>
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

export default GymScheduleSettings;
