import React, { useEffect, useMemo, useRef, useState } from "react";
import PlanServices, { IPlan } from "../services/Plan";
import { toast } from "react-toastify";
import "../assets/css/plan.css";
import { Pencil, Power } from "lucide-react";
import SubscriptionsTable from "../components/SubscriptionsTable";
import { canEdit } from "../utils/Auth";

const WEEKS_PER_MONTH = 4;
const BASE_DURATIONS = [1, 3, 6, 12];

const n = (v: number) => v.toLocaleString("ar-EG");

const durationLabel = (m: number) =>
  m === 1 ? "شهري" : m === 12 ? "سنوي" : m === 2 ? "شهرين" : `${n(m)} شهور`;

const monthsText = (m: number) =>
  m === 1
    ? "شهر واحد"
    : m === 2
      ? "شهرين"
      : m <= 10
        ? `${n(m)} شهور`
        : `${n(m)} شهرًا`;

const sessionsLabel = (w: number | null) =>
  w === null
    ? "حصص غير محدودة"
    : w === 1
      ? "حصة واحدة أسبوعيًا"
      : w === 2
        ? "حصتان أسبوعيًا"
        : `${n(w)} حصص أسبوعيًا`;

const Plans = () => {
  const formRef = useRef<HTMLFormElement>(null);
  const [plans, setPlans] = useState<IPlan[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [nameSuffix, setNameSuffix] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [durationInMonths, setDurationInMonths] = useState("1");
  const [sessionsPerWeek, setSessionsPerWeek] = useState(""); // فاضي = غير محدودة
  const [freezeDaysAllowed, setFreezeDaysAllowed] = useState("0");
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  // ViewRenew: عرض الباقات وتجديد الاشتراكات بس — من غير إضافة/تعديل/إيقاف باقات
  const canManage = canEdit("Plans");

  const weekly = sessionsPerWeek ? Number(sessionsPerWeek) : null;
  const months = Number(durationInMonths);

  // الاسم يتبني تلقائيًا من الاختيارات
  const autoName = useMemo(() => {
    const base = `${durationLabel(months)} — ${sessionsLabel(weekly)}`;
    const suffix = nameSuffix.trim();
    return suffix ? `${base} (${suffix})` : base;
  }, [months, weekly, nameSuffix]);

  // إجمالي الحصص يتحسب تلقائيًا
  const totalSessions = weekly ? weekly * WEEKS_PER_MONTH * months : null;

  const durationOptions = useMemo(
    () =>
      BASE_DURATIONS.includes(months)
        ? BASE_DURATIONS
        : [...BASE_DURATIONS, months].sort((a, b) => a - b),
    [months],
  );

  const getPlans = async () => {
    try {
      setPlans(await PlanServices.getPlans(true));
    } catch {
      toast.error("تعذر تحميل الباقات");
    }
  };

  useEffect(() => {
    getPlans();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setNameSuffix("");
    setDescription("");
    setPrice("");
    setDurationInMonths("1");
    setSessionsPerWeek("");
    setFreezeDaysAllowed("0");
    setIsActive(true);
  };

  const startEdit = (p: IPlan) => {
    setEditingId(p.id ?? null);
    setNameSuffix("");
    setDescription(p.description ?? "");
    setPrice(String(p.price));
    setDurationInMonths(String(p.durationInMonths));
    setSessionsPerWeek(p.sessionsPerWeek ? String(p.sessionsPerWeek) : "");
    setFreezeDaysAllowed(String(p.freezeDaysAllowed));
    setIsActive(p.isActive);
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const savePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const data: IPlan = {
        name: autoName,
        description: description.trim() || undefined,
        price: Number(price),
        durationInMonths: months,
        sessionsPerWeek: weekly,
        totalSessions,
        freezeDaysAllowed: Number(freezeDaysAllowed) || 0,
        isActive,
      };
      const res = editingId
        ? await PlanServices.updatePlan(editingId, data) // عدّل الاسم لو مختلف عندك
        : await PlanServices.createPlan(data);
      toast.success(
        res?.data?.message ??
          (editingId ? "تم تعديل الباقة" : "تم إضافة الباقة"),
      );
      resetForm();
      getPlans();
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message ?? "تعذر حفظ الباقة، راجع البيانات",
      );
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (p: IPlan) => {
    if (
      p.isActive &&
      !window.confirm(`إيقاف باقة "${p.name}"؟ الاشتراكات الحالية هتفضل شغالة.`)
    )
      return;
    try {
      const res = await PlanServices.updatePlan(p.id!, {
        ...p,
        isActive: !p.isActive,
      });
      toast.success(
        res?.data?.message ??
          (p.isActive ? "تم إيقاف الباقة" : "تم تفعيل الباقة"),
      );
      getPlans();
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message ?? "تعذر حفظ الباقة، راجع البيانات",
      );
    }
  };

  return (
    <div className="plans-page">
      <header className="plans-header">
        <h1>الباقات والاشتراكات</h1>
        <p>أنواع الاشتراك وأسعارها، ومتابعة اشتراكات العملاء.</p>
      </header>

      <div className="plans-layout">
        <section className="plans-list-section">
          <h2>الباقات</h2>
          <div className="plans-grid">
            {plans.map((p) => (
              <article className="plan-card" key={p.id}>
                <div className="plan-card-top">
                  <h3>{p.name}</h3>
                  <span
                    className={
                      p.isActive ? "badge badge-ok" : "badge badge-off"
                    }
                  >
                    {p.isActive ? "مفعّلة" : "موقوفة"}
                  </span>
                </div>
                <div className="plan-price">
                  {n(p.price)} <small>ج.م</small>
                </div>
                <ul className="plan-details">
                  <li>المدة: {monthsText(p.durationInMonths)}</li>
                  <li>
                    الحصص:{" "}
                    {p.totalSessions
                      ? `${n(p.totalSessions)} حصة (${n(p.sessionsPerWeek ?? 0)} أسبوعيًا)`
                      : "غير محدودة"}
                  </li>
                  <li>
                    التجميد:{" "}
                    {p.freezeDaysAllowed > 0
                      ? `حتى ${n(p.freezeDaysAllowed)} يوم`
                      : "غير متاح"}
                  </li>
                  {p.description && <li>{p.description}</li>}
                </ul>
                {canManage && (
                  <div className="plan-actions">
                    <button
                      type="button"
                      className="icon-btn"
                      title="تعديل"
                      aria-label="تعديل الباقة"
                      onClick={() => startEdit(p)}
                    >
                      <Pencil size={18} />
                    </button>
                    <button
                      type="button"
                      className={
                        p.isActive
                          ? "icon-btn icon-btn-danger"
                          : "icon-btn icon-btn-ok"
                      }
                      title={p.isActive ? "إيقاف الباقة" : "تفعيل الباقة"}
                      aria-label={p.isActive ? "إيقاف الباقة" : "تفعيل الباقة"}
                      onClick={() => toggleActive(p)}
                    >
                      <Power size={18} />
                    </button>
                  </div>
                )}
              </article>
            ))}
            {plans.length === 0 && (
              <p className="plans-empty">لا توجد باقات بعد.</p>
            )}
          </div>
        </section>

        {canManage && (
          <form className="plan-form" onSubmit={savePlan} ref={formRef}>
            <h2>{editingId ? "تعديل الباقة" : "باقة جديدة"}</h2>

            <div className="field">
              <label htmlFor="autoName">اسم الباقة (تلقائي)</label>
              <input
                id="autoName"
                type="text"
                readOnly
                className="readonly"
                value={autoName}
              />
            </div>

            <div className="field">
              <label htmlFor="suffix">تسمية إضافية (اختياري)</label>
              <input
                id="suffix"
                type="text"
                maxLength={30}
                placeholder="مثال: VIP"
                value={nameSuffix}
                onChange={(e) => setNameSuffix(e.target.value)}
              />
            </div>

            <div className="field-row">
              <div className="field">
                <label htmlFor="duration">المدة</label>
                <select
                  id="duration"
                  value={durationInMonths}
                  onChange={(e) => setDurationInMonths(e.target.value)}
                >
                  {durationOptions.map((m) => (
                    <option key={m} value={m}>
                      {monthsText(m)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="price">السعر (ج.م)</label>
                <input
                  id="price"
                  type="number"
                  min={0}
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                />
              </div>
            </div>

            <div className="field-row">
              <div className="field">
                <label htmlFor="weekly">حصص في الأسبوع</label>
                <select
                  id="weekly"
                  value={sessionsPerWeek}
                  onChange={(e) => setSessionsPerWeek(e.target.value)}
                >
                  <option value="">غير محدودة</option>
                  {[1, 2, 3, 4, 5, 6, 7].map((v) => (
                    <option key={v} value={v}>
                      {n(v)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="total">إجمالي الحصص</label>
                <input
                  id="total"
                  type="text"
                  readOnly
                  className="readonly"
                  value={totalSessions ? n(totalSessions) : "غير محدودة"}
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="freeze">أيام التجميد المسموحة</label>
              <input
                id="freeze"
                type="number"
                min={0}
                max={365}
                value={freezeDaysAllowed}
                onChange={(e) => setFreezeDaysAllowed(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="description">وصف (اختياري)</label>
              <textarea
                id="description"
                rows={2}
                maxLength={500}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <label className="check">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
              />
              الباقة مفعّلة
            </label>

            <button type="submit" className="btn-primary" disabled={saving}>
              {saving
                ? "جارٍ الحفظ..."
                : editingId
                  ? "حفظ التعديلات"
                  : "حفظ الباقة"}
            </button>
            {editingId && (
              <button
                type="button"
                className="btn-outline btn-block"
                onClick={resetForm}
              >
                إلغاء التعديل
              </button>
            )}
          </form>
        )}
      </div>

      <SubscriptionsTable />
    </div>
  );
};

export default Plans;
