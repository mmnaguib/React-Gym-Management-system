import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { History } from "lucide-react";
import axiosInstance from "../services/axiosInstance";
import { AuditLogRow } from "../utils/staffUtils";
import { daysAgoIso, todayIso } from "../utils/reportUtils";
import { exportToExcel } from "../utils/exportUtils";
import "../assets/css/business.css";
import { countText, OPERATIONS } from "../utils/arabic";

interface PageResult {
  total: number;
  page: number;
  pageSize: number;
  items: AuditLogRow[];
  staff: string[];
}

const fmt = (iso: string) =>
  new Date(iso).toLocaleString("ar-EG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

/** سجل العمليات الكامل: كل عملية بتغيّر داتا بتتسجل بالموظف والوقت */
const AuditLog = () => {
  const [from, setFrom] = useState(daysAgoIso(7));
  const [to, setTo] = useState(todayIso());
  const [staff, setStaff] = useState("");
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<PageResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebounced(search.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    axiosInstance
      .get("AuditLogs", {
        params: { page, pageSize: 50, from, to, staff: staff || undefined, search: debounced || undefined },
      })
      .then((r) => active && setData(r.data))
      .catch(() => active && toast.error("تعذر تحميل سجل العمليات"))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [page, from, to, staff, debounced]);

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  const exportExcel = async () => {
    setExporting(true);
    try {
      // كل نتايج الفلتر (لحد ٢٠٠٠ سطر)
      const res = await axiosInstance.get("AuditLogs", {
        params: { page: 1, pageSize: 200, from, to, staff: staff || undefined, search: debounced || undefined },
      });
      let items: AuditLogRow[] = res.data.items;
      const pages = Math.min(10, Math.ceil(res.data.total / 200));
      for (let p = 2; p <= pages; p++) {
        const more = await axiosInstance.get("AuditLogs", {
          params: { page: p, pageSize: 200, from, to, staff: staff || undefined, search: debounced || undefined },
        });
        items = items.concat(more.data.items);
      }
      await exportToExcel({
        title: "سجل العمليات",
        subtitle: `من ${from} إلى ${to}`,
        sheets: [
          {
            name: "سجل العمليات",
            columns: ["الوقت", "الموظف", "العملية", "التفاصيل"],
            rows: items.map((r) => [fmt(r.time), r.staffName, r.action, r.details ?? ""]),
          },
        ],
      });
    } catch {
      toast.error("تعذر التصدير");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="bizPage">
      <header className="bizHeader">
        <div>
          <h1>سجل العمليات</h1>
          <p>كل عملية بتغيّر داتا في السيستم (فلوس، اشتراكات، حضور، إعدادات...) متسجلة هنا بالموظف والوقت.</p>
        </div>
        <div className="bizActions">
          <button type="button" className="bizBtn outline" onClick={exportExcel} disabled={exporting || !data?.total}>
            {exporting ? "جاري التصدير..." : "تصدير Excel"}
          </button>
        </div>
      </header>

      <div className="bizCard">
        <div className="bizToolbar" style={{ marginBottom: 18 }}>
          <div className="bizField">
            <label htmlFor="alFrom">من</label>
            <input id="alFrom" type="date" value={from} max={to} onChange={(e) => { setFrom(e.target.value); setPage(1); }} />
          </div>
          <div className="bizField">
            <label htmlFor="alTo">إلى</label>
            <input id="alTo" type="date" value={to} min={from} onChange={(e) => { setTo(e.target.value); setPage(1); }} />
          </div>
          <div className="bizField">
            <label htmlFor="alStaff">الموظف</label>
            <select id="alStaff" value={staff} onChange={(e) => { setStaff(e.target.value); setPage(1); }}>
              <option value="">الكل</option>
              {data?.staff.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="bizField grow">
            <label htmlFor="alSearch">بحث</label>
            <input
              id="alSearch"
              placeholder="العملية أو التفاصيل (اسم عميل، مبلغ...)"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {loading && !data ? (
          <div className="bizSkeleton" />
        ) : !data || data.items.length === 0 ? (
          <div className="bizEmpty">
            <History size={40} />
            <h4>مفيش عمليات مطابقة</h4>
          </div>
        ) : (
          <>
            <div className="bizTableWrap" style={{ opacity: loading ? 0.6 : 1 }}>
              <table className="bizTable">
                <thead>
                  <tr>
                    <th>الوقت</th>
                    <th>الموظف</th>
                    <th>العملية</th>
                    <th>التفاصيل</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((r) => (
                    <tr key={r.id}>
                      <td className="sub" style={{ whiteSpace: "nowrap" }}>{fmt(r.time)}</td>
                      <td>{r.staffName}</td>
                      <td>
                        <span className="bizBadge muted">{r.action}</span>
                      </td>
                      <td className="sub">{r.details || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 14 }}>
              <span className="sub">
                {countText(data.total, OPERATIONS)} — صفحة {page.toLocaleString("ar-EG")} من{" "}
                {totalPages.toLocaleString("ar-EG")}
              </span>
              <div style={{ display: "flex", gap: 6 }}>
                <button type="button" className="bizBtn outline sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                  السابق
                </button>
                <button type="button" className="bizBtn outline sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
                  التالي
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default AuditLog;
