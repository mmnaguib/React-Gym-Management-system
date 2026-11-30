import { FormEvent, useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { BadgePercent, Pause, Pencil, Play, Plus, Trash2 } from "lucide-react";
import OfferServices, {
  Offer,
  OfferDiscountType,
  OfferForm,
  offerStatusMeta,
} from "../services/OfferServices";
import PlanServices, { IPlan } from "../services/Plan";
import { canEdit } from "../utils/Auth";
import { todayIso } from "../utils/reportUtils";
import "../assets/css/business.css";
import { countText, DAYS, SUBSCRIPTIONS } from "../utils/arabic";

const num = (n: number) =>
  n.toLocaleString("ar-EG", { maximumFractionDigits: 2 });
const fmt = (iso: string) =>
  new Date(`${iso.slice(0, 10)}T00:00:00`).toLocaleDateString("ar-EG", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });

const addDays = (iso: string, days: number) => {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const durationPresets = [
  { days: 1, label: "يوم واحد" },
  { days: 3, label: "٣ أيام" },
  { days: 7, label: "أسبوع" },
  { days: 14, label: "أسبوعين" },
  { days: 30, label: "شهر" },
];

const emptyForm = (): OfferForm => ({
  name: "",
  planId: null,
  discountType: "Percent",
  value: 20,
  startDate: todayIso(),
  endDate: addDays(todayIso(), 2),
  isActive: true,
});

/** عروض الباقات لفترة محددة (مثلاً خصم ٢٠٪ لمدة ٣ أيام) */
const Offers = () => {
  const [offers, setOffers] = useState<Offer[]>([]);
  const [plans, setPlans] = useState<IPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Offer | null>(null);
  const [form, setForm] = useState<OfferForm>(emptyForm());
  const [saving, setSaving] = useState(false);
  const canManage = canEdit("Offers");

  const load = () => {
    setLoading(true);
    OfferServices.getAll()
      .then(setOffers)
      .catch(() => toast.error("تعذر تحميل العروض"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    PlanServices.getPlans(false)
      .then(setPlans)
      .catch(() => setPlans([]));
  }, []);

  const running = offers.filter((o) => o.status === "Running");

  const selectedPlan = plans.find((p) => p.id === form.planId);
  const previewPrice = useMemo(() => {
    if (!selectedPlan) return null;
    const d =
      form.discountType === "Percent"
        ? (selectedPlan.price * form.value) / 100
        : form.value;
    return Math.max(0, selectedPlan.price - Math.min(d, selectedPlan.price));
  }, [selectedPlan, form.discountType, form.value]);

  const days =
    form.endDate && form.endDate >= form.startDate
      ? Math.round(
          (new Date(form.endDate).getTime() -
            new Date(form.startDate).getTime()) /
            86400000,
        ) + 1
      : 0;

  const openNew = () => {
    setEditing(null);
    setForm(emptyForm());
    setShowForm(true);
  };

  const openEdit = (o: Offer) => {
    setEditing(o);
    setForm({
      name: o.name,
      planId: o.planId,
      discountType: o.discountType,
      value: o.value,
      startDate: o.startDate,
      endDate: o.endDate,
      isActive: o.isActive,
    });
    setShowForm(true);
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return toast.error("اكتب اسم العرض");
    if (!(form.value > 0)) return toast.error("قيمة الخصم لازم تكون أكبر من صفر");
    if (form.discountType === "Percent" && form.value > 100)
      return toast.error("النسبة مينفعش تزيد عن ١٠٠٪");
    if (!form.endDate || form.endDate < form.startDate)
      return toast.error("تاريخ النهاية قبل البداية");
    setSaving(true);
    try {
      const payload = { ...form, name: form.name.trim() };
      const res = editing
        ? await OfferServices.update(editing.id, payload)
        : await OfferServices.create(payload);
      toast.success(res.message ?? "تم الحفظ");
      setShowForm(false);
      load();
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "تعذر حفظ العرض");
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (o: Offer) => {
    try {
      const res = await OfferServices.toggle(o.id);
      toast.success(res.message);
      load();
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "تعذر التعديل");
    }
  };

  const remove = async (o: Offer) => {
    if (!window.confirm(`حذف عرض "${o.name}"؟`)) return;
    try {
      const res = await OfferServices.remove(o.id);
      toast.success(res.message);
      load();
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "تعذر الحذف");
    }
  };

  return (
    <div className="bizPage">
      <header className="bizHeader">
        <div>
          <h1>العروض</h1>
          <p>
            خصم على باقة أو كل الباقات لفترة محددة — بيتطبق تلقائي على الاشتراك
            الجديد والتجديد وتغيير الباقة طول ما العرض شغال.
          </p>
        </div>
        {canManage && (
          <div className="bizActions">
            <button type="button" className="bizBtn primary" onClick={openNew}>
              <Plus size={18} />
              عرض جديد
            </button>
          </div>
        )}
      </header>

      <div className="bizStats">
        <div className="bizStat accent">
          <span className="label">
            <BadgePercent size={16} /> عروض شغالة دلوقتي
          </span>
          <span className="value">{num(running.length)}</span>
          <span className="hint">
            {running.length > 0
              ? running.map((o) => `${o.name} (${o.discountLabel})`).join(" · ")
              : "مفيش عرض شغال"}
          </span>
        </div>
        <div className="bizStat">
          <span className="label">اشتراكات بعروض</span>
          <span className="value">
            {num(offers.reduce((s, o) => s + o.usedCount, 0))}
          </span>
        </div>
        <div className="bizStat">
          <span className="label">إجمالي الخصومات</span>
          <span className="value">
            {num(offers.reduce((s, o) => s + o.totalDiscount, 0))}
            <small>ج.م</small>
          </span>
        </div>
      </div>

      <div className="bizCard">
        {loading ? (
          <div className="bizSkeleton" />
        ) : offers.length === 0 ? (
          <div className="bizEmpty">
            <BadgePercent size={40} />
            <h4>مفيش عروض لسه</h4>
            <p>مثلاً: خصم ٢٠٪ على الباقة الشهرية لمدة ٣ أيام.</p>
          </div>
        ) : (
          <div className="bizTableWrap">
            <table className="bizTable">
              <thead>
                <tr>
                  <th>العرض</th>
                  <th>الباقة</th>
                  <th>الخصم</th>
                  <th>الفترة</th>
                  <th>الحالة</th>
                  <th>استخدام</th>
                  {canManage && <th aria-label="إجراءات" />}
                </tr>
              </thead>
              <tbody>
                {offers.map((o) => (
                  <tr key={o.id}>
                    <td>
                      <strong>{o.name}</strong>
                      <div className="sub" style={{ fontSize: 12 }}>
                        {o.staffName}
                      </div>
                    </td>
                    <td>{o.planName}</td>
                    <td>
                      <span className="bizBadge success">{o.discountLabel}</span>
                      {o.priceAfter != null && (
                        <div className="sub" style={{ fontSize: 12 }}>
                          السعر بعد العرض {num(o.priceAfter)} ج.م
                        </div>
                      )}
                    </td>
                    <td className="sub">
                      {fmt(o.startDate)} ← {fmt(o.endDate)}
                      <div style={{ fontSize: 12 }}>
                        {countText(o.days, DAYS)}
                        {o.status === "Running" && ` · فاضل ${num(o.daysLeft)}`}
                      </div>
                    </td>
                    <td>
                      <span className={`bizBadge ${offerStatusMeta[o.status].cls}`}>
                        {offerStatusMeta[o.status].label}
                      </span>
                    </td>
                    <td className="sub">
                      {countText(o.usedCount, SUBSCRIPTIONS)}
                      {o.totalDiscount > 0 && (
                        <div style={{ fontSize: 12 }}>
                          خصومات {num(o.totalDiscount)} ج.م
                        </div>
                      )}
                    </td>
                    {canManage && (
                      <td>
                        <div className="rowActions">
                          <button
                            type="button"
                            className="bizBtn ghost"
                            title="تعديل"
                            aria-label="تعديل"
                            onClick={() => openEdit(o)}
                          >
                            <Pencil size={16} />
                          </button>
                          {o.status !== "Ended" && (
                            <button
                              type="button"
                              className="bizBtn ghost"
                              title={o.isActive ? "إيقاف" : "تشغيل"}
                              aria-label={o.isActive ? "إيقاف" : "تشغيل"}
                              onClick={() => toggle(o)}
                            >
                              {o.isActive ? <Pause size={16} /> : <Play size={16} />}
                            </button>
                          )}
                          <button
                            type="button"
                            className="bizBtn danger"
                            title="حذف"
                            aria-label="حذف"
                            onClick={() => remove(o)}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showForm && (
        <div className="bizOverlay" onClick={() => !saving && setShowForm(false)}>
          <form className="bizModal" onSubmit={save} onClick={(e) => e.stopPropagation()}>
            <h2>{editing ? "تعديل عرض" : "عرض جديد"}</h2>
            <div className="bizModalGrid">
              <div className="bizField full">
                <label htmlFor="ofName">اسم العرض</label>
                <input
                  id="ofName"
                  maxLength={100}
                  placeholder="مثلاً: عرض العيد"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="bizField full">
                <label htmlFor="ofPlan">الباقة</label>
                <select
                  id="ofPlan"
                  value={form.planId ?? ""}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      planId: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                >
                  <option value="">كل الباقات</option>
                  {plans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — {num(p.price)} ج.م
                    </option>
                  ))}
                </select>
              </div>
              <div className="bizField">
                <label htmlFor="ofType">نوع الخصم</label>
                <select
                  id="ofType"
                  value={form.discountType}
                  onChange={(e) =>
                    setForm({ ...form, discountType: e.target.value as OfferDiscountType })
                  }
                >
                  <option value="Percent">نسبة ٪</option>
                  <option value="Amount">مبلغ ثابت (ج.م)</option>
                </select>
              </div>
              <div className="bizField">
                <label htmlFor="ofValue">
                  {form.discountType === "Percent" ? "النسبة ٪" : "المبلغ (ج.م)"}
                </label>
                <input
                  id="ofValue"
                  type="number"
                  min={0.01}
                  max={form.discountType === "Percent" ? 100 : undefined}
                  step="0.01"
                  value={form.value || ""}
                  onChange={(e) => setForm({ ...form, value: Number(e.target.value) })}
                />
              </div>
              <div className="bizField">
                <label htmlFor="ofStart">من</label>
                <input
                  id="ofStart"
                  type="date"
                  value={form.startDate}
                  onChange={(e) => {
                    const start = e.target.value;
                    setForm({
                      ...form,
                      startDate: start,
                      endDate: !form.endDate || form.endDate < start ? start : form.endDate,
                    });
                  }}
                />
              </div>
              <div className="bizField">
                <label htmlFor="ofEnd">إلى (شامل)</label>
                <input
                  id="ofEnd"
                  type="date"
                  min={form.startDate}
                  value={form.endDate ?? ""}
                  onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                />
              </div>
              <div className="bizField full">
                <label>مدة سريعة</label>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {durationPresets.map((d) => (
                    <button
                      key={d.days}
                      type="button"
                      className={`bizBtn sm ${days === d.days ? "primary" : "outline"}`}
                      onClick={() =>
                        setForm({ ...form, endDate: addDays(form.startDate, d.days - 1) })
                      }
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="bizSummaryBox">
              <div>
                <span>المدة</span>
                <strong>{num(days)} يوم</strong>
              </div>
              {selectedPlan && previewPrice != null && (
                <div>
                  <span>سعر {selectedPlan.name}</span>
                  <strong>
                    {num(selectedPlan.price)} ← {num(previewPrice)} ج.م
                  </strong>
                </div>
              )}
            </div>

            <div className="bizModalFooter">
              <button type="submit" className="bizBtn primary" disabled={saving}>
                {saving ? "جاري الحفظ..." : "حفظ"}
              </button>
              <button
                type="button"
                className="bizBtn outline"
                disabled={saving}
                onClick={() => setShowForm(false)}
              >
                إلغاء
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default Offers;
