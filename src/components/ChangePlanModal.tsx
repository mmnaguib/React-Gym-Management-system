import { FormEvent, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { ArrowDownCircle, ArrowUpCircle, RefreshCw } from "lucide-react";
import PlanServices, { IPlan, effectivePrice } from "../services/Plan";
import SubscrioptionServices, {
  ChangePlanPreview,
} from "../services/Subscrioption";
import { methodOptions } from "../utils/Paymentutils";
import { toastWithReceipt } from "../utils/receiptToast";
import "../assets/css/business.css";

interface Props {
  subscriptionId: number;
  currentPlanId: number;
  title?: string; // اسم العميل/الباقة في العنوان
  onClose: () => void;
  onDone: () => void;
}

const num = (n: number) =>
  n.toLocaleString("ar-EG", { maximumFractionDigits: 2 });
const fmt = (iso: string) =>
  new Date(`${iso.slice(0, 10)}T00:00:00`).toLocaleDateString("ar-EG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

const typeMeta = {
  Upgrade: { label: "ترقية", icon: ArrowUpCircle, cls: "success" },
  Downgrade: { label: "تخفيض", icon: ArrowDownCircle, cls: "warn" },
  Change: { label: "تغيير", icon: RefreshCw, cls: "info" },
} as const;

/** ترقية أو تخفيض باقة اشتراك ساري — بيعرض الفرق قبل التأكيد */
const ChangePlanModal = ({
  subscriptionId,
  currentPlanId,
  title,
  onClose,
  onDone,
}: Props) => {
  const [plans, setPlans] = useState<IPlan[]>([]);
  const [newPlanId, setNewPlanId] = useState<number | "">("");
  const [keepStart, setKeepStart] = useState(true);
  const [customPrice, setCustomPrice] = useState<string>("");
  const [preview, setPreview] = useState<ChangePlanPreview | null>(null);
  const [previewError, setPreviewError] = useState("");
  const [payment, setPayment] = useState(0);
  const [method, setMethod] = useState("Cash");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    PlanServices.getPlans(false)
      .then((list: IPlan[]) =>
        setPlans(list.filter((p) => p.id !== currentPlanId)),
      )
      .catch(() => toast.error("تعذر تحميل الباقات"));
  }, [currentPlanId]);

  const selected = plans.find((p) => p.id === newPlanId);
  const manualPrice =
    customPrice.trim() === "" ? null : Number(customPrice.trim());

  // معاينة الفرق كل ما يتغير الاختيار
  useEffect(() => {
    if (!newPlanId) {
      setPreview(null);
      return;
    }
    if (manualPrice != null && !Number.isFinite(manualPrice)) return;
    let active = true;
    setPreviewError("");
    SubscrioptionServices.previewChangePlan(subscriptionId, {
      newPlanId: Number(newPlanId),
      newPrice: manualPrice,
      keepStartDate: keepStart,
      payment: 0,
    })
      .then((p) => {
        if (!active) return;
        setPreview(p);
        setPayment(Math.max(0, p.balance));
      })
      .catch((err) => {
        if (!active) return;
        setPreview(null);
        setPreviewError(err?.response?.data?.message ?? "تعذر حساب الفرق");
      });
    return () => {
      active = false;
    };
  }, [subscriptionId, newPlanId, keepStart, manualPrice]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!preview || !newPlanId) return toast.error("اختار الباقة الجديدة");
    if (payment < 0 || payment > Math.max(0, preview.balance))
      return toast.error(
        `المبلغ لازم يكون بين ٠ و ${num(Math.max(0, preview.balance))}`,
      );
    setSaving(true);
    try {
      const res = await SubscrioptionServices.changePlan(subscriptionId, {
        newPlanId: Number(newPlanId),
        newPrice: manualPrice,
        keepStartDate: keepStart,
        payment,
        paymentMethod: payment > 0 ? method : null,
        notes: notes.trim() || undefined,
      });
      toastWithReceipt(res.message ?? "تم تغيير الباقة", res.paymentId);
      onDone();
      onClose();
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "تعذر تغيير الباقة");
    } finally {
      setSaving(false);
    }
  };

  const meta = preview ? typeMeta[preview.type] : null;

  return (
    <div className="bizOverlay" onClick={() => !saving && onClose()}>
      <form
        className="bizModal"
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
      >
        <h2>ترقية / تخفيض الباقة</h2>
        {title && <p className="modalSub">{title}</p>}

        <div className="bizModalGrid">
          <div className="bizField full">
            <label htmlFor="cpPlan">الباقة الجديدة</label>
            <select
              id="cpPlan"
              value={newPlanId}
              onChange={(e) =>
                setNewPlanId(e.target.value ? Number(e.target.value) : "")
              }
            >
              <option value="">— اختار —</option>
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — {num(effectivePrice(p))} ج.م
                  {p.offer ? ` (عرض ${p.offer.discountLabel})` : ""}
                </option>
              ))}
            </select>
          </div>

          <div className="bizField">
            <label htmlFor="cpStart">المدة تتحسب من</label>
            <select
              id="cpStart"
              value={keepStart ? "keep" : "today"}
              onChange={(e) => setKeepStart(e.target.value === "keep")}
            >
              <option value="keep">بداية الاشتراك الحالي</option>
              <option value="today">النهارده (اشتراك جديد بالكامل)</option>
            </select>
          </div>

          <div className="bizField">
            <label htmlFor="cpPrice">سعر خاص (اختياري)</label>
            <input
              id="cpPrice"
              type="number"
              min={0}
              max={selected?.price}
              step="0.01"
              placeholder={selected ? num(effectivePrice(selected)) : ""}
              value={customPrice}
              onChange={(e) => setCustomPrice(e.target.value)}
            />
          </div>
        </div>

        {previewError && (
          <div className="bizBadge danger" style={{ alignSelf: "stretch" }}>
            {previewError}
          </div>
        )}

        {preview && meta && (
          <>
            <div
              className={`bizBadge ${meta.cls}`}
              style={{ alignSelf: "flex-start", display: "inline-flex", gap: 6 }}
            >
              <meta.icon size={16} /> {meta.label}: {preview.oldPlan.name} ←{" "}
              {preview.newPlan.name}
            </div>

            <div className="bizSummaryBox">
              <div>
                <span>السعر القديم</span>
                <strong>{num(preview.oldPlan.price)} ج.م</strong>
              </div>
              <div>
                <span>السعر الجديد</span>
                <strong>
                  {num(preview.newPlan.price)} ج.م
                  {preview.discount > 0 && (
                    <small> (خصم {num(preview.discount)})</small>
                  )}
                </strong>
              </div>
              <div>
                <span>المدفوع لحد دلوقتي</span>
                <strong>{num(preview.paid)} ج.م</strong>
              </div>
              <div>
                <span>{preview.balance >= 0 ? "عليه" : "ليه (رصيد زيادة)"}</span>
                <strong>{num(Math.abs(preview.balance))} ج.م</strong>
              </div>
              <div>
                <span>النهاية</span>
                <strong>
                  {fmt(preview.oldPlan.endDate)} ← {fmt(preview.newPlan.endDate)}
                </strong>
              </div>
              <div>
                <span>الحصص المتبقية</span>
                <strong>
                  {preview.newPlan.totalSessions == null
                    ? "غير محدودة"
                    : `${num(preview.newPlan.remainingSessions ?? 0)} من ${num(
                        preview.newPlan.totalSessions,
                      )}`}
                </strong>
              </div>
            </div>

            {preview.balance < 0 && (
              <p className="modalSub">
                بعد التخفيض العميل ليه {num(-preview.balance)} ج.م — تقدر
                ترجعهاله من "مرتجع" على دفعته في صفحة المدفوعات.
              </p>
            )}

            {preview.balance > 0 && (
              <div className="bizModalGrid">
                <div className="bizField">
                  <label htmlFor="cpPay">المدفوع الآن</label>
                  <input
                    id="cpPay"
                    type="number"
                    min={0}
                    max={preview.balance}
                    step="0.01"
                    value={payment}
                    onChange={(e) => setPayment(Number(e.target.value))}
                  />
                </div>
                {payment > 0 && (
                  <div className="bizField">
                    <label htmlFor="cpMethod">طريقة الدفع</label>
                    <select
                      id="cpMethod"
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
                )}
              </div>
            )}

            <div className="bizField full">
              <label htmlFor="cpNotes">ملاحظات (اختياري)</label>
              <input
                id="cpNotes"
                maxLength={300}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </>
        )}

        <div className="bizModalFooter">
          <button
            type="submit"
            className="bizBtn primary"
            disabled={saving || !preview}
          >
            {saving ? "جاري الحفظ..." : "تأكيد التغيير"}
          </button>
          <button
            type="button"
            className="bizBtn outline"
            disabled={saving}
            onClick={onClose}
          >
            إلغاء
          </button>
        </div>
      </form>
    </div>
  );
};

export default ChangePlanModal;
