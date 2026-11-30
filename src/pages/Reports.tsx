import { useCallback, useState } from "react";
import { toast } from "react-toastify";
import PageTitle from "../components/PageTitle";
import ReportsFilters from "../components/ReportsFilters";
import RevenueReport from "../components/RevenueReport";
import AttendanceReport from "../components/AttendanceReport";
import SubscriptionsReport from "../components/SubscriptionsReport";
import AbsencesReport from "../components/AbsencesReport";
import ArrearsReport from "../components/ArrearsReport";
import ProfitReport from "../components/ProfitReport";
import { GroupBy, daysAgoIso, todayIso } from "../utils/reportUtils";
import { ExportSheet, exportToExcel, exportToPdf } from "../utils/exportUtils";
import { useSettings } from "../context/SettingsContext";
import "../assets/css/reports.css";

type Tab = "revenue" | "profit" | "attendance" | "subscriptions" | "absences" | "arrears";

const tabs: { key: Tab; label: string }[] = [
  { key: "revenue", label: "الإيرادات" },
  { key: "profit", label: "الأرباح" },
  { key: "attendance", label: "الحضور" },
  { key: "subscriptions", label: "الاشتراكات" },
  { key: "absences", label: "الغياب" },
  { key: "arrears", label: "المتأخرات" },
];

const Reports = () => {
  const [tab, setTab] = useState<Tab>("revenue");
  const [from, setFrom] = useState(daysAgoIso(6));
  const [to, setTo] = useState(todayIso());
  const [groupBy, setGroupBy] = useState<GroupBy>("daily");
  // القيم الفعلية المرسَلة للتقارير، بتتحدث بس لما تضغط "عرض التقرير"
  const [applied, setApplied] = useState({ from, to, groupBy });
  const { settings } = useSettings();

  // كل تقرير بيبعت الجداول اللي ظاهرة فيه عشان تتصدّر زي ما هي
  const [exportSheets, setExportSheets] = useState<ExportSheet[] | null>(null);
  const [exporting, setExporting] = useState(false);
  const onExportData = useCallback((sheets: ExportSheet[]) => setExportSheets(sheets), []);

  const changeTab = (t: Tab) => {
    if (t === tab) return;
    setExportSheets(null);
    setTab(t);
  };

  const applyFilters = () => {
    if (from && to && to < from) {
      toast.error("تاريخ النهاية قبل البداية");
      return;
    }
    setExportSheets(null);
    setApplied({ from, to, groupBy });
  };

  const fmtDate = (iso: string) =>
    new Date(`${iso}T00:00:00`).toLocaleDateString("ar-EG", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

  const buildPayload = () => {
    const label = tabs.find((t) => t.key === tab)?.label ?? "";
    return {
      title: `تقرير ${label}`,
      subtitle:
        tab === "arrears"
          ? `الوضع الحالي — ${fmtDate(todayIso())}`
          : `من ${fmtDate(applied.from)} إلى ${fmtDate(applied.to)}`,
      sheets: exportSheets ?? [],
    };
  };

  const hasData = !!exportSheets && exportSheets.some((s) => s.rows.length > 0);

  const handleExcel = async () => {
    if (!hasData) return toast.info("مفيش بيانات للتصدير في التقرير ده");
    setExporting(true);
    try {
      await exportToExcel(buildPayload());
    } catch (err) {
      console.error(err);
      toast.error("تعذر تصدير ملف Excel");
    } finally {
      setExporting(false);
    }
  };

  const handlePdf = () => {
    if (!hasData) return toast.info("مفيش بيانات للتصدير في التقرير ده");
    exportToPdf(buildPayload(), settings.gymName);
  };

  return (
    <div className="reportsPage">
      <div className="repHeader">
        <PageTitle
          title="التقارير"
          desc="اختر التقرير والفترة، ثم صدّره لو احتجت"
        />
        <div className="repExportBtns">
          <button
            type="button"
            className="repOutlineBtn"
            onClick={handlePdf}
            disabled={!hasData}
            title={hasData ? "طباعة / حفظ PDF" : "مفيش بيانات"}
          >
            تصدير PDF
          </button>
          <button
            type="button"
            className="repOutlineBtn"
            onClick={handleExcel}
            disabled={!hasData || exporting}
            title={hasData ? "تحميل ملف Excel" : "مفيش بيانات"}
          >
            {exporting ? "جاري التصدير..." : "تصدير Excel"}
          </button>
        </div>
      </div>

      <div className="repTabs">
        {tabs.map((t) => (
          <button
            key={t.key}
            className={tab === t.key ? "active" : ""}
            onClick={() => changeTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab !== "arrears" && (
        <ReportsFilters
          from={from}
          to={to}
          groupBy={groupBy}
          showGroupBy={tab === "revenue"}
          onFromChange={setFrom}
          onToChange={setTo}
          onGroupByChange={setGroupBy}
          onApply={applyFilters}
          loading={false}
        />
      )}

      {tab === "revenue" && (
        <RevenueReport
          from={applied.from}
          to={applied.to}
          groupBy={applied.groupBy}
          onExportData={onExportData}
        />
      )}
      {tab === "profit" && (
        <ProfitReport
          from={applied.from}
          to={applied.to}
          onExportData={onExportData}
        />
      )}
      {tab === "attendance" && (
        <AttendanceReport
          from={applied.from}
          to={applied.to}
          onExportData={onExportData}
        />
      )}
      {tab === "subscriptions" && (
        <SubscriptionsReport
          from={applied.from}
          to={applied.to}
          onExportData={onExportData}
        />
      )}
      {tab === "absences" && (
        <AbsencesReport
          from={applied.from}
          to={applied.to}
          onExportData={onExportData}
        />
      )}
      {tab === "arrears" && <ArrearsReport onExportData={onExportData} />}
    </div>
  );
};

export default Reports;
