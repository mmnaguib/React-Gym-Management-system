import { useEffect, useMemo, useState } from "react";
import AttendanceServices from "../services/AttendanceServices";
import TraineeServices from "../services/TraineeServices";
import { TraineeMatch } from "../utils/AttendanceUtils";
import MemberAvatar from "./MemberAvatar";

interface Props {
  onChecked: () => void;
}

const ManualCheckin = ({ onChecked }: Props) => {
  const [search, setSearch] = useState("");
  const [matches, setMatches] = useState<TraineeMatch[]>([]);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [error, setError] = useState("");

  // بحث متأخر شوية عشان ما نبعتش طلب مع كل حرف
  useEffect(() => {
    const q = search.trim();
    if (!q) {
      setMatches([]);
      return;
    }
    const timer = setTimeout(() => {
      TraineeServices.searchTrainees(q)
        .then(setMatches)
        .catch(() => setMatches([]));
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const checkIn = async (t: TraineeMatch) => {
    setError("");
    setSavingId(t.id);
    try {
      await AttendanceServices.manualCheckIn(t.id);
      setMatches((m) => m.filter((x) => x.id !== t.id));
      onChecked();
    } catch (err: any) {
      const data = err?.response?.data.message;
      setError(
        typeof data === "string" && data
          ? data
          : data?.message ?? "تعذر تسجيل الحضور",
      );
    } finally {
      setSavingId(null);
    }
  };

  const list = useMemo(() => matches.slice(0, 6), [matches]);

  return (
    <div className="attCard">
      <h3>تسجيل يدوي</h3>

      <input
        type="text"
        className="manualSearch"
        placeholder="ابحث بالاسم أو رقم التليفون"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {error && (
        <div className="attAlert" role="alert">
          {error}
        </div>
      )}

      {search.trim() && list.length === 0 && (
        <p className="attHint">لا توجد نتائج</p>
      )}

      <ul className="manualList">
        {list.map((t) => (
          <li key={t.id}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <MemberAvatar name={t.firstName} photoUrl={t.photoUrl} size={40} />
              <div>
              <div className="manualName">
                {t.firstName} {t.lastName}
              </div>
              {t.phone && <div className="manualPhone">{t.phone}</div>}
              </div>
            </div>
            <button
              type="button"
              className="manualBtn"
              disabled={savingId === t.id}
              onClick={() => checkIn(t)}
            >
              {savingId === t.id ? "جاري التسجيل..." : "تسجيل حضور"}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default ManualCheckin;
