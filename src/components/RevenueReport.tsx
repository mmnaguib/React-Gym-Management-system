import { useEffect, useState } from "react";
import PaymentMethodBreakdown from "./PaymentMethodBreakdown";
import RevenueSourceCards from "./RevenueSourceCards";
import ReportServices from "../services/ReportServices";
import {
  GroupBy,
  num,
  RevenueReport as RevenueReportData,
} from "../utils/reportUtils";
import { money, pct, revenueSources, sourceMeta } from "../utils/revenueUtils";
import { ExportSheet } from "../utils/exportUtils";
import "../assets/css/revenue.css";

interface Props {
  from: string;
  to: string;
  groupBy?: GroupBy;
  onExportData?: (sheets: ExportSheet[]) => void;
}

const pointKey = {
  NewSubscription: "newSubscription",
  Renewal: "renewal",
  Product: "product",
} as const;

const RevenueReport = ({ from, to, groupBy = "daily", onExportData }: Props) => {
  const [data, setData] = useState<RevenueReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    ReportServices.getRevenue(from, to, groupBy)
      .then((res) => active && setData(res))
      .catch(() => active && setError("تعذر تحميل تقرير الإيرادات"))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [from, to, groupBy]);

  useEffect(() => {
    if (!data || !onExportData) return;
    onExportData([
      {
        name: "ملخص",
        columns: ["البند", "القيمة (ج.م)", "عدد العمليات", "الفترة السابقة", "النمو %"],
        rows: [
          ["إجمالي الإيراد", data.totalRevenue, data.paymentsCount, data.previousRevenue, data.growth],
          ...data.bySource.map((s) => [
            s.label,
            s.amount,
            s.count,
            s.previousAmount ?? 0,
            s.growth ?? 0,
          ]),
          ["متوسط العملية", data.averagePayment, "", "", ""],
        ],
      },
      {
        name: "حسب الفترة",
        columns: ["الفترة", "الإجمالي", "اشتراكات جديدة", "تجديدات", "منتجات"],
        rows: data.points.map((p) => [
          p.label,
          p.amount,
          p.newSubscription ?? 0,
          p.renewal ?? 0,
          p.product ?? 0,
        ]),
      },
      {
        name: "طرق الدفع",
        columns: ["الطريقة", "المبلغ", "النسبة %"],
        rows: data.byMethod.map((m) => [m.method, m.amount, m.percent]),
      },
      {
        name: "حسب الباقة",
        columns: ["الباقة", "جديدة", "مجددة", "قيمة التعاقد"],
        rows: data.byPlan.map((p) => [p.planName, p.newCount, p.renewedCount, p.revenue]),
      },
      {
        name: "المنتجات",
        columns: ["المنتج", "الكمية", "المبيعات", "الربح"],
        rows: [
          ...data.products.top.map((p) => [p.name, p.quantity, p.revenue, p.profit]),
          ["الإجمالي", "", data.products.revenue, data.products.grossProfit],
        ],
      },
    ]);
  }, [data, onExportData]);

  if (loading) return <div className="repCard">جاري التحميل...</div>;
  if (error || !data)
    return <div className="repAlert">{error || "لا توجد بيانات"}</div>;

  const max = Math.max(1, ...data.points.map((p) => p.amount));
  const chartTitle =
    data.groupBy === "monthly"
      ? "الإيراد الشهري"
      : data.groupBy === "weekly"
        ? "الإيراد الأسبوعي"
        : "الإيراد اليومي";

  return (
    <>
      <RevenueSourceCards
        total={data.totalRevenue}
        bySource={data.bySource}
        totalLabel="إجمالي الإيراد"
        totalSub={`الفترة اللي قبلها: ${money(data.previousRevenue)}`}
        totalGrowth={data.growth}
      />

      <div className="repStats">
        <div className="repCard">
          <span className="repLabel">عدد العمليات</span>
          <div className="repValue">{num(data.paymentsCount)}</div>
        </div>
        <div className="repCard">
          <span className="repLabel">متوسط العملية</span>
          <div className="repValue">{money(data.averagePayment)}</div>
        </div>
        <div className="repCard">
          <span className="repLabel">أعلى فترة</span>
          <div className="repValue">
            {data.bestDay
              ? `${data.bestDay.label} — ${num(Math.round(data.bestDay.amount))}`
              : "—"}
          </div>
        </div>
      </div>

      <div className="repGrid">
        <PaymentMethodBreakdown items={data.byMethod} />

        <div className="repCard">
          <h3>{chartTitle} حسب المصدر (ج.م)</h3>
          <div className="revChart" role="img" aria-label={chartTitle}>
            {data.points.map((p, i) => (
              <div
                key={i}
                className="revChartCol"
                title={`${p.label}: ${money(p.amount)}`}
              >
                <div
                  className="revChartStack"
                  style={{ maxHeight: "100%" }}
                >
                  {/* ارتفاع العمود كله نسبة من أعلى قيمة، وجواه الأجزاء */}
                  <div
                    style={{
                      height: `${(p.amount / max) * 100}%`,
                      display: "flex",
                      flexDirection: "column-reverse",
                      marginTop: "auto",
                    }}
                  >
                    {revenueSources.map((src) => {
                      const v = p[pointKey[src]] ?? 0;
                      return v > 0 ? (
                        <span
                          key={src}
                          style={{
                            height: `${(v / Math.max(p.amount, 1)) * 100}%`,
                            backgroundColor: sourceMeta[src].color,
                          }}
                        />
                      ) : null;
                    })}
                  </div>
                </div>
                <span className="revChartLabel">{p.label}</span>
              </div>
            ))}
          </div>
          <div className="revLegend">
            {revenueSources.map((src) => (
              <span key={src}>
                <span
                  className="revDot"
                  style={{ backgroundColor: sourceMeta[src].color }}
                />
                {sourceMeta[src].label}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="repGrid">
        <div className="repCard">
          <h3>الاشتراكات حسب الباقة</h3>
          {data.byPlan.length === 0 ? (
            <p className="repHint">مفيش اشتراكات بدأت في الفترة دي.</p>
          ) : (
            <div className="repTableWrap">
              <table className="repTable">
                <thead>
                  <tr>
                    <th>الباقة</th>
                    <th>جديدة</th>
                    <th>مجددة</th>
                    <th>قيمة التعاقد</th>
                  </tr>
                </thead>
                <tbody>
                  {data.byPlan.map((p) => (
                    <tr key={p.planName}>
                      <td className="repName">{p.planName}</td>
                      <td>{num(p.newCount)}</td>
                      <td>{num(p.renewedCount)}</td>
                      <td>{money(p.revenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="repHint">
            قيمة التعاقد = سعر الاشتراكات اللي بدأت في الفترة (حتى لو لسه ما
            اتدفعتش كلها).
          </p>
        </div>

        <div className="repCard">
          <h3>المنتجات</h3>
          <div
            style={{
              display: "flex",
              gap: 18,
              flexWrap: "wrap",
              marginBottom: 12,
              fontSize: 13,
              color: "var(--muted)",
            }}
          >
            <span>
              المبيعات: <strong>{money(data.products.revenue)}</strong>
            </span>
            <span>
              التكلفة: <strong>{money(data.products.cost)}</strong>
            </span>
            <span>
              الربح:{" "}
              <strong
                className={
                  data.products.grossProfit >= 0 ? "revProfit" : "revLoss"
                }
              >
                {money(data.products.grossProfit)}
              </strong>{" "}
              ({pct(data.products.margin)})
            </span>
          </div>
          {data.products.top.length === 0 ? (
            <p className="repHint">مفيش مبيعات منتجات في الفترة دي.</p>
          ) : (
            <div className="repTableWrap">
              <table className="repTable">
                <thead>
                  <tr>
                    <th>المنتج</th>
                    <th>الكمية</th>
                    <th>المبيعات</th>
                    <th>الربح</th>
                  </tr>
                </thead>
                <tbody>
                  {data.products.top.map((p) => (
                    <tr key={p.productId}>
                      <td className="repName">{p.name}</td>
                      <td>{num(p.quantity)}</td>
                      <td>{money(p.revenue)}</td>
                      <td className={p.profit >= 0 ? "revProfit" : "revLoss"}>
                        {money(p.profit)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default RevenueReport;
