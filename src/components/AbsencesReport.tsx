import { useEffect, useState } from "react";
import ReportServices from "../services/ReportServices";
import { num } from "../utils/reportUtils";
import { ExportSheet } from "../utils/exportUtils";

interface Props {
  from: string;
  to: string;
  onExportData?: (sheets: ExportSheet[]) => void;
}

interface AbsenceRow {
  traineeId: number;
  traineeName: string;
  phone: string | null;
  absentDays: number;
  lastAttendance: string | null;
}

const formatDate = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("ar-EG", {
        day: "numeric",
        month: "long",
      })
    : "لا يوجد";

const AbsencesReport = ({ from, to, onExportData }: Props) => {
  const [rows, setRows] = useState<AbsenceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    ReportServices.getAbsences(from, to)
      .then((res) => active && setRows(res))
      .catch(() => active && setError("تعذر تحميل تقرير الغياب"))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [from, to]);

  useEffect(() => {
    if (loading || error || !onExportData) return;
    onExportData([
      {
        name: "الغياب",
        columns: ["العميل", "التليفون", "أيام الغياب", "آخر حضور"],
        rows: rows.map((r) => [
          r.traineeName,
          r.phone || "",
          r.absentDays,
          r.lastAttendance ? formatDate(r.lastAttendance) : "لا يوجد",
        ]),
      },
    ]);
  }, [rows, loading, error, onExportData]);

  if (loading) return <div className="repCard">جاري التحميل...</div>;
  if (error) return <div className="repAlert">{error}</div>;

  return (
    <div className="repCard">
      <h3>الأكثر غيابًا في الفترة المحددة</h3>
      <p className="repHint">
        أيام الإجازة الأسبوعية والإجازات الرسمية وأيام التجميد مش بتتحسب غياب،
        والأيام اللي لسه ما جاتش كمان.
      </p>
      {rows.length === 0 ? (
        <p className="repHint">لا يوجد غياب مسجّل في هذه الفترة</p>
      ) : (
        <div className="repTableWrap">
          <table className="repTable">
            <thead>
              <tr>
                <th>العميل</th>
                <th>التليفون</th>
                <th>أيام الغياب</th>
                <th>آخر حضور</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.traineeId}>
                  <td className="repName">{r.traineeName}</td>
                  <td>{r.phone || "—"}</td>
                  <td className="repDanger">{num(r.absentDays)}</td>
                  <td>{formatDate(r.lastAttendance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default AbsencesReport;
