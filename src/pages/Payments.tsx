import { CSSProperties, useCallback, useEffect, useState } from "react";
import { hasAccess } from "../utils/Auth";
import { Plus, ShoppingCart } from "lucide-react";
import PageTitle from "../components/PageTitle";
import RecordPaymentForm from "../components/RecordPaymentForm";
import ArrearsList from "../components/ArrearsList";
import PaymentRequestsPanel from "../components/PaymentRequestsPanel";
import RevenueSourceCards from "../components/RevenueSourceCards";
import RevenueLedger from "../components/RevenueLedger";
import ProductSaleModal from "../components/ProductSaleModal";
import RefundModal, { RefundTarget } from "../components/RefundModal";
import ShiftStatusBar from "../components/ShiftStatusBar";
import PaymentServices from "../services/PaymentServices";
import { ArrearDto, dayKey, num } from "../utils/Paymentutils";
import {
  LedgerItem,
  LedgerResponse,
  RevenueSource,
  RevenueSummary,
  findSource,
  money,
  revenueSources,
  sourceMeta,
} from "../utils/revenueUtils";
import "../assets/css/payments.css";
import "../assets/css/revenue.css";
import { countText, OPERATIONS } from "../utils/arabic";

const monthStart = () => {
  const d = new Date();
  return dayKey(new Date(d.getFullYear(), d.getMonth(), 1));
};

const Payments = () => {
  const [from, setFrom] = useState(monthStart);
  const [to, setTo] = useState(() => dayKey(new Date()));
  const [source, setSource] = useState<RevenueSource | null>(null);

  const [ledger, setLedger] = useState<LedgerResponse | null>(null);
  const [summary, setSummary] = useState<RevenueSummary | null>(null);
  const [arrears, setArrears] = useState<ArrearDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showSale, setShowSale] = useState(false);
  const [refundTarget, setRefundTarget] = useState<RefundTarget | null>(null);
  // بيزيد بعد أي عملية عشان شريط الوردية يحدّث أرقامه
  const [shiftKey, setShiftKey] = useState(0);

  const loadLedger = useCallback(async () => {
    if (!from || !to || to < from) return;
    setLoading(true);
    try {
      setLedger(await PaymentServices.getLedger(from, to));
      setError("");
    } catch (err) {
      console.error(err);
      setError("تعذر تحميل الإيرادات");
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  // الكروت اللي فوق (النهاردة) والمتأخرات مستقلين عن فلتر التاريخ
  const loadSide = useCallback(async () => {
    PaymentServices.getSummary()
      .then(setSummary)
      .catch(() => setSummary(null));
    try {
      setArrears(await PaymentServices.getArrears());
    } catch {
      setArrears([]);
    }
  }, []);

  const reloadAll = useCallback(() => {
    loadLedger();
    loadSide();
    setShiftKey((k) => k + 1);
  }, [loadLedger, loadSide]);

  const openRefund = (i: LedgerItem) =>
    setRefundTarget({
      kind: i.source === "Product" ? "sale" : "payment",
      id: i.refId,
      title: i.description,
    });

  useEffect(() => {
    loadLedger();
  }, [loadLedger]);

  useEffect(() => {
    loadSide();
  }, [loadSide]);

  const arrearsTotal = arrears.reduce(
    (sum, a) => sum + (Number(a.remaining) || 0),
    0,
  );

  const isThisMonth = from === monthStart() && to === dayKey(new Date());

  const focusForm = () => {
    document
      .getElementById("recordPayment")
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
    document.getElementById("payCustomer")?.focus();
  };

  return (
    <div className="paymentsPage">
      <div className="payHeader">
        <PageTitle
          title="المدفوعات والإيرادات"
          desc="كل فلوس الجيم مقسمة: اشتراكات جديدة، تجديدات، ومبيعات منتجات"
        />
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {hasAccess("Products") && (
          <button
            type="button"
            className="revGhostBtn"
            style={{ height: 42 }}
            onClick={() => setShowSale(true)}
          >
            <ShoppingCart size={16} />
            بيع منتجات
          </button>
          )}
          <button type="button" className="payPrimaryBtn" onClick={focusForm}>
            <Plus size={16} />
            تسجيل دفعة
          </button>
        </div>
      </div>

      <ShiftStatusBar refreshKey={shiftKey} />

      {error && <div className="payAlert">{error}</div>}
      <PaymentRequestsPanel onApproved={reloadAll} />

      {/* النهاردة — سطر سريع */}
      {summary && (
        <div className="payCard" style={{ padding: "14px 18px" }}>
          <div
            style={{
              display: "flex",
              gap: 18,
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <span className="payLabel" style={{ margin: 0 }}>
              إيراد النهاردة:{" "}
              <strong style={{ color: "var(--text)", fontSize: 18 }}>
                {money(summary.todayTotal)}
              </strong>
            </span>
            <div className="revLegend" style={{ marginTop: 0 }}>
              {revenueSources.map((src) => (
                <span key={src}>
                  <span
                    className="revDot"
                    style={
                      { "--rev-color": sourceMeta[src].color } as CSSProperties
                    }
                  />
                  {sourceMeta[src].short}:{" "}
                  {money(findSource(summary.todayBySource, src)?.amount ?? 0)}
                </span>
              ))}
              <span style={{ color: "var(--danger)", fontWeight: 600 }}>
                متأخرات: {num(arrearsTotal)} ج.م
              </span>
            </div>
          </div>
        </div>
      )}

      {/* الفترة المختارة — الكروت بتفلتر السجل */}
      <RevenueSourceCards
        total={ledger?.total ?? 0}
        bySource={ledger?.bySource ?? []}
        totalLabel={isThisMonth ? "إيراد الشهر" : "إيراد الفترة"}
        totalSub={`${countText((ledger?.bySource ?? [])
          .reduce((s, x) => s + x.count, 0), OPERATIONS)}`}
        active={source}
        onSelect={setSource}
      />

      <RevenueLedger
        items={ledger?.items ?? []}
        bySource={ledger?.bySource ?? []}
        loading={loading}
        from={from}
        to={to}
        onFromChange={setFrom}
        onToChange={setTo}
        source={source}
        onSourceChange={setSource}
        onRefund={hasAccess("Refunds") ? openRefund : undefined}
      />

      <div className="payBottom">
        <RecordPaymentForm arrears={arrears} onSaved={reloadAll} />
        <ArrearsList arrears={arrears} />
      </div>

      {refundTarget && (
        <RefundModal
          target={refundTarget}
          onClose={() => setRefundTarget(null)}
          onDone={reloadAll}
        />
      )}

      {showSale && (
        <ProductSaleModal onClose={() => setShowSale(false)} onDone={reloadAll} />
      )}
    </div>
  );
};

export default Payments;
