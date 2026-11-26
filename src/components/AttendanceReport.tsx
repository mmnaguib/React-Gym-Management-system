import { useEffect, useState } from "react";
import RevenueBarChart from "./RevenueBarChart";
import PaymentMethodBreakdown from "./PaymentMethodBreakdown";
import ReportServices from "../services/ReportServices";
import { num } from "../utils/reportUtils";

interface Props {
  from: string;
  to: string;
}

interface AttendanceReportData {
  totalAttendance: number;
  dailyAverage: number;
  bestDay: { label: string; amount: number } | null;
  points: { label: string; amount: number }[];
  byMethod: { method: string; amount: number; percent: number }[];
}

const AttendanceReport = ({ from, to }: Props) => {
  const [data, setData] = useState<AttendanceReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    ReportServices.getAttendance(from, to)
      .then((res) => active && setData(res))
      .catch(() => active && setError("تعذر تحميل تقرير الحضور"))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [from, to]);

  if (loading) return <div className="repCard">جاري التحميل...</div>;
  if (error || !data)
    return <div className="repAlert">{error || "لا توجد بيانات"}</div>;

  return (
    <>
      <div className="repStats">
        <div className="repCard">
          <span className="repLabel">إجمالي الحضور</span>
          <div className="repValue">{num(data.totalAttendance)}</div>
        </div>
        <div className="repCard">
          <span className="repLabel">متوسط يومي</span>
          <div className="repValue">{num(Math.round(data.dailyAverage))}</div>
        </div>
        {data.bestDay && (
          <div className="repCard">
            <span className="repLabel">أعلى يوم</span>
            <div className="repValue">
              {data.bestDay.label} — {num(data.bestDay.amount)}
            </div>
          </div>
        )}
      </div>

      <div className="repGrid">
        <PaymentMethodBreakdown items={data.byMethod} />
        <RevenueBarChart points={data.points} />
      </div>
    </>
  );
};

export default AttendanceReport;
