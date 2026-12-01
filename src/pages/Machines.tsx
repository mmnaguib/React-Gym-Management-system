import { FormEvent, useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { Plus, Pencil, Wrench, X, Hammer, Globe, ImagePlus, Trash2, Dumbbell } from "lucide-react";
import { assetUrl } from "../utils/media";
import MachineServices, { IMachine } from "../services/Machine";
import "../assets/css/captain.css";
import "../assets/css/machines.css";

const emptyForm = (): IMachine => ({
  name: "",
  brand: "",
  dateOfPurchase: "",
  conditionOfDevice: "",
  dateOfLastentaince: null,
  description: "",
  showOnPublicPage: true,
  imageUrl: null,
});

const MAX_IMAGE_MB = 3;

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
  // صورة الجهاز (اختيارية) — بتترفع بعد الحفظ
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");
  const [removeImage, setRemoveImage] = useState(false);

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

  const resetImage = () => {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageFile(null);
    setImagePreview("");
    setRemoveImage(false);
  };

  const pickImage = (file: File | undefined) => {
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type))
      return toast.error("الصورة لازم تكون JPG أو PNG أو WEBP");
    if (file.size > MAX_IMAGE_MB * 1024 * 1024)
      return toast.error(`الصورة أكبر من ${MAX_IMAGE_MB} ميجا`);
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    setRemoveImage(false);
  };

  const openAddModal = () => {
    setEditingId(null);
    setForm(emptyForm());
    resetImage();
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
      description: m.description ?? "",
      showOnPublicPage: m.showOnPublicPage ?? true,
      imageUrl: m.imageUrl ?? null,
    });
    resetImage();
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
      const id = editingId ?? Number(res.machineId);
      try {
        if (imageFile && id) await MachineServices.uploadImage(id, imageFile);
        else if (removeImage && id && form.imageUrl) await MachineServices.deleteImage(id);
      } catch (err: any) {
        toast.error(err?.response?.data?.message ?? "اتحفظ الجهاز بس الصورة ما اترفعتش");
      }
      resetImage();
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
                  <td className="capTableName">
                    <span className="machNameCell">
                      <span className="machThumb">
                        {m.imageUrl ? (
                          <img src={assetUrl(m.imageUrl)} alt="" loading="lazy" />
                        ) : (
                          <Dumbbell size={16} />
                        )}
                      </span>
                      {m.name}
                      {m.showOnPublicPage !== false && (
                        <span className="machPublicTag" title="ظاهر في صفحة الجيم العامة">
                          <Globe size={12} />
                        </span>
                      )}
                    </span>
                  </td>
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

              <div className="machPublicBox">
                <div className="machPublicHead">
                  <Globe size={16} />
                  <strong>الصفحة العامة</strong>
                  <span className="machHint">اختياري</span>
                </div>

                <label className="machCheck">
                  <input
                    type="checkbox"
                    checked={form.showOnPublicPage !== false}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, showOnPublicPage: e.target.checked }))
                    }
                  />
                  يظهر للزوار في صفحة الجيم
                </label>

                <label className="machLabel">
                  وصف قصير
                  <textarea
                    rows={2}
                    maxLength={500}
                    placeholder="مثال: جهاز سكوات هاك — مناسب لتمارين الرجل للمبتدئين والمحترفين"
                    value={form.description ?? ""}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, description: e.target.value }))
                    }
                  />
                </label>

                <div className="machImageRow">
                  <div className="machImagePreview">
                    {imagePreview ? (
                      <img src={imagePreview} alt="" />
                    ) : form.imageUrl && !removeImage ? (
                      <img src={assetUrl(form.imageUrl)} alt="" />
                    ) : (
                      <Dumbbell size={26} />
                    )}
                  </div>
                  <div className="machImageActions">
                    <label className="machSmallBtn">
                      <ImagePlus size={16} />
                      {imagePreview || (form.imageUrl && !removeImage) ? "تغيير الصورة" : "إضافة صورة"}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        hidden
                        onChange={(e) => {
                          pickImage(e.target.files?.[0]);
                          e.target.value = "";
                        }}
                      />
                    </label>
                    {(imagePreview || (form.imageUrl && !removeImage)) && (
                      <button
                        type="button"
                        className="machSmallBtn danger"
                        onClick={() => {
                          if (imagePreview) resetImage();
                          else setRemoveImage(true);
                        }}
                      >
                        <Trash2 size={16} />
                        حذف الصورة
                      </button>
                    )}
                    <span className="machHint">JPG / PNG / WEBP — حتى {MAX_IMAGE_MB} ميجا</span>
                  </div>
                </div>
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
