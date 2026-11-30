import { FormEvent, useState } from "react";
import { toast } from "react-toastify";
import SubscrioptionServices, { RenewalRow } from "../services/Subscrioption";
import { methodOptions } from "../utils/Paymentutils";
import { toastWithReceipt } from "../utils/receiptToast";
import "../assets/css/business.css";

interface Props {
  row: RenewalRow;
  onClose: () => void;
  onDone: () => void;
}

const num = (n: number) => n.toLocaleString("ar-EG", { maximumFractionDigits: 2 });

// تجديد اشتراك بنفس الباقة + تسجيل دفعة اختيارية مع التجديد
const RenewModal = ({ row, onClose, onDone }: Props) => {
  // السعر الافتراضي = سعر الباقة بعد العرض الشغال (لو فيه)
  const startPrice = row.offerPrice ?? row.planPrice;
  const [price, setPrice] = useState(startPrice);
  const [payment, setPayment] = useState(startPrice);
  const [method, setMethod] = useState("Cash");
  const [saving, setSaving] = useState(false);

  const remaining = Math.max(0, price - payment);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (price < 0 || price > row.planPrice) return toast.error("السعر لازم يكون أقل من أو يساوي سعر الباقة");
    if (payment < 0 || payment > price) return toast.error("المبلغ المدفوع أكبر من سعر الاشتراك");
    setSaving(true);
    try {
      const res = await SubscrioptionServices.renew(row.subscriptionId, {
        initialPayment: payment,
        paymentMethod: payment > 0 ? method : null,
        discountedPrice: price !== row.planPrice ? price : null,
      });
      toastWithReceipt(`تم تجديد اشتراك ${row.traineeName}`, res?.paymentId);
      onDone();
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "تعذر التجديد");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bizOverlay" onClick={() => !saving && onClose()}>
      <form className="bizModal" onSubmit={submit} onClick={(e) => e.stopPropagation()}>
        <h2>تجديد اشتراك</h2>
        <p className="modalSub">
          {row.traineeName} · باقة {row.planName}
        </p>

        {row.offerPrice != null && (
          <div className="bizBadge success" style={{ alignSelf: "flex-start" }}>
            عرض شغال{row.offerName ? `: ${row.offerName}` : ""} — {num(row.offerPrice)} ج.م بدل {num(row.planPrice)}
          </div>
        )}

        {row.remaining > 0 && (
          <div className="bizBadge warn" style={{ alignSelf: "flex-start" }}>
            عليه {num(row.remaining)} ج.م متبقية من الاشتراك الحالي
          </div>
        )}

        <div className="bizModalGrid">
          <div className="bizField">
            <label htmlFor="rPrice">سعر الاشتراك</label>
            <input
              id="rPrice"
              type="number"
              min={0}
              max={row.planPrice}
              step="0.01"
              value={price}
              onChange={(e) => {
                const v = Number(e.target.value);
                setPrice(v);
                if (payment > v) setPayment(v);
              }}
            />
          </div>
          <div className="bizField">
            <label htmlFor="rPay">المدفوع الآن</label>
            <input
              id="rPay"
              type="number"
              min={0}
              max={price}
              step="0.01"
              value={payment}
              onChange={(e) => setPayment(Number(e.target.value))}
            />
          </div>
          {payment > 0 && (
            <div className="bizField full">
              <label htmlFor="rMethod">طريقة الدفع</label>
              <select id="rMethod" value={method} onChange={(e) => setMethod(e.target.value)}>
                {methodOptions.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="bizSummaryBox">
          <div>
            <span>سعر الباقة</span>
            <strong>{num(row.planPrice)} ج.م</strong>
          </div>
          {price !== row.planPrice && (
            <div>
              <span>الخصم</span>
              <strong>{num(row.planPrice - price)} ج.م</strong>
            </div>
          )}
          <div>
            <span>المتبقي بعد الدفع</span>
            <strong>{num(remaining)} ج.م</strong>
          </div>
        </div>

        <div className="bizModalFooter">
          <button type="submit" className="bizBtn primary" disabled={saving}>
            {saving ? "جاري التجديد..." : "تأكيد التجديد"}
          </button>
          <button type="button" className="bizBtn outline" disabled={saving} onClick={onClose}>
            إلغاء
          </button>
        </div>
      </form>
    </div>
  );
};

export default RenewModal;
