import { FormEvent, useState } from "react";
import { toastWithReceipt } from "../utils/receiptToast";
import PaymentServices from "../services/PaymentServices";
import { methodOptions } from "../utils/Paymentutils";
import { num, SubscriptionRow } from "../utils/TraineeDetailUtils";

interface Props {
  subscription: SubscriptionRow;
  remaining: number;
  onClose: () => void;
  onSaved: () => void;
}

const QuickPaymentPanel = ({
  subscription,
  remaining,
  onClose,
  onSaved,
}: Props) => {
  const [amount, setAmount] = useState(String(remaining));
  const [method, setMethod] = useState(methodOptions[0].value);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");

    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) {
      setError("اكتب مبلغ صحيح");
      return;
    }
    if (value > remaining) {
      setError(`المبلغ أكبر من المتبقي (${num(remaining)} ج.م)`);
      return;
    }

    try {
      setSaving(true);
      const res = await PaymentServices.savePayment({
        subscriptionId: subscription.id,
        amount: value,
        paymentMethod: method,
        notes: note.trim(),
      });
      toastWithReceipt("تم تسجيل الدفعة", res?.data?.id);
      onSaved();
      onClose();
    } catch (err: any) {
      const data = err?.response?.data;
      setError(
        typeof data === "string" && data ? data : data?.message ?? "حدث خطأ أثناء حفظ الدفعة",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="quickPayOverlay" onClick={onClose}>
      <form
        className="quickPayCard"
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        noValidate
      >
        <h3>تسجيل دفعة — {subscription.planName}</h3>
        <p className="mdHint">المتبقي: {num(remaining)} ج.م</p>

        <div className="mdField">
          <label htmlFor="qpAmount">المبلغ</label>
          <input
            id="qpAmount"
            type="number"
            min={1}
            max={remaining}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>

        <div className="mdField">
          <label htmlFor="qpMethod">الطريقة</label>
          <select
            id="qpMethod"
            value={method}
            onChange={(e) => setMethod(e.target.value)}
          >
            {methodOptions.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </div>

        <div className="mdField">
          <label htmlFor="qpNote">ملاحظة</label>
          <input
            id="qpNote"
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>

        {error && (
          <div className="mdMsg danger" role="alert">
            {error}
          </div>
        )}

        <div className="quickPayActions">
          <button type="submit" className="mdPrimaryBtn" disabled={saving}>
            {saving ? "جاري الحفظ..." : "حفظ الدفعة"}
          </button>
          <button type="button" className="mdOutlineBtn" onClick={onClose}>
            إلغاء
          </button>
        </div>
      </form>
    </div>
  );
};

export default QuickPaymentPanel;
