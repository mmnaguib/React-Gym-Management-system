import { useEffect, useState } from "react";
import RevenueBarChart from "./RevenueBarChart";
import ReportServices from "../services/ReportServices";
import { num } from "../utils/reportUtils";
import { money } from "../utils/revenueUtils";
import { ExportSheet } from "../utils/exportUtils";

interface Props {
  from: string;
  to: string;
  onExportData?: (sheets: ExportSheet[]) => void;
}

interface PlanRow {
  planName: string;
  newCount: number;
  renewedCount: number;
  expiredCount: number;
  revenue: number;
}
interface SubscriptionsReportData {
  newCount: number;
  renewedCount: number;
  expiredCount: number;
  totalValue?: number;
  points: { label: string; amount: number }[];
  byPlan: PlanRow[];
}

const SubscriptionsReport = ({ from, to, onExportData }: Props) => {
  const [data, setData] = useState<SubscriptionsReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    ReportServices.getSubscriptions(from, to)
      .then((res) => active && setData(res))
      .catch(() => active && setError("تعذر تحميل تقرير الاشتراكات"))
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
        columns: ["البند", "العدد"],
        rows: [
          ["اشتراكات جديدة", data.newCount],
          ["اشتراكات مجددة", data.renewedCount],
          ["اشتراكات منتهية", data.expiredCount],
          ["قيمة التعاقدات (ج.م)", data.totalValue ?? 0],
        ],
      },
      {
        name: "حسب الباقة",
        columns: ["الباقة", "جديدة", "مجددة", "منتهية", "قيمة التعاقد"],
        rows: data.byPlan.map((p) => [
          p.planName,
          p.newCount,
          p.renewedCount,
          p.expiredCount ?? 0,
          p.revenue,
        ]),
      },
      {
        name: "حسب اليوم",
        columns: ["اليوم", "اشتراكات بدأت"],
        rows: data.points.map((p) => [p.label, p.amount]),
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
          <span className="repLabel">اشتراكات جديدة</span>
          <div className="repValue">{num(data.newCount)}</div>
        </div>
        <div className="repCard">
          <span className="repLabel">اشتراكات مجددة</span>
          <div className="repValue">{num(data.renewedCount)}</div>
        </div>
        <div className="repCard">
          <span className="repLabel">اشتراكات منتهية</span>
          <div className="repValue">{num(data.expiredCount)}</div>
        </div>
      </div>

      <RevenueBarChart points={data.points} title="الاشتراكات اللي بدأت" />

      <div className="repCard">
        <h3>الاشتراكات حسب الباقة</h3>
        <div className="repTableWrap">
          <table className="repTable">
            <thead>
              <tr>
                <th>الباقة</th>
                <th>جديدة</th>
                <th>مجددة</th>
                <th>منتهية</th>
                <th>الإيراد</th>
              </tr>
            </thead>
            <tbody>
              {data.byPlan.map((p) => (
                <tr key={p.planName}>
                  <td className="repName">{p.planName}</td>
                  <td>{num(p.newCount)}</td>
                  <td>{num(p.renewedCount)}</td>
                  <td>{num(p.expiredCount ?? 0)}</td>
                  <td>{money(p.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};

export default SubscriptionsReport;
