import { useEffect, useState } from "react";
import RevenueBarChart from "./RevenueBarChart";
import PaymentMethodBreakdown from "./PaymentMethodBreakdown";
import ReportServices from "../services/ReportServices";
import { num } from "../utils/reportUtils";
import { ExportSheet } from "../utils/exportUtils";
import { countText, DAYS } from "../utils/arabic";

interface Props {
  from: string;
  to: string;
  onExportData?: (sheets: ExportSheet[]) => void;
}

interface AttendanceReportData {
  totalAttendance: number;
  dailyAverage: number;
  openDays: number;
  bestDay: { label: string; amount: number } | null;
  points: { label: string; amount: number; isHoliday?: boolean }[];
  byMethod: { method: string; amount: number; percent: number }[];
}

const AttendanceReport = ({ from, to, onExportData }: Props) => {
  const [data, setData] = useState<AttendanceReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    ReportServices.getAttendance(from, to)
      .then((res) => active && setData(res))
      .catch(() => active && setError("تعذر تحميل تقرير الحضور"))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [from, to]);

  useEffect(() => {
    if (!data || !onExportData) return;
    onExportData([
      {
        name: "ملخص",
        columns: ["البند", "القيمة"],
        rows: [
          ["إجمالي الحضور", data.totalAttendance],
          ["أيام الشغل في الفترة", data.openDays],
          ["متوسط يومي", data.dailyAverage],
          ["أعلى يوم", data.bestDay ? `${data.bestDay.label} (${data.bestDay.amount})` : "—"],
        ],
      },
      {
        name: "الحضور اليومي",
        columns: ["اليوم", "عدد الحضور", "ملاحظة"],
        rows: data.points.map((p) => [p.label, p.amount, p.isHoliday ? "يوم إجازة" : ""]),
      },
      {
        name: "طريقة التسجيل",
        columns: ["الطريقة", "العدد", "النسبة %"],
        rows: data.byMethod.map((m) => [m.method, m.amount, m.percent]),
      },
    ]);
  }, [data, onExportData]);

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
          <div className="repValue">{num(data.dailyAverage)}</div>
          <span className="repHint">على {countText(data.openDays ?? 0, DAYS)} شغل (من غير الإجازات)</span>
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
        <PaymentMethodBreakdown items={data.byMethod} title="طريقة تسجيل الحضور" unit="" />
        <RevenueBarChart points={data.points} title="الحضور اليومي" />
      </div>
    </>
  );
};

export default AttendanceReport;
