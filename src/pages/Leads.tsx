import { FormEvent, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  CalendarClock,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import LeadServices, {
  activityLabel,
  activityTypes,
  Lead,
  LeadForm,
  leadSources,
  LeadsResponse,
  LeadStatus,
  leadStatusMeta,
  sourceLabel,
} from "../services/LeadServices";
import PlanServices, { IPlan } from "../services/Plan";
import { hasAccess } from "../utils/Auth";
import { todayIso } from "../utils/reportUtils";
import { whatsAppLink } from "../utils/whatsapp";
import { arNum, countText, DAYS } from "../utils/arabic";
import "../assets/css/business.css";

const statuses: LeadStatus[] = ["New", "Contacted", "Interested", "Trial", "Converted", "Lost"];

const fmtDate = (iso: string | null) =>
  iso
    ? new Date(iso.length <= 10 ? `${iso}T00:00:00` : iso).toLocaleDateString("ar-EG", {
        day: "numeric",
        month: "short",
      })
    : "—";

const addDays = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const followUpState = (l: Lead) => {
  if (!l.nextFollowUp || l.status === "Converted" || l.status === "Lost") return null;
  const today = todayIso();
  if (l.nextFollowUp < today) {
    const late = Math.round(
      (new Date(today).getTime() - new Date(l.nextFollowUp).getTime()) / 86400000,
    );
    return { text: `متأخر ${countText(late, DAYS)}`, cls: "danger" };
  }
  if (l.nextFollowUp === today) return { text: "النهارده", cls: "warn" };
  return { text: fmtDate(l.nextFollowUp), cls: "muted" };
};

const emptyForm = (): LeadForm => ({
  name: "",
  phone: "",
  gender: null,
  source: "WalkIn",
  status: "New",
  interestedPlanId: null,
  notes: "",
  nextFollowUp: addDays(1),
});

/** العملاء المحتملين: اللي سألوا عن الجيم ولسه ما اشتركوش — متابعة لحد ما يشتركوا */
const Leads = () => {
  const navigate = useNavigate();
  const [data, setData] = useState<LeadsResponse | null>(null);
  const [plans, setPlans] = useState<IPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<string>("");
  const [source, setSource] = useState("");
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [due, setDue] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Lead | null>(null);
  const [form, setForm] = useState<LeadForm>(emptyForm());
  const [saving, setSaving] = useState(false);

  const [activityFor, setActivityFor] = useState<Lead | null>(null);
  const [detail, setDetail] = useState<Lead | null>(null);
  const [actType, setActType] = useState("Call");
  const [actNote, setActNote] = useState("");
  const [actStatus, setActStatus] = useState<string>("");
  const [actNext, setActNext] = useState<string>(addDays(2));

  const canRegister = hasAccess("NewTrainee");

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);

  const load = () => {
    setLoading(true);
    LeadServices.getAll({
      status: status || undefined,
      source: source || undefined,
      search: debounced || undefined,
      due: due || undefined,
    })
      .then(setData)
      .catch(() => toast.error("تعذر تحميل العملاء المحتملين"))
      .finally(() => setLoading(false));
  };

  useEffect(load, [status, source, debounced, due]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    PlanServices.getPlans(false).then(setPlans).catch(() => setPlans([]));
  }, []);

  const openNew = () => {
    setEditing(null);
    setForm(emptyForm());
    setShowForm(true);
  };

  const openEdit = (l: Lead) => {
    setEditing(l);
    setForm({
      name: l.name,
      phone: l.phone,
      gender: l.gender,
      source: l.source,
      status: l.status,
      interestedPlanId: l.interestedPlanId,
      notes: l.notes ?? "",
      nextFollowUp: l.nextFollowUp,
      lostReason: l.lostReason ?? "",
    });
    setShowForm(true);
  };

  const save = async (e: FormEvent, force = false): Promise<void> => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error("اكتب الاسم");
      return;
    }
    if (form.phone.replace(/\D/g, "").length < 8) {
      toast.error("اكتب رقم تليفون صحيح");
      return;
    }
    setSaving(true);
    try {
      const payload = { ...form, force };
      const res = editing
        ? await LeadServices.update(editing.id, payload)
        : await LeadServices.create(payload);
      toast.success(res.message ?? "تم الحفظ");
      setShowForm(false);
      load();
    } catch (err: any) {
      const d = err?.response?.data;
      if (err?.response?.status === 409) {
        if (d?.traineeId) {
          if (window.confirm(`${d.message}\nتفتح صفحة العميل؟`)) navigate(`/trainees/${d.traineeId}`);
        } else if (window.confirm(`${d?.message}\nتسجله برضه كعميل محتمل جديد؟`)) {
          setSaving(false);
          return save(e, true);
        }
      } else toast.error(d?.message ?? "تعذر الحفظ");
    } finally {
      setSaving(false);
    }
  };

  const openActivity = async (l: Lead) => {
    setActivityFor(l);
    setActType("Call");
    setActNote("");
    setActStatus("");
    setActNext(addDays(2));
    setDetail(null);
    try {
      setDetail(await LeadServices.get(l.id));
    } catch {
      /* السجل اختياري */
    }
  };

  const saveActivity = async (e: FormEvent) => {
    e.preventDefault();
    if (!activityFor) return;
    const closing = actStatus === "Converted" || actStatus === "Lost";
    try {
      const res = await LeadServices.addActivity(activityFor.id, {
        type: actType,
        note: actNote.trim() || undefined,
        newStatus: actStatus || null,
        nextFollowUp: closing ? null : actNext || null,
        clearFollowUp: closing || !actNext,
      });
      toast.success(res.message ?? "تم");
      setActivityFor(null);
      load();
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "تعذر تسجيل المتابعة");
    }
  };

  const remove = async (l: Lead) => {
    if (!window.confirm(`حذف "${l.name}" من العملاء المحتملين؟`)) return;
    try {
      await LeadServices.remove(l.id);
      toast.success("تم الحذف");
      load();
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "تعذر الحذف");
    }
  };

  // تسجيله كعميل: صفحة التسجيل بالاسم والتليفون والباقة، وبعد الحفظ بيتعلّم "اشترك"
  const convert = (l: Lead) => {
    const [first, ...rest] = l.name.trim().split(/\s+/);
    const params = new URLSearchParams({
      leadId: String(l.id),
      firstName: first ?? "",
      lastName: rest.join(" "),
      phone: l.phone,
    });
    if (l.interestedPlanId) params.set("planId", String(l.interestedPlanId));
    if (l.gender != null) params.set("gender", String(l.gender));
    navigate(`/trainees/new?${params.toString()}`);
  };

  const s = data?.stats;
  const rows = data?.items ?? [];

  return (
    <div className="bizPage">
      <header className="bizHeader">
        <div>
          <h1>العملاء المحتملين</h1>
          <p>اللي سألوا عن الجيم ولسه ما اشتركوش — سجّلهم وتابعهم لحد ما يشتركوا.</p>
        </div>
        <div className="bizActions">
          <button type="button" className="bizBtn primary" onClick={openNew}>
            <Plus size={18} />
            عميل محتمل
          </button>
        </div>
      </header>

      <div className="bizStats">
        <button
          type="button"
          className={`bizStat ${due ? "accent" : ""}`}
          style={{ textAlign: "start", cursor: "pointer", font: "inherit" }}
          onClick={() => setDue(!due)}
        >
          <span className="label">
            <CalendarClock size={16} /> متابعات النهارده والمتأخرة
          </span>
          <span className="value">{arNum(s?.due ?? 0, 0)}</span>
          <span className="hint">{due ? "اضغط لعرض الكل" : "اضغط لعرضهم بس"}</span>
        </button>
        <div className="bizStat">
          <span className="label">
            <Users size={16} /> مفتوحين
          </span>
          <span className="value">
            {arNum(
              (s?.byStatus ?? [])
                .filter((x) => x.status !== "Converted" && x.status !== "Lost")
                .reduce((a, x) => a + x.count, 0),
              0,
            )}
          </span>
          <span className="hint">{arNum(s?.newThisMonth ?? 0, 0)} جديد الشهر ده</span>
        </div>
        <div className="bizStat">
          <span className="label">
            <UserPlus size={16} /> اشتركوا
          </span>
          <span className="value">
            {arNum(s?.byStatus.find((x) => x.status === "Converted")?.count ?? 0, 0)}
          </span>
          <span className="hint">نسبة التحويل {arNum(s?.conversionRate ?? 0, 1)}٪</span>
        </div>
      </div>

      <div className="bizCard">
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 14 }}>
          <button
            type="button"
            className={`bizBtn sm ${status === "" ? "primary" : "outline"}`}
            onClick={() => setStatus("")}
          >
            الكل ({arNum(s?.total ?? 0, 0)})
          </button>
          {statuses.map((st) => (
            <button
              key={st}
              type="button"
              className={`bizBtn sm ${status === st ? "primary" : "outline"}`}
              onClick={() => setStatus(st)}
            >
              {leadStatusMeta[st].label} ({arNum(s?.byStatus.find((x) => x.status === st)?.count ?? 0, 0)})
            </button>
          ))}
        </div>

        <div className="bizToolbar" style={{ marginBottom: 16 }}>
          <div className="bizField grow">
            <label htmlFor="ldSearch">بحث</label>
            <input
              id="ldSearch"
              placeholder="الاسم أو التليفون أو الملاحظات"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="bizField">
            <label htmlFor="ldSource">المصدر</label>
            <select id="ldSource" value={source} onChange={(e) => setSource(e.target.value)}>
              <option value="">الكل</option>
              {leadSources.map((x) => (
                <option key={x.value} value={x.value}>
                  {x.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading && !data ? (
          <div className="bizSkeleton" />
        ) : rows.length === 0 ? (
          <div className="bizEmpty">
            <Users size={40} />
            <h4>مفيش عملاء محتملين هنا</h4>
            <p>أي حد يسأل عن الجيم (زيارة، مكالمة، رسالة) سجّله عشان تتابعه.</p>
          </div>
        ) : (
          <div className="bizTableWrap" style={{ opacity: loading ? 0.6 : 1 }}>
            <table className="bizTable">
              <thead>
                <tr>
                  <th>الاسم</th>
                  <th>المصدر</th>
                  <th>مهتم بـ</th>
                  <th>الحالة</th>
                  <th>المتابعة الجاية</th>
                  <th aria-label="إجراءات" />
                </tr>
              </thead>
              <tbody>
                {rows.map((l) => {
                  const fu = followUpState(l);
                  const wa = whatsAppLink(l.phone, `أهلاً ${l.name.split(" ")[0]}، معاك الجيم بخصوص استفسارك عن الاشتراك`);
                  return (
                    <tr key={l.id}>
                      <td>
                        <strong>{l.name}</strong>
                        <div className="sub" dir="ltr" style={{ textAlign: "right", fontSize: 12 }}>
                          {l.phone}
                        </div>
                        {l.notes && (
                          <div className="sub" style={{ fontSize: 12, maxWidth: 260 }}>
                            {l.notes}
                          </div>
                        )}
                      </td>
                      <td className="sub">
                        {sourceLabel(l.source)}
                        <div style={{ fontSize: 12 }}>{fmtDate(l.createdAt)}</div>
                      </td>
                      <td className="sub">{l.interestedPlanName ?? "—"}</td>
                      <td>
                        <span className={`bizBadge ${leadStatusMeta[l.status].cls}`}>
                          {leadStatusMeta[l.status].label}
                        </span>
                        {l.lostReason && (
                          <div className="sub" style={{ fontSize: 12 }}>
                            {l.lostReason}
                          </div>
                        )}
                      </td>
                      <td>
                        {fu ? <span className={`bizBadge ${fu.cls}`}>{fu.text}</span> : <span className="sub">—</span>}
                        {l.lastContactAt && (
                          <div className="sub" style={{ fontSize: 12 }}>
                            آخر تواصل {fmtDate(l.lastContactAt)}
                          </div>
                        )}
                      </td>
                      <td>
                        <div className="rowActions">
                          <a className="bizBtn ghost" href={`tel:${l.phone}`} title="اتصال" aria-label="اتصال">
                            <Phone size={16} />
                          </a>
                          {wa && (
                            <a className="bizBtn ghost" href={wa} target="_blank" rel="noreferrer" title="واتساب" aria-label="واتساب">
                              <MessageCircle size={16} />
                            </a>
                          )}
                          <button type="button" className="bizBtn outline sm" onClick={() => openActivity(l)}>
                            متابعة
                          </button>
                          {canRegister && l.status !== "Converted" && (
                            <button type="button" className="bizBtn primary sm" onClick={() => convert(l)}>
                              تسجيله كعميل
                            </button>
                          )}
                          {l.convertedTraineeId && (
                            <button
                              type="button"
                              className="bizBtn ghost sm"
                              onClick={() => navigate(`/trainees/${l.convertedTraineeId}`)}
                            >
                              صفحة العميل
                            </button>
                          )}
                          <button type="button" className="bizBtn ghost" title="تعديل" aria-label="تعديل" onClick={() => openEdit(l)}>
                            <Pencil size={16} />
                          </button>
                          <button type="button" className="bizBtn danger" title="حذف" aria-label="حذف" onClick={() => remove(l)}>
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showForm && (
        <div className="bizOverlay" onClick={() => !saving && setShowForm(false)}>
          <form className="bizModal" onSubmit={(e) => save(e)} onClick={(e) => e.stopPropagation()}>
            <h2>{editing ? "تعديل عميل محتمل" : "عميل محتمل جديد"}</h2>
            <div className="bizModalGrid">
              <div className="bizField">
                <label htmlFor="lfName">الاسم</label>
                <input id="lfName" maxLength={100} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="bizField">
                <label htmlFor="lfPhone">التليفون</label>
                <input
                  id="lfPhone"
                  inputMode="tel"
                  dir="ltr"
                  maxLength={20}
                  placeholder="01XXXXXXXXX"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
              <div className="bizField">
                <label htmlFor="lfSource">عرفنا منين</label>
                <select id="lfSource" value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })}>
                  {leadSources.map((x) => (
                    <option key={x.value} value={x.value}>
                      {x.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="bizField">
                <label htmlFor="lfGender">النوع</label>
                <select
                  id="lfGender"
                  value={form.gender ?? ""}
                  onChange={(e) => setForm({ ...form, gender: e.target.value === "" ? null : Number(e.target.value) })}
                >
                  <option value="">—</option>
                  <option value={0}>ذكر</option>
                  <option value={1}>أنثى</option>
                </select>
              </div>
              <div className="bizField">
                <label htmlFor="lfPlan">مهتم بباقة</label>
                <select
                  id="lfPlan"
                  value={form.interestedPlanId ?? ""}
                  onChange={(e) => setForm({ ...form, interestedPlanId: e.target.value ? Number(e.target.value) : null })}
                >
                  <option value="">—</option>
                  {plans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="bizField">
                <label htmlFor="lfStatus">الحالة</label>
                <select id="lfStatus" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as LeadStatus })}>
                  {statuses.map((st) => (
                    <option key={st} value={st}>
                      {leadStatusMeta[st].label}
                    </option>
                  ))}
                </select>
              </div>
              {form.status === "Lost" ? (
                <div className="bizField full">
                  <label htmlFor="lfLost">السبب</label>
                  <input
                    id="lfLost"
                    maxLength={200}
                    placeholder="مثلاً: السعر، المكان بعيد، اشترك في جيم تاني"
                    value={form.lostReason ?? ""}
                    onChange={(e) => setForm({ ...form, lostReason: e.target.value })}
                  />
                </div>
              ) : (
                form.status !== "Converted" && (
                  <div className="bizField">
                    <label htmlFor="lfNext">ميعاد المتابعة</label>
                    <input
                      id="lfNext"
                      type="date"
                      value={form.nextFollowUp ?? ""}
                      onChange={(e) => setForm({ ...form, nextFollowUp: e.target.value || null })}
                    />
                  </div>
                )
              )}
              <div className="bizField full">
                <label htmlFor="lfNotes">ملاحظات</label>
                <textarea id="lfNotes" maxLength={500} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="bizModalFooter">
              <button type="submit" className="bizBtn primary" disabled={saving}>
                {saving ? "جاري الحفظ..." : "حفظ"}
              </button>
              <button type="button" className="bizBtn outline" disabled={saving} onClick={() => setShowForm(false)}>
                إلغاء
              </button>
            </div>
          </form>
        </div>
      )}

      {activityFor && (
        <div className="bizOverlay" onClick={() => setActivityFor(null)}>
          <form className="bizModal" onSubmit={saveActivity} onClick={(e) => e.stopPropagation()}>
            <h2>متابعة: {activityFor.name}</h2>
            <div className="bizModalGrid">
              <div className="bizField">
                <label htmlFor="acType">نوع المتابعة</label>
                <select id="acType" value={actType} onChange={(e) => setActType(e.target.value)}>
                  {activityTypes.map((a) => (
                    <option key={a.value} value={a.value}>
                      {a.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="bizField">
                <label htmlFor="acStatus">الحالة بعدها</label>
                <select id="acStatus" value={actStatus} onChange={(e) => setActStatus(e.target.value)}>
                  <option value="">زي ما هي ({leadStatusMeta[activityFor.status].label})</option>
                  {statuses
                    .filter((st) => st !== activityFor.status && st !== "Converted")
                    .map((st) => (
                      <option key={st} value={st}>
                        {leadStatusMeta[st].label}
                      </option>
                    ))}
                </select>
              </div>
              <div className="bizField full">
                <label htmlFor="acNote">إيه اللي حصل؟</label>
                <textarea
                  id="acNote"
                  maxLength={500}
                  placeholder="مثلاً: مهتم بالباقة الشهرية، هيعدي يوم السبت"
                  value={actNote}
                  onChange={(e) => setActNote(e.target.value)}
                />
              </div>
              {actStatus !== "Lost" && (
                <div className="bizField">
                  <label htmlFor="acNext">المتابعة الجاية</label>
                  <input id="acNext" type="date" value={actNext} onChange={(e) => setActNext(e.target.value)} />
                </div>
              )}
            </div>

            {detail?.activities && detail.activities.length > 0 && (
              <div style={{ maxHeight: 200, overflowY: "auto", borderTop: "1px solid var(--border)", paddingTop: 10 }}>
                <strong style={{ fontSize: 13 }}>السجل</strong>
                {detail.activities.map((a) => (
                  <div key={a.id} className="sub" style={{ fontSize: 13, padding: "6px 0", borderBottom: "1px dashed var(--border)" }}>
                    <strong>{activityLabel(a.type)}</strong> · {fmtDate(a.date)} · {a.staffName}
                    {a.note && <div>{a.note}</div>}
                  </div>
                ))}
              </div>
            )}

            <div className="bizModalFooter">
              <button type="submit" className="bizBtn primary">
                حفظ المتابعة
              </button>
              <button type="button" className="bizBtn outline" onClick={() => setActivityFor(null)}>
                إلغاء
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default Leads;
