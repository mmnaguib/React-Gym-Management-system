import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { AlertTriangle, X } from "lucide-react";
import RefundServices, {
  PaymentRefundInfo,
  SaleRefundInfo,
} from "../services/RefundServices";
import { methodOptions } from "../utils/Paymentutils";
import { money } from "../utils/revenueUtils";
import "../assets/css/captain.css";
import "../assets/css/products.css";
import "../assets/css/shifts.css";

export interface RefundTarget {
  kind: "payment" | "sale";
  id: number;
  title?: string;
}

interface Props {
  target: RefundTarget;
  onClose: () => void;
  onDone?: () => void;
}

const REASONS_PAYMENT = ["تسجيل بالغلط", "إلغاء الاشتراك", "ظرف صحي", "سفر"];
const REASONS_SALE = ["المنتج تالف", "تسجيل بالغلط", "العميل غيّر رأيه"];

const RefundModal = ({ target, onClose, onDone }: Props) => {
  const [payInfo, setPayInfo] = useState<PaymentRefundInfo | null>(null);
  const [saleInfo, setSaleInfo] = useState<SaleRefundInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [amount, setAmount] = useState("");
  const [qty, setQty] = useState<Record<number, number>>({});
  const [reason, setReason] = useState("");
  const [method, setMethod] = useState("");
  const [cancelSub, setCancelSub] = useState(false);
  const [restock, setRestock] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const req =
      target.kind === "payment"
        ? RefundServices.getPaymentInfo(target.id).then((d) => {
            setPayInfo(d);
            setAmount(String(d.payment.refundable));
            setMethod(d.payment.paymentMethod || "Cash");
          })
        : RefundServices.getSaleInfo(target.id).then((d) => {
            setSaleInfo(d);
            setMethod(d.sale.paymentMethod || "Cash");
          });
    req
      .catch((e) =>
        setLoadError(e?.response?.data?.message ?? "تعذر تحميل بيانات العملية"),
      )
      .finally(() => setLoading(false));
  }, [target]);

  const saleTotal = useMemo(
    () =>
      saleInfo?.sale.items.reduce(
        (s, i) => s + (qty[i.id] ?? 0) * i.unitPrice,
        0,
      ) ?? 0,
    [saleInfo, qty],
  );

  const canRefund = payInfo?.canRefund ?? saleInfo?.canRefund ?? false;
  const blockedReason = payInfo?.reason ?? saleInfo?.reason;

  const submit = async () => {
    if (!reason.trim()) return toast.error("اكتب سبب المرتجع");
    setSaving(true);
    try {
      if (target.kind === "payment") {
        const n = Number(amount);
        if (!n || n <= 0) {
          setSaving(false);
          return toast.error("اكتب مبلغ صحيح");
        }
        await RefundServices.refundPayment(target.id, {
          amount: n,
          reason: reason.trim(),
          paymentMethod: method,
          cancelSubscription: cancelSub,
        });
      } else {
        const items = Object.entries(qty)
          .filter(([, q]) => q > 0)
          .map(([id, q]) => ({ saleItemId: Number(id), quantity: q }));
        if (items.length === 0) {
          setSaving(false);
          return toast.error("اختار الكمية اللي هترجع");
        }
        await RefundServices.refundSale(target.id, {
          items,
          reason: reason.trim(),
          paymentMethod: method,
          restock,
        });
      }
      toast.success("تم تسجيل المرتجع");
      onDone?.();
      onClose();
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? "تعذر تسجيل المرتجع");
    } finally {
      setSaving(false);
    }
  };

  const p = payInfo?.payment;
  const reasons = target.kind === "payment" ? REASONS_PAYMENT : REASONS_SALE;

  return (
    <div className="capModalOverlay" onClick={onClose}>
      <div
        className="capModal prodSellModal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="capModalHeader">
          <h3>
            مرتجع {target.kind === "payment" ? "دفعة اشتراك" : "بيعة منتجات"}
          </h3>
          <button type="button" onClick={onClose} aria-label="إغلاق">
            <X size={18} />
          </button>
        </div>

        {loading ? (
          <p className="capEmpty">جاري التحميل...</p>
        ) : loadError ? (
          <div className="shAlert danger">{loadError}</div>
        ) : (
          <>
            {!canRefund && (
              <div className="shAlert warn">
                <AlertTriangle size={16} />
                {blockedReason}
              </div>
            )}

            {/* ملخص العملية */}
            {p && (
              <div className="rfSummary">
                <div>
                  <span>المتدرب</span>
                  <strong>{p.traineeName}</strong>
                </div>
                <div>
                  <span>الباقة</span>
                  <strong>{p.planName}</strong>
                </div>
                <div>
                  <span>مبلغ الدفعة</span>
                  <strong>{money(p.amount)}</strong>
                </div>
                <div>
                  <span>متاح للترجيع</span>
                  <strong>{money(p.refundable)}</strong>
                </div>
              </div>
            )}

            {p && (
              <div className="rfField">
                <label htmlFor="rfAmount">المبلغ المرتجع</label>
                <input
                  id="rfAmount"
                  type="number"
                  min={1}
                  max={p.refundable}
                  value={amount}
                  disabled={!canRefund}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>
            )}

            {saleInfo && (
              <div className="capTableWrap" style={{ marginTop: 12 }}>
                <table className="capTable">
                  <thead>
                    <tr>
                      <th>المنتج</th>
                      <th>المباع</th>
                      <th>السعر</th>
                      <th>يرجع</th>
                    </tr>
                  </thead>
                  <tbody>
                    {saleInfo.sale.items.map((i) => (
                      <tr key={i.id}>
                        <td className="capTableName">{i.productName}</td>
                        <td className="capTableMuted">
                          {i.quantity.toLocaleString("ar-EG")}
                          {i.refundedQuantity > 0 &&
                            ` (رجع ${i.refundedQuantity.toLocaleString("ar-EG")})`}
                        </td>
                        <td className="capTableMuted">{money(i.unitPrice)}</td>
                        <td>
                          <input
                            type="number"
                            className="prodQtyInput"
                            min={0}
                            max={i.refundable}
                            disabled={!canRefund || i.refundable === 0}
                            value={qty[i.id] ?? 0}
                            onChange={(e) =>
                              setQty((prev) => ({
                                ...prev,
                                [i.id]: Math.max(
                                  0,
                                  Math.min(
                                    i.refundable,
                                    Math.floor(Number(e.target.value) || 0),
                                  ),
                                ),
                              }))
                            }
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="rfField">
              <label htmlFor="rfReason">السبب</label>
              <div className="prodMethodChips" style={{ marginBottom: 8 }}>
                {reasons.map((r) => (
                  <button
                    type="button"
                    key={r}
                    className={reason === r ? "active" : ""}
                    onClick={() => {
                      setReason(r);
                      if (r === "إلغاء الاشتراك") setCancelSub(true);
                    }}
                  >
                    {r}
                  </button>
                ))}
              </div>
              <input
                id="rfReason"
                type="text"
                placeholder="اكتب السبب"
                value={reason}
                maxLength={300}
                disabled={!canRefund}
                onChange={(e) => setReason(e.target.value)}
              />
            </div>

            <div className="prodMethodRow">
              <span className="prodMethodLabel">الفلوس رجعت إزاي</span>
              <div className="prodMethodChips">
                {methodOptions.map((m) => (
                  <button
                    type="button"
                    key={m.value}
                    className={method === m.value ? "active" : ""}
                    disabled={!canRefund}
                    onClick={() => setMethod(m.value)}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {p && (
              <label className="rfCheck">
                <input
                  type="checkbox"
                  checked={cancelSub}
                  disabled={!canRefund}
                  onChange={(e) => setCancelSub(e.target.checked)}
                />
                <span>
                  إلغاء الاشتراك كمان
                  <small>
                    الاشتراك ينتهي النهاردة، وسعره يبقى اللي اتدفع فعلًا بعد
                    المرتجع (فمفيش متأخرات عليه). لو مش متعلّم، المبلغ المرتجع
                    بيرجع متأخرات على المتدرب.
                  </small>
                </span>
              </label>
            )}

            {saleInfo && (
              <label className="rfCheck">
                <input
                  type="checkbox"
                  checked={restock}
                  disabled={!canRefund}
                  onChange={(e) => setRestock(e.target.checked)}
                />
                <span>
                  رجّع المنتج للمخزون
                  <small>شيل العلامة لو المنتج تالف أو مفتوح ومش هيتباع تاني.</small>
                </span>
              </label>
            )}

            <div className="prodTotalRow">
              <span>هيرجع للعميل</span>
              <strong className="rfNeg">
                {money(p ? Number(amount) || 0 : saleTotal)}
              </strong>
            </div>

            <div className="capSaveRow">
              <button type="button" className="capSaveBtn" onClick={onClose}>
                إلغاء
              </button>
              <button
                type="button"
                className="capPublishBtn rfDangerBtn"
                disabled={!canRefund || saving}
                onClick={submit}
              >
                {saving ? "جاري التسجيل..." : "تأكيد المرتجع"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default RefundModal;
