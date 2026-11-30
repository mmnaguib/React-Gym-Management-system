import { useEffect, useState } from "react";
import ReportServices from "../services/ReportServices";
import { ProfitReport as ProfitData, num } from "../utils/reportUtils";
import {
  findSource,
  money,
  pct,
  revenueSources,
  sourceMeta,
} from "../utils/revenueUtils";
import { ExportSheet } from "../utils/exportUtils";
import "../assets/css/business.css";
import "../assets/css/revenue.css";

interface Props {
  from: string;
  to: string;
  onExportData?: (sheets: ExportSheet[]) => void;
}

// الإيراد - المصروفات = صافي الربح في الفترة
const ProfitReport = ({ from, to, onExportData }: Props) => {
  const [data, setData] = useState<ProfitData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    ReportServices.getProfit(from, to)
      .then((res) => active && setData(res))
      .catch(() => active && setError("تعذر تحميل تقرير الأرباح"))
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
        columns: ["البند", "القيمة (ج.م)"],
        rows: [
          ["الإيراد", data.revenue],
          ["المصروفات", data.expenses],
          ["صافي الربح", data.netProfit],
          ["هامش الربح %", data.margin],
          ["تكلفة المنتجات المباعة", data.productsCost ?? 0],
          ["ربح المنتجات", data.productsGrossProfit ?? 0],
        ],
      },
      {
        name: "الإيراد حسب المصدر",
        columns: ["المصدر", "المبلغ", "عدد العمليات", "النسبة %"],
        rows: data.bySource.map((s) => [s.label, s.amount, s.count, s.percent]),
      },
      {
        name: "المصروفات",
        columns: ["التصنيف", "المبلغ", "النسبة %"],
        rows: data.byCategory.map((c) => [c.category, c.amount, c.percent]),
      },
    ]);
  }, [data, onExportData]);

  if (loading) return <div className="repCard">جاري التحميل...</div>;
  if (error || !data) return <div className="repAlert">{error || "لا توجد بيانات"}</div>;

  return (
    <>
      <div className="bizStats">
        <div className="bizStat">
          <span className="label">الإيراد</span>
          <span className="value">
            {num(data.revenue)}
            <small>ج.م</small>
          </span>
        </div>
        <div className="bizStat">
          <span className="label">المصروفات</span>
          <span className="value">
            {num(data.expenses)}
            <small>ج.م</small>
          </span>
        </div>
        <div className="bizStat">
          <span className="label">صافي الربح</span>
          <span className={`value ${data.netProfit >= 0 ? "positive" : "negative"}`}>
            {num(data.netProfit)}
            <small>ج.م</small>
          </span>
        </div>
        <div className="bizStat">
          <span className="label">هامش الربح</span>
          <span className="value">{num(data.margin)}٪</span>
        </div>
      </div>

      <div className="repCard">
        <h3>الإيراد حسب المصدر</h3>
        <div className="revSplitBar" aria-hidden="true">
          {revenueSources.map((src) => (
            <span
              key={src}
              style={{
                width: `${findSource(data.bySource, src)?.percent ?? 0}%`,
                backgroundColor: sourceMeta[src].color,
              }}
            />
          ))}
        </div>
        <div className="revLegend">
          {revenueSources.map((src) => {
            const s = findSource(data.bySource, src);
            return (
              <span key={src}>
                <span
                  className="revDot"
                  style={{ backgroundColor: sourceMeta[src].color }}
                />
                {sourceMeta[src].label}: <strong>{money(s?.amount ?? 0)}</strong>{" "}
                ({pct(s?.percent ?? 0)})
              </span>
            );
          })}
        </div>
        {(data.productsCost ?? 0) > 0 && (
          <p className="repHint">
            تكلفة المنتجات المباعة {money(data.productsCost)} — ربح المنتجات{" "}
            {money(data.productsGrossProfit)}. (التكلفة مش متخصومة من صافي
            الربح؛ لو بتسجّل شراء البضاعة كمصروف فهي محسوبة هناك.)
          </p>
        )}
      </div>

      <div className="repCard">
        <h3>المصروفات حسب التصنيف</h3>
        {data.byCategory.length === 0 ? (
          <p className="repHint">مفيش مصروفات مسجّلة في الفترة دي — سجّلها من صفحة المصروفات.</p>
        ) : (
          <div className="bizBars">
            {data.byCategory.map((c) => (
              <div className="bizBarRow" key={c.category}>
                <span>{c.category}</span>
                <div className="bizBarTrack">
                  <div className="bizBarFill" style={{ width: `${c.percent}%` }} />
                </div>
                <span className="num">
                  {num(c.amount)} ج.م · {num(c.percent)}٪
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
};

export default ProfitReport;
