import { FormEvent, useState } from "react";
import ParentServices from "../services/ParentServices";
import { methodOptions } from "../utils/Paymentutils";
import { num } from "../utils/TraineeDetailUtils";

interface Props {
  childId: number;
  subscriptionId: number;
  remaining: number;
  onClose: () => void;
  onSent: () => void;
}

const PaymentRequestForm = ({
  childId,
  subscriptionId,
  remaining,
  onClose,
  onSent,
}: Props) => {
  const [amount, setAmount] = useState(String(remaining));
  const [method, setMethod] = useState(methodOptions[0].value);
  const [notes, setNotes] = useState("");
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
      await ParentServices.requestPayment(childId, {
        subscriptionId,
        amount: value,
        paymentMethod: method,
        notes: notes.trim(),
      });
      onSent();
      onClose();
    } catch (err: any) {
      const data = err?.response?.data;
      setError(
        typeof data?.message === "string" && data.message
          ? data.message
          : "تعذر إرسال الطلب",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="ppOverlay" onClick={onClose}>
      <form
        className="ppPayCard"
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        noValidate
      >
        <h3>طلب سداد</h3>
        <p className="ppHint">
          المتبقي: {num(remaining)} ج.م — الطلب هيتراجع من إدارة الجيم قبل ما
          يتأكد
        </p>

        <div className="ppField">
          <label htmlFor="reqAmount">المبلغ</label>
          <input
            id="reqAmount"
            type="number"
            min={1}
            max={remaining}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>

        <div className="ppField">
          <label htmlFor="reqMethod">طريقة الدفع</label>
          <select
            id="reqMethod"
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

        <div className="ppField">
          <label htmlFor="reqNotes">ملاحظة (اختياري)</label>
          <input
            id="reqNotes"
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        {error && <div className="ppMsg danger">{error}</div>}

        <div className="ppPayActions">
          <button type="submit" className="ppPrimaryBtn" disabled={saving}>
            {saving ? "جاري الإرسال..." : "إرسال الطلب"}
          </button>
          <button type="button" className="ppOutlineBtn" onClick={onClose}>
            إلغاء
          </button>
        </div>
      </form>
    </div>
  );
};

export default PaymentRequestForm;
