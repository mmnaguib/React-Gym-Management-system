import { FormEvent, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { Film, Pencil } from "lucide-react";
import ExerciseServices from "../services/ExerciseServices";
import {
  Exercise,
  ExerciseFormData,
  emptyExerciseForm,
  levels,
  muscleGroups,
  muscleGroupsNoAll,
} from "../utils/exerciseLibraryUtils";
import "../assets/css/exerciseLibrary.css";

const ExerciseLibrary = () => {
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeGroup, setActiveGroup] = useState("الكل");
  const [search, setSearch] = useState("");

  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<ExerciseFormData>(emptyExerciseForm());
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    ExerciseServices.getExercises(activeGroup, search)
      .then(setExercises)
      .catch(() => toast.error("تعذر تحميل التمارين"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeGroup]);

  useEffect(() => {
    const t = setTimeout(load, 300); // debounce للبحث
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const resetForm = () => {
    setEditingId(null);
    setForm(emptyExerciseForm());
  };

  const startEdit = (ex: Exercise) => {
    setEditingId(ex.id);
    setForm({
      name: ex.name,
      muscleGroup: ex.muscleGroup,
      level: ex.level,
      equipment: ex.equipment ?? "",
      videoUrl: ex.videoUrl ?? "",
      notes: ex.notes ?? "",
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return toast.error("اكتب اسم التمرين");
    setSaving(true);
    try {
      if (editingId) {
        await ExerciseServices.updateExercise(editingId, form);
        toast("تم تعديل التمرين");
      } else {
        await ExerciseServices.createExercise(form);
        toast("تم حفظ التمرين");
      }
      resetForm();
      load();
    } catch {
      toast.error("تعذر حفظ التمرين");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="exlPage">
      <div className="exlMain">
        <h1 className="exlTitle">مكتبة التمارين</h1>
        <p className="exlSub">التمارين اللي بتختار منها لما تبني خطة متدرب</p>

        <label className="exlLabel">بحث</label>
        <input
          type="text"
          className="exlSearch"
          placeholder="اسم التمرين"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <div className="exlTags">
          {muscleGroups.map((g) => (
            <button
              key={g}
              type="button"
              className={`exlTag ${activeGroup === g ? "active" : ""}`}
              onClick={() => setActiveGroup(g)}
            >
              {g}
            </button>
          ))}
        </div>

        {loading ? (
          <p className="exlEmpty">جاري التحميل...</p>
        ) : exercises.length === 0 ? (
          <p className="exlEmpty">مفيش تمارين مطابقة</p>
        ) : (
          <div className="exlGrid">
            {exercises.map((ex) => (
              <div key={ex.id} className="exlCard">
                <div className="exlThumb">
                  <Film size={22} />
                  <span>فيديو / صورة</span>
                </div>
                <div className="exlName">{ex.name}</div>
                <div className="exlCardTags">
                  <span className="exlBadge level">{ex.level}</span>
                  <span className="exlBadge muscle">{ex.muscleGroup}</span>
                </div>
                <button
                  type="button"
                  className="exlEditBtn"
                  onClick={() => startEdit(ex)}
                >
                  <Pencil size={14} />
                  تعديل
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <form className="exlFormCard" onSubmit={handleSubmit}>
        <h3>{editingId ? "تعديل تمرين" : "تمرين جديد"}</h3>

        <label className="exlLabel">اسم التمرين</label>
        <input
          type="text"
          value={form.name}
          onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
        />

        <div className="exlRow2">
          <div>
            <label className="exlLabel">العضلة</label>
            <select
              value={form.muscleGroup}
              onChange={(e) =>
                setForm((p) => ({ ...p, muscleGroup: e.target.value }))
              }
            >
              {muscleGroupsNoAll.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="exlLabel">المستوى</label>
            <select
              value={form.level}
              onChange={(e) =>
                setForm((p) => ({ ...p, level: e.target.value }))
              }
            >
              {levels.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>
        </div>

        <label className="exlLabel">الأداة</label>
        <input
          type="text"
          placeholder="بار، دامبل، جهاز وزن الجسم..."
          value={form.equipment ?? ""}
          onChange={(e) =>
            setForm((p) => ({ ...p, equipment: e.target.value }))
          }
        />

        <label className="exlLabel">رابط فيديو الشرح</label>
        <input
          type="text"
          value={form.videoUrl ?? ""}
          onChange={(e) => setForm((p) => ({ ...p, videoUrl: e.target.value }))}
        />

        <label className="exlLabel">ملاحظات الأداء</label>
        <textarea
          rows={3}
          value={form.notes ?? ""}
          onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
        />

        <button type="submit" className="exlSaveBtn" disabled={saving}>
          {saving ? "جاري الحفظ..." : editingId ? "حفظ التعديل" : "حفظ التمرين"}
        </button>
        {editingId && (
          <button type="button" className="exlCancelBtn" onClick={resetForm}>
            إلغاء التعديل
          </button>
        )}
      </form>
    </div>
  );
};

export default ExerciseLibrary;
