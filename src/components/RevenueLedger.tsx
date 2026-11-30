import { CSSProperties, useMemo, useState } from "react";
import { printPaymentReceipt, printSaleReceipt } from "../utils/receiptUtils";
import { Download, Undo2, Printer } from "lucide-react";
import {
  LedgerItem,
  RevenueSource,
  SourceTotal,
  findSource,
  money,
  revenueSources,
  sourceMeta,
} from "../utils/revenueUtils";
import "../assets/css/revenue.css";
import "../assets/css/shifts.css";
import { countText, OPERATIONS } from "../utils/arabic";

interface Props {
  items: LedgerItem[];
  bySource: SourceTotal[];
  loading: boolean;
  from: string;
  to: string;
  onFromChange: (v: string) => void;
  onToChange: (v: string) => void;
  source: RevenueSource | null;
  onSourceChange: (s: RevenueSource | null) => void;
  // لو موجودة: يظهر زرار "مرتجع" على كل عملية لسه فيها مبلغ يترجع
  onRefund?: (item: LedgerItem) => void;
}

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("ar-EG", { day: "numeric", month: "short" });
const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString("ar-EG", {
    hour: "numeric",
    minute: "2-digit",
  });

// تصدير CSV بيفتح في Excel بالعربي (BOM)
const exportCsv = (rows: LedgerItem[], from: string, to: string) => {
  const head = [
    "التاريخ",
    "المصدر",
    "العميل",
    "البند",
    "المبلغ",
    "طريقة الدفع",
    "الموظف",
    "ملاحظات",
  ];
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = rows.map((r) =>
    [
      new Date(r.date).toLocaleString("en-GB"),
      r.isRefund ? `مرتجع ${sourceMeta[r.source].short}` : sourceMeta[r.source].short,
      r.traineeName ?? "",
      r.description,
      r.amount,
      r.methodLabel,
      r.staffName,
      r.notes ?? "",
    ]
      .map(esc)
      .join(","),
  );
  const blob = new Blob(["﻿" + [head.map(esc).join(","), ...lines].join("\n")], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `revenue_${from}_${to}.csv`;
  a.click();
  URL.revokeObjectURL(url);
};

const RevenueLedger = ({
  items,
  bySource,
  loading,
  from,
  to,
  onFromChange,
  onToChange,
  source,
  onSourceChange,
  onRefund,
}: Props) => {
  const [showRefunds, setShowRefunds] = useState(true);
  const [method, setMethod] = useState("");
  const [staff, setStaff] = useState("");
  const [search, setSearch] = useState("");

  const methodOptions = useMemo(
    () => Array.from(new Set(items.map((i) => i.methodLabel))).filter(Boolean),
    [items],
  );
  const staffOptions = useMemo(
    () => Array.from(new Set(items.map((i) => i.staffName))).filter(Boolean),
    [items],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter(
      (i) =>
        (!source || i.source === source) &&
        (showRefunds || !i.isRefund) &&
        (!method || i.methodLabel === method) &&
        (!staff || i.staffName === staff) &&
        (!q ||
          `${i.traineeName ?? ""} ${i.description} ${i.notes ?? ""}`
            .toLowerCase()
            .includes(q)),
    );
  }, [items, source, method, staff, search, showRefunds]);

  const total = filtered.reduce((s, i) => s + i.amount, 0);
  const allCount = bySource.reduce((s, x) => s + x.count, 0);
  const refundsTotal = bySource.reduce((s, x) => s + (x.refunds ?? 0), 0);

  return (
    <div className="revLedgerCard">
      <div className="revLedgerTop">
        <div className="revTabs" role="tablist">
          <button
            type="button"
            className={source == null ? "active" : ""}
            onClick={() => onSourceChange(null)}
          >
            الكل <span className="revCount">{allCount.toLocaleString("ar-EG")}</span>
          </button>
          {revenueSources.map((src) => (
            <button
              type="button"
              key={src}
              className={source === src ? "active" : ""}
              onClick={() => onSourceChange(src)}
            >
              <span
                className="revDot"
                style={{ "--rev-color": sourceMeta[src].color } as CSSProperties}
              />
              {sourceMeta[src].label}
              <span className="revCount">
                {(findSource(bySource, src)?.count ?? 0).toLocaleString("ar-EG")}
              </span>
            </button>
          ))}
        </div>

        <div className="revFilters">
          <div className="revField">
            <label htmlFor="revFrom">من</label>
            <input
              id="revFrom"
              type="date"
              value={from}
              max={to}
              onChange={(e) => onFromChange(e.target.value)}
            />
          </div>
          <div className="revField">
            <label htmlFor="revTo">إلى</label>
            <input
              id="revTo"
              type="date"
              value={to}
              min={from}
              onChange={(e) => onToChange(e.target.value)}
            />
          </div>
          <div className="revField">
            <label htmlFor="revMethod">الطريقة</label>
            <select
              id="revMethod"
              value={method}
              onChange={(e) => setMethod(e.target.value)}
            >
              <option value="">الكل</option>
              {methodOptions.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
          <div className="revField">
            <label htmlFor="revStaff">الموظف</label>
            <select
              id="revStaff"
              value={staff}
              onChange={(e) => setStaff(e.target.value)}
            >
              <option value="">الكل</option>
              {staffOptions.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <label className="revToggle">
            <input
              type="checkbox"
              checked={showRefunds}
              onChange={(e) => setShowRefunds(e.target.checked)}
            />
            المرتجعات
          </label>
          <div className="revField">
            <label htmlFor="revSearch">بحث</label>
            <input
              id="revSearch"
              type="search"
              className="revSearch"
              placeholder="اسم العميل أو المنتج"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="revTableWrap">
        <table className="revTable">
          <thead>
            <tr>
              <th>التاريخ</th>
              <th>المصدر</th>
              <th>العميل</th>
              <th>البند</th>
              <th>المبلغ</th>
              <th>الطريقة</th>
              <th>الموظف</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={8} className="revEmpty">
                  جاري التحميل...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={8} className="revEmpty">
                  مفيش إيرادات مطابقة في الفترة دي
                </td>
              </tr>
            ) : (
              filtered.map((i) => {
                const meta = sourceMeta[i.source];
                const refundable = !i.isRefund && i.amount - (i.refundedAmount ?? 0) > 0;
                return (
                  <tr key={i.key} className={i.isRefund ? "revRefundRow" : ""}>
                    <td>
                      {formatDate(i.date)}
                      <div className="revMuted">{formatTime(i.date)}</div>
                    </td>
                    <td>
                      <span
                        className="revPill"
                        style={
                          {
                            "--rev-color": meta.color,
                            "--rev-soft": meta.soft,
                          } as CSSProperties
                        }
                      >
                        {meta.short}
                      </span>
                      {i.isRefund && <span className="revPill refund">مرتجع</span>}
                      {!i.isRefund && i.refundedAmount > 0 && (
                        <div className="revMuted">
                          اترجع منها {money(i.refundedAmount)}
                        </div>
                      )}
                    </td>
                    <td>{i.traineeName ?? <span className="revMuted">—</span>}</td>
                    <td className="revDesc" title={i.notes ?? i.description}>
                      {i.description}
                      {i.notes && <div className="revMuted">{i.notes}</div>}
                    </td>
                    <td className="revAmount">{money(i.amount)}</td>
                    <td className="revMuted">{i.methodLabel}</td>
                    <td className="revMuted">{i.staffName || "—"}</td>
                    <td style={{ whiteSpace: "nowrap" }}>
                      {!i.isRefund && (
                        <button
                          type="button"
                          className="revRowBtn"
                          title="طباعة إيصال الاستلام"
                          aria-label={`إيصال ${i.description}`}
                          onClick={() =>
                            i.source === "Product"
                              ? printSaleReceipt(i.refId)
                              : printPaymentReceipt(i.refId)
                          }
                        >
                          <Printer size={14} />
                        </button>
                      )}
                        {onRefund && refundable && (
                          <button
                            type="button"
                            className="revRowBtn"
                            title="تسجيل مرتجع"
                            aria-label={`مرتجع ${i.description}`}
                            onClick={() => onRefund(i)}
                          >
                            <Undo2 size={14} />
                          </button>
                        )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="revLedgerFoot">
        <span>
          {countText(filtered.length, OPERATIONS)} — الإجمالي حسب الفلتر:{" "}
          <strong>{money(total)}</strong>
          {refundsTotal > 0 && (
            <span style={{ marginInlineStart: 12, color: "var(--danger)" }}>
              (مرتجعات الفترة: {money(refundsTotal)})
            </span>
          )}
        </span>
        <button
          type="button"
          className="revGhostBtn"
          disabled={filtered.length === 0}
          onClick={() => exportCsv(filtered, from, to)}
        >
          <Download size={15} /> تصدير Excel
        </button>
      </div>
    </div>
  );
};

export default RevenueLedger;
