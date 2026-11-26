import { FormEvent, useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { Pencil, Plus, Receipt, Trash2, TrendingDown, Wallet } from "lucide-react";
import ExpenseServices, { Expense, ExpenseForm } from "../services/ExpenseServices";
import ReportServices from "../services/ReportServices";
import { ProfitReport, todayIso } from "../utils/reportUtils";
import { canEdit } from "../utils/Auth";
import "../assets/css/business.css";

const num = (n: number) => n.toLocaleString("ar-EG", { maximumFractionDigits: 2 });

const monthStartIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
};

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("ar-EG", { day: "numeric", month: "short", year: "numeric" });

const emptyForm = (): ExpenseForm => ({ date: todayIso(), category: "", amount: 0, notes: "" });

const Expenses = () => {
  const [from, setFrom] = useState(monthStartIso());
  const [to, setTo] = useState(todayIso());
  const [category, setCategory] = useState("");
  const [rows, setRows] = useState<Expense[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [profit, setProfit] = useState<ProfitReport | null>(null);
  const [loading, setLoading] = useState(true);

  const [editing, setEditing] = useState<Expense | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<ExpenseForm>(emptyForm());
  const [saving, setSaving] = useState(false);

  const canManage = canEdit("Expenses");

  const load = async () => {
    setLoading(true);
    try {
      const [list, cats] = await Promise.all([
        ExpenseServices.getExpenses({ from, to, category: category || undefined }),
        ExpenseServices.getCategories(),
      ]);
      setRows(list);
      setCategories(cats);
    } catch {
      toast.error("تعذر تحميل المصروفات");
    } finally {
      setLoading(false);
    }
    // صافي الربح محتاج صلاحية التقارير — لو مش موجودة بنخفي الكارت بس
    ReportServices.getProfit(from, to)
      .then(setProfit)
      .catch(() => setProfit(null));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [from, to, category]);

  const total = useMemo(() => rows.reduce((s, r) => s + r.amount, 0), [rows]);

  const openNew = () => {
    setEditing(null);
    setForm(emptyForm());
    setShowForm(true);
  };

  const openEdit = (e: Expense) => {
    setEditing(e);
    setForm({ date: e.date, category: e.category, amount: e.amount, notes: e.notes ?? "" });
    setShowForm(true);
  };

  const save = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!form.category.trim()) return toast.error("اختار تصنيف المصروف");
    if (!(form.amount > 0)) return toast.error("المبلغ لازم يكون أكبر من صفر");
    setSaving(true);
    try {
      if (editing) await ExpenseServices.update(editing.id, form);
      else await ExpenseServices.create(form);
      toast.success(editing ? "تم تعديل المصروف" : "تم تسجيل المصروف");
      setShowForm(false);
      load();
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "تعذر حفظ المصروف");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (e: Expense) => {
    if (!window.confirm(`حذف مصروف "${e.category}" بمبلغ ${num(e.amount)} ج.م؟`)) return;
    try {
      await ExpenseServices.remove(e.id);
      toast.success("تم حذف المصروف");
      load();
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "تعذر حذف المصروف");
    }
  };

  return (
    <div className="bizPage">
      <header className="bizHeader">
        <div>
          <h1>المصروفات</h1>
          <p>سجّل مصروفات الجيم عشان تعرف صافي الربح الحقيقي.</p>
        </div>
        {canManage && (
          <div className="bizActions">
            <button type="button" className="bizBtn primary" onClick={openNew}>
              <Plus size={18} />
              مصروف جديد
            </button>
          </div>
        )}
      </header>

      <div className="bizStats">
        <div className="bizStat">
          <span className="label">
            <TrendingDown size={16} /> إجمالي المصروفات
          </span>
          <span className="value">
            {num(total)}
            <small>ج.م</small>
          </span>
          <span className="hint">{num(rows.length)} عملية في الفترة</span>
        </div>
        {profit && (
          <>
            <div className="bizStat">
              <span className="label">
                <Wallet size={16} /> الإيراد في نفس الفترة
              </span>
              <span className="value">
                {num(profit.revenue)}
                <small>ج.م</small>
              </span>
              <span className="hint">من المدفوعات المسجّلة</span>
            </div>
            <div className="bizStat accent">
              <span className="label">صافي الربح</span>
              <span className="value">
                {num(profit.netProfit)}
                <small>ج.م</small>
              </span>
              <span className="hint">هامش ربح {num(profit.margin)}٪</span>
            </div>
          </>
        )}
      </div>

      <div className="bizCard">
        <div className="bizToolbar" style={{ marginBottom: 18 }}>
          <div className="bizField">
            <label htmlFor="exFrom">من</label>
            <input id="exFrom" type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div className="bizField">
            <label htmlFor="exTo">إلى</label>
            <input id="exTo" type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} />
          </div>
          <div className="bizField grow">
            <label htmlFor="exCat">التصنيف</label>
            <select id="exCat" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">كل التصنيفات</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div style={{ display: "grid", gap: 12 }}>
            {[1, 2, 3].map((i) => (
              <div key={i} className="bizSkeleton" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className="bizEmpty">
            <Receipt size={40} />
            <h4>مفيش مصروفات في الفترة دي</h4>
            <p>{canManage ? "ابدأ بتسجيل الإيجار والمرتبات والفواتير." : "لما تتسجل مصروفات هتظهر هنا."}</p>
          </div>
        ) : (
          <div className="bizTableWrap">
            <table className="bizTable">
              <thead>
                <tr>
                  <th>التاريخ</th>
                  <th>التصنيف</th>
                  <th>ملاحظات</th>
                  <th>بواسطة</th>
                  <th>المبلغ</th>
                  {canManage && <th aria-label="إجراءات" />}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td>{formatDate(r.date)}</td>
                    <td>
                      <span className="bizBadge muted">{r.category}</span>
                    </td>
                    <td className="sub" style={{ maxWidth: 280 }}>
                      {r.notes || "—"}
                    </td>
                    <td className="sub">{r.staffName || "—"}</td>
                    <td className="num">{num(r.amount)} ج.م</td>
                    {canManage && (
                      <td>
                        <div className="rowActions">
                          <button type="button" className="bizBtn ghost" title="تعديل" aria-label="تعديل" onClick={() => openEdit(r)}>
                            <Pencil size={16} />
                          </button>
                          <button type="button" className="bizBtn danger" title="حذف" aria-label="حذف" onClick={() => remove(r)}>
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

      {profit && profit.byCategory.length > 0 && (
        <div className="bizCard">
          <div className="bizCardHeader">
            <h3>المصروفات حسب التصنيف</h3>
          </div>
          <div className="bizBars">
            {profit.byCategory.map((c) => (
              <div className="bizBarRow" key={c.category}>
                <span>{c.category}</span>
                <div className="bizBarTrack">
                  <div className="bizBarFill" style={{ width: `${c.percent}%` }} />
                </div>
                <span className="num">
                  {num(c.amount)} ج.م · {num(c.percent)}٪
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {showForm && (
        <div className="bizOverlay" onClick={() => !saving && setShowForm(false)}>
          <form className="bizModal" onSubmit={save} onClick={(e) => e.stopPropagation()}>
            <h2>{editing ? "تعديل مصروف" : "مصروف جديد"}</h2>
            <div className="bizModalGrid">
              <div className="bizField">
                <label htmlFor="fDate">التاريخ</label>
                <input
                  id="fDate"
                  type="date"
                  required
                  max={todayIso()}
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                />
              </div>
              <div className="bizField">
                <label htmlFor="fAmount">المبلغ (ج.م)</label>
                <input
                  id="fAmount"
                  type="number"
                  min={0.01}
                  step="0.01"
                  required
                  value={form.amount || ""}
                  onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })}
                />
              </div>
              <div className="bizField full">
                <label htmlFor="fCat">التصنيف</label>
                <input
                  id="fCat"
                  list="expenseCategories"
                  required
                  maxLength={100}
                  placeholder="مثلاً: إيجار"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                />
                <datalist id="expenseCategories">
                  {categories.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>
              <div className="bizField full">
                <label htmlFor="fNotes">ملاحظات (اختياري)</label>
                <textarea
                  id="fNotes"
                  maxLength={500}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                />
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
    </div>
  );
};

export default Expenses;
