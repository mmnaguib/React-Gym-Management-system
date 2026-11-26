import { useState } from "react";
import PageTitle from "../components/PageTitle";
import ReportsFilters from "../components/ReportsFilters";
import RevenueReport from "../components/RevenueReport";
import AttendanceReport from "../components/AttendanceReport";
import SubscriptionsReport from "../components/SubscriptionsReport";
import AbsencesReport from "../components/AbsencesReport";
import ArrearsReport from "../components/ArrearsReport";
import ProfitReport from "../components/ProfitReport";
import { GroupBy, daysAgoIso, todayIso } from "../utils/reportUtils";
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
            onClick={() => alert("قريبًا")}
          >
            تصدير PDF
          </button>
          <button
            type="button"
            className="repOutlineBtn"
            onClick={() => alert("قريبًا")}
          >
            تصدير Excel
          </button>
        </div>
      </div>

      <div className="repTabs">
        {tabs.map((t) => (
          <button
            key={t.key}
            className={tab === t.key ? "active" : ""}
            onClick={() => setTab(t.key)}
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
          onFromChange={setFrom}
          onToChange={setTo}
          onGroupByChange={setGroupBy}
          onApply={() => setApplied({ from, to, groupBy })}
          loading={false}
        />
      )}

      {tab === "revenue" && (
        <RevenueReport
          from={applied.from}
          to={applied.to}
          groupBy={applied.groupBy}
        />
      )}
      {tab === "profit" && <ProfitReport from={applied.from} to={applied.to} />}
      {tab === "attendance" && (
        <AttendanceReport from={applied.from} to={applied.to} />
      )}
      {tab === "subscriptions" && (
        <SubscriptionsReport from={applied.from} to={applied.to} />
      )}
      {tab === "absences" && (
        <AbsencesReport from={applied.from} to={applied.to} />
      )}
      {tab === "arrears" && <ArrearsReport />}
    </div>
  );
};

export default Reports;
