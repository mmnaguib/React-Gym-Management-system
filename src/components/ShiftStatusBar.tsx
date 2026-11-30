import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Wallet, AlertTriangle } from "lucide-react";
import ShiftServices, { CurrentShiftResponse } from "../services/ShiftServices";
import { money } from "../utils/revenueUtils";
import {
  SHIFT_CHANGED_EVENT,
  SHIFT_REQUIRED_EVENT,
  durationText,
  shiftTime,
} from "../utils/shiftUtils";
import "../assets/css/shifts.css";
import { countText, OPERATIONS } from "../utils/arabic";

interface Props {
  // يتغير بعد أي عملية عشان الأرقام تتحدث
  refreshKey?: number;
}

/** شريط صغير فوق صفحة المدفوعات: حالة وردية الموظف الحالي */
const ShiftStatusBar = ({ refreshKey }: Props) => {
  const [data, setData] = useState<CurrentShiftResponse | null>(null);

  const [tick, setTick] = useState(0);

  useEffect(() => {
    ShiftServices.getCurrent()
      .then(setData)
      .catch(() => setData(null));
  }, [refreshKey, tick]);

  // يتحدث لما وردية تتفتح/تتقفل من أي مكان
  useEffect(() => {
    const bump = () => setTick((t) => t + 1);
    window.addEventListener(SHIFT_CHANGED_EVENT, bump);
    return () => window.removeEventListener(SHIFT_CHANGED_EVENT, bump);
  }, []);

  if (!data) return null;

  if (!data.shift) {
    return (
      <div className="shBar warn">
        <AlertTriangle size={18} />
        <span>
          مفيش وردية مفتوحة باسمك — العمليات اللي هتسجلها مش هتتحسب على أي
          درج.
          {data.unassignedToday > 0 &&
            ` (${countText(data.unassignedToday, OPERATIONS)} النهاردة من غير وردية)`}
        </span>
        <button
          type="button"
          className="shBarBtn"
          onClick={() => window.dispatchEvent(new CustomEvent(SHIFT_REQUIRED_EVENT))}
        >
          افتح وردية
        </button>
      </div>
    );
  }

  const s = data.shift;
  const sum = data.summary;
  return (
    <div className="shBar ok">
      <Wallet size={18} />
      <span>
        ورديتك مفتوحة من <strong>{shiftTime(s.openedAt)}</strong> (
        {durationText(s.openedAt)}) — إيراد الوردية{" "}
        <strong>{money(sum?.totalRevenue ?? 0)}</strong> · الكاش المتوقع في
        الدرج <strong>{money(sum?.expectedCash ?? 0)}</strong>
        {data.autoCloseAt && (
          <> · بتتقفل تلقائي {shiftTime(data.autoCloseAt)}</>
        )}
      </span>
      <Link to="/shifts" className="shBarBtn">
        قفل الوردية
      </Link>
    </div>
  );
};

export default ShiftStatusBar;
