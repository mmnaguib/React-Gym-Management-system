import { FormEvent, useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { Plus, Pencil, Wrench, AlertTriangle, X, Hammer } from "lucide-react";
import MachineServices, { IMachine } from "../services/Machine";
import "../assets/css/captain.css";
import "../assets/css/machines.css";

const emptyForm = (): IMachine => ({
  name: "",
  brand: "",
  dateOfPurchase: "",
  conditionOfDevice: "",
  dateOfLastentaince: null,
});

const formatDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("ar-EG") : "—";

const todayIso = () => new Date().toISOString().slice(0, 10);

const Machines = () => {
  const [machines, setMachines] = useState<IMachine[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<IMachine>(emptyForm());
  const [saving, setSaving] = useState(false);

  // مودال تسجيل صيانة
  const [maintainTarget, setMaintainTarget] = useState<IMachine | null>(null);
  const [maintainDate, setMaintainDate] = useState(todayIso());
  const [maintainCost, setMaintainCost] = useState("");
  const [maintainNotes, setMaintainNotes] = useState("");
  const [maintainSaving, setMaintainSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await MachineServices.getAllMachines();
      setMachines(res);
    } catch {
      toast.error("تعذر تحميل الأجهزة");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openAddModal = () => {
    setEditingId(null);
    setForm(emptyForm());
    setShowModal(true);
  };

  const openEditModal = (m: IMachine) => {
    setEditingId(Number(m.id));
    setForm({
      name: m.name ?? "",
      brand: m.brand ?? "",
      dateOfPurchase: m.dateOfPurchase ?? "",
      conditionOfDevice: m.conditionOfDevice ?? "",
      dateOfLastentaince: m.dateOfLastentaince ?? null,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return toast.error("اكتب اسم الجهاز");
    setSaving(true);
    try {
      const res = editingId
        ? await MachineServices.updateMachine(editingId, form)
        : await MachineServices.saveMachine(form);
      toast.success(
        res.message ?? (editingId ? "تم تعديل الجهاز" : "تم إضافة الجهاز"),
      );
      setShowModal(false);
      load();
    } catch {
      toast.error("تعذر حفظ بيانات الجهاز");
    } finally {
      setSaving(false);
    }
  };

  const openMaintainModal = (m: IMachine) => {
    setMaintainTarget(m);
    setMaintainDate(todayIso());
    setMaintainCost("");
    setMaintainNotes("");
  };

  const handleMaintainSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!maintainTarget) return;
    if (!maintainCost || Number(maintainCost) < 0) {
      return toast.error("اكتب تكلفة الصيانة");
    }
    setMaintainSaving(true);
    try {
      const res = await MachineServices.makeMaintenance(
        Number(maintainTarget.id),
        {
          date: maintainDate,
          cost: Number(maintainCost),
          notes: maintainNotes,
        },
      );
      toast.success(res.message ?? "تم تسجيل الصيانة بنجاح");
      setMaintainTarget(null);
      load();
    } catch {
      toast.error("تعذر تسجيل الصيانة");
    } finally {
      setMaintainSaving(false);
    }
  };

  const rows = useMemo(() => {
    return machines
      .map((m) => ({ machine: m }))
      .filter(({ machine }) => {
        const q = search.trim().toLowerCase();
        if (!q) return true;
        return (
          machine.name?.toLowerCase().includes(q) ||
          machine.brand?.toLowerCase().includes(q)
        );
      });
  }, [machines, search]);

  return (
    <div className="capPage">
      <div className="capHeader">
        <div>
          <h1 className="capTitle">الأجهزة والصيانة</h1>
          <p className="capSub">متابعة أجهزة الجيم ومواعيد الصيانة الدورية</p>
        </div>
        <button type="button" className="capAddBtn" onClick={openAddModal}>
          <Plus size={18} />
          إضافة جهاز
        </button>
      </div>

      <div className="capStatsRow">
        <div className="capStatCard">
          <span className="capStatLabel">إجمالي الأجهزة</span>
          <span className="capStatNum">{machines.length}</span>
        </div>
        <div className="capStatCard">
          <span className="capStatLabel">صيانة قريبة (خلال أسبوع)</span>
          <span className="capStatNum warn">{}</span>
        </div>
        <div className="capStatCard">
          <span className="capStatLabel">صيانة متأخرة</span>
          <span className="capStatNum danger">{}</span>
        </div>
      </div>

      <div className="capFiltersRow">
        <input
          type="text"
          placeholder="بحث باسم الجهاز أو البراند..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <p className="capEmpty">جاري التحميل...</p>
      ) : rows.length === 0 ? (
        <div className="capEmptyCard">
          <Wrench size={28} />
          <p className="capEmpty">مفيش أجهزة مطابقة</p>
        </div>
      ) : (
        <div className="capTableWrap">
          <table className="capTable">
            <thead>
              <tr>
                <th>اسم الجهاز</th>
                <th>البراند</th>
                <th>حالة الجهاز</th>
                <th>تاريخ الشراء</th>
                <th>آخر صيانة</th>
                <th>حالة الصيانة</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ machine: m }) => (
                <tr key={m.id}>
                  <td className="capTableName">{m.name}</td>
                  <td className="capTableMuted">{m.brand || "—"}</td>
                  <td className="capTableMuted">
                    {m.conditionOfDevice || "—"}
                  </td>
                  <td className="capTableMuted">
                    {formatDate(m.dateOfPurchase)}
                  </td>
                  <td className="capTableMuted">
                    {m.dateOfLastentaince
                      ? formatDate(m.dateOfLastentaince)
                      : "--"}
                  </td>
                  <td>
                    <div className="salActions">
                      <button
                        type="button"
                        className="capIconBtn"
                        title="تعديل بيانات الجهاز"
                        onClick={() => openEditModal(m)}
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        type="button"
                        className="capIconBtn"
                        title="تسجيل صيانة"
                        onClick={() => openMaintainModal(m)}
                      >
                        <Hammer size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <div className="capModalOverlay" onClick={() => setShowModal(false)}>
          <form
            className="capModal machModal"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSubmit}
          >
            <div className="capModalHeader">
              <h3>{editingId ? "تعديل بيانات الجهاز" : "جهاز جديد"}</h3>
              <button type="button" onClick={() => setShowModal(false)}>
                <X size={18} />
              </button>
            </div>

            <div className="machFormBody">
              <label className="machLabel">
                اسم الجهاز
                <input
                  value={form.name}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, name: e.target.value }))
                  }
                />
              </label>

              <label className="machLabel">
                البراند
                <input
                  value={form.brand}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, brand: e.target.value }))
                  }
                />
              </label>

              <label className="machLabel">
                حالة الجهاز
                <input
                  placeholder="ممتاز، يحتاج فحص، تحت الصيانة..."
                  value={form.conditionOfDevice}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      conditionOfDevice: e.target.value,
                    }))
                  }
                />
              </label>

              <div className="machRow2">
                <label className="machLabel">
                  تاريخ الشراء
                  <input
                    type="date"
                    value={form.dateOfPurchase}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, dateOfPurchase: e.target.value }))
                    }
                  />
                </label>
                <label className="machLabel">
                  تاريخ آخر صيانة
                  <input
                    type="date"
                    value={form.dateOfLastentaince ?? ""}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        dateOfLastentaince: e.target.value,
                      }))
                    }
                    disabled
                  />
                </label>
              </div>
            </div>

            <div className="capSaveRow">
              <button type="submit" className="capPublishBtn" disabled={saving}>
                {saving ? "جاري الحفظ..." : "حفظ"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* مودال تسجيل صيانة — بيحدّث تاريخ آخر صيانة وبيضيف مصروف تلقائي في الباك إند */}
      {maintainTarget && (
        <div
          className="capModalOverlay"
          onClick={() => setMaintainTarget(null)}
        >
          <form
            className="capModal machModal"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleMaintainSubmit}
          >
            <div className="capModalHeader">
              <h3>تسجيل صيانة — {maintainTarget.name}</h3>
              <button type="button" onClick={() => setMaintainTarget(null)}>
                <X size={18} />
              </button>
            </div>

            <div className="machFormBody">
              <label className="machLabel">
                تاريخ الصيانة
                <input
                  type="date"
                  value={maintainDate}
                  onChange={(e) => setMaintainDate(e.target.value)}
                  required
                />
              </label>

              <label className="machLabel">
                تكلفة الصيانة
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  placeholder="0"
                  value={maintainCost}
                  onChange={(e) => setMaintainCost(e.target.value)}
                  required
                />
              </label>

              <label className="machLabel">
                ملاحظات
                <textarea
                  rows={3}
                  value={maintainNotes}
                  onChange={(e) => setMaintainNotes(e.target.value)}
                />
              </label>
            </div>

            <div className="capSaveRow">
              <button
                type="button"
                className="capSaveBtn"
                onClick={() => setMaintainTarget(null)}
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="capPublishBtn"
                disabled={maintainSaving}
              >
                {maintainSaving ? "جاري الحفظ..." : "تأكيد الصيانة"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default Machines;
