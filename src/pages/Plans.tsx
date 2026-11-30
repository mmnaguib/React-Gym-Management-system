import React, { useEffect, useMemo, useRef, useState } from "react";
import PlanServices, { IPlan, PlanDurationUnit } from "../services/Plan";
import { toast } from "react-toastify";
import "../assets/css/plan.css";
import { Pencil, Power } from "lucide-react";
import SubscriptionsTable from "../components/SubscriptionsTable";
import { canEdit } from "../utils/Auth";
import {
  arNum,
  countText,
  DAYS,
  durationAdjective,
  durationText,
  SESSIONS,
} from "../utils/arabic";

type SessionsMode = "unlimited" | "weekly" | "total";

const n = (v: number) => arNum(v, 0);

const unitOptions: { value: PlanDurationUnit; label: string }[] = [
  { value: "Day", label: "يوم" },
  { value: "Week", label: "أسبوع" },
  { value: "Month", label: "شهر" },
];

// اختيارات سريعة للمدة (مش إجبارية — تقدر تكتب أي مدة)
const presets: { label: string; value: number; unit: PlanDurationUnit; sessions?: number }[] = [
  { label: "حصة واحدة", value: 1, unit: "Day", sessions: 1 },
  { label: "أسبوع", value: 1, unit: "Week" },
  { label: "أسبوعان", value: 2, unit: "Week" },
  { label: "شهر", value: 1, unit: "Month" },
  { label: "شهران", value: 2, unit: "Month" },
  { label: "٣ أشهر", value: 3, unit: "Month" },
  { label: "٦ أشهر", value: 6, unit: "Month" },
  { label: "سنة", value: 12, unit: "Month" },
];

const weeksOf = (value: number, unit: PlanDurationUnit) =>
  unit === "Day" ? Math.max(1, Math.ceil(value / 7)) : unit === "Week" ? value : value * 4;

const sessionsLabel = (mode: SessionsMode, weekly: number | null, total: number | null) =>
  mode === "unlimited"
    ? "حصص غير محدودة"
    : mode === "weekly" && weekly
      ? `${countText(weekly, SESSIONS)} أسبوعيًا`
      : total === 1
        ? "حصة واحدة"
        : total
          ? countText(total, SESSIONS)
          : "";

const Plans = () => {
  const formRef = useRef<HTMLFormElement>(null);
  const [plans, setPlans] = useState<IPlan[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [name, setName] = useState("");
  const [nameTouched, setNameTouched] = useState(false);
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [durationValue, setDurationValue] = useState("1");
  const [durationUnit, setDurationUnit] = useState<PlanDurationUnit>("Month");
  const [sessionsMode, setSessionsMode] = useState<SessionsMode>("unlimited");
  const [sessionsPerWeek, setSessionsPerWeek] = useState("3");
  const [totalSessionsInput, setTotalSessionsInput] = useState("12");
  const [freezeDaysAllowed, setFreezeDaysAllowed] = useState("0");
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  // ViewRenew: عرض الباقات وتجديد الاشتراكات بس — من غير إضافة/تعديل/إيقاف باقات
  const canManage = canEdit("Plans");

  const value = Math.max(1, Number(durationValue) || 1);
  const weekly = sessionsMode === "weekly" ? Number(sessionsPerWeek) || null : null;

  // إجمالي الحصص: أسبوعي × عدد الأسابيع، أو رقم ثابت
  const totalSessions =
    sessionsMode === "weekly" && weekly
      ? weekly * weeksOf(value, durationUnit)
      : sessionsMode === "total"
        ? Math.max(1, Number(totalSessionsInput) || 1)
        : null;

  // اسم مقترح من الاختيارات — تقدر تكتب اسم تاني
  const suggestedName = useMemo(() => {
    if (totalSessions === 1 && durationUnit === "Day" && value === 1) return "حصة واحدة";
    const s = sessionsLabel(sessionsMode, weekly, totalSessions);
    return `${durationAdjective(value, durationUnit)} — ${s}`;
  }, [value, durationUnit, sessionsMode, weekly, totalSessions]);

  useEffect(() => {
    if (!nameTouched) setName(suggestedName);
  }, [suggestedName, nameTouched]);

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
    setName("");
    setNameTouched(false);
    setDescription("");
    setPrice("");
    setDurationValue("1");
    setDurationUnit("Month");
    setSessionsMode("unlimited");
    setSessionsPerWeek("3");
    setTotalSessionsInput("12");
    setFreezeDaysAllowed("0");
    setIsActive(true);
  };

  const applyPreset = (p: (typeof presets)[number]) => {
    setDurationValue(String(p.value));
    setDurationUnit(p.unit);
    if (p.sessions) {
      setSessionsMode("total");
      setTotalSessionsInput(String(p.sessions));
      setFreezeDaysAllowed("0");
    } else if (sessionsMode === "total" && totalSessionsInput === "1") {
      setSessionsMode("unlimited");
    }
  };

  const startEdit = (p: IPlan) => {
    setEditingId(p.id ?? null);
    setName(p.name);
    setNameTouched(true); // الاسم الحالي يفضل زي ما هو
    setDescription(p.description ?? "");
    setPrice(String(p.price));
    setDurationValue(String(p.durationInMonths));
    setDurationUnit((p.durationUnit as PlanDurationUnit) || "Month");
    if (p.sessionsPerWeek) {
      setSessionsMode("weekly");
      setSessionsPerWeek(String(p.sessionsPerWeek));
    } else if (p.totalSessions) {
      setSessionsMode("total");
      setTotalSessionsInput(String(p.totalSessions));
    } else setSessionsMode("unlimited");
    setFreezeDaysAllowed(String(p.freezeDaysAllowed));
    setIsActive(p.isActive);
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const savePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return toast.error("اكتب اسم الباقة");
    if (!(Number(price) >= 0) || price === "") return toast.error("اكتب السعر");
    setSaving(true);
    try {
      const data: IPlan = {
        name: name.trim(),
        description: description.trim() || undefined,
        price: Number(price),
        durationInMonths: value,
        durationUnit,
        sessionsPerWeek: weekly,
        totalSessions,
        freezeDaysAllowed: Number(freezeDaysAllowed) || 0,
        isActive,
      };
      const res = editingId
        ? await PlanServices.updatePlan(editingId, data)
        : await PlanServices.createPlan(data);
      toast.success(
        res?.data?.message ??
          (editingId ? "تم تعديل الباقة" : "تمت إضافة الباقة"),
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
                  <li>
                    المدة: {durationText(p.durationInMonths, p.durationUnit || "Month")}
                  </li>
                  <li>
                    الحصص:{" "}
                    {p.totalSessions
                      ? `${countText(p.totalSessions, SESSIONS)}${
                          p.sessionsPerWeek ? ` (${n(p.sessionsPerWeek)} أسبوعيًا)` : ""
                        }`
                      : "غير محدودة"}
                  </li>
                  <li>
                    التجميد:{" "}
                    {p.freezeDaysAllowed > 0
                      ? `حتى ${countText(p.freezeDaysAllowed, DAYS)}`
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
              <label>اختيار سريع</label>
              <div className="plan-presets">
                {presets.map((p) => {
                  const on =
                    value === p.value &&
                    durationUnit === p.unit &&
                    (!p.sessions || (sessionsMode === "total" && totalSessions === p.sessions));
                  return (
                    <button
                      key={p.label}
                      type="button"
                      className={on ? "chip chip-on" : "chip"}
                      onClick={() => applyPreset(p)}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="field-row">
              <div className="field">
                <label htmlFor="durValue">المدة</label>
                <input
                  id="durValue"
                  type="number"
                  min={1}
                  max={durationUnit === "Day" ? 366 : durationUnit === "Week" ? 104 : 36}
                  value={durationValue}
                  onChange={(e) => setDurationValue(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="durUnit">الوحدة</label>
                <select
                  id="durUnit"
                  value={durationUnit}
                  onChange={(e) => setDurationUnit(e.target.value as PlanDurationUnit)}
                >
                  {unitOptions.map((u) => (
                    <option key={u.value} value={u.value}>
                      {u.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <p className="plan-hint">= {durationText(value, durationUnit)}</p>

            <div className="field-row">
              <div className="field">
                <label htmlFor="sMode">الحصص</label>
                <select
                  id="sMode"
                  value={sessionsMode}
                  onChange={(e) => setSessionsMode(e.target.value as SessionsMode)}
                >
                  <option value="unlimited">غير محدودة</option>
                  <option value="weekly">عدد في الأسبوع</option>
                  <option value="total">عدد ثابت (مثلاً حصة واحدة)</option>
                </select>
              </div>
              {sessionsMode === "weekly" && (
                <div className="field">
                  <label htmlFor="weekly">حصص في الأسبوع</label>
                  <select
                    id="weekly"
                    value={sessionsPerWeek}
                    onChange={(e) => setSessionsPerWeek(e.target.value)}
                  >
                    {[1, 2, 3, 4, 5, 6, 7].map((v) => (
                      <option key={v} value={v}>
                        {n(v)}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              {sessionsMode === "total" && (
                <div className="field">
                  <label htmlFor="total">عدد الحصص</label>
                  <input
                    id="total"
                    type="number"
                    min={1}
                    max={1000}
                    value={totalSessionsInput}
                    onChange={(e) => setTotalSessionsInput(e.target.value)}
                  />
                </div>
              )}
            </div>
            {totalSessions != null && (
              <p className="plan-hint">
                الإجمالي: {countText(totalSessions, SESSIONS)}
                {sessionsMode === "weekly" ? " (تقريبًا حسب عدد الأسابيع)" : ""}
              </p>
            )}

            <div className="field">
              <label htmlFor="planName">اسم الباقة</label>
              <input
                id="planName"
                type="text"
                maxLength={100}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setNameTouched(true);
                }}
              />
              {nameTouched && name !== suggestedName && (
                <button
                  type="button"
                  className="link-btn"
                  onClick={() => {
                    setName(suggestedName);
                    setNameTouched(false);
                  }}
                >
                  استخدم الاسم المقترح: {suggestedName}
                </button>
              )}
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
