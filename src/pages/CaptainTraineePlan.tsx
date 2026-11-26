import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import {
  ArrowRight,
  Plus,
  Trash2,
  Save,
  Send,
  FolderOpen,
  MessageCircle,
} from "lucide-react";
import ChatServices from "../services/ChatServices";
import ChatDrawer from "../components/ChatDrawer";
import CaptainServices from "../services/CaptainServices";
import ExercisePickerModal from "./ExercisePickerModal";
import { Exercise } from "../utils/exerciseLibraryUtils";
import { foodCatalog } from "../utils/foodCatalog";
import {
  dayNamesAr,
  emptyMeal,
  emptyNutritionPlan,
  emptyTrainingPlan,
  goalOptions,
  NutritionPlanForm,
  PlanTemplate,
  TraineeSummary,
  TrainingPlanForm,
  calcBmi,
  bmiLabel,
} from "../utils/CaptainUnit";
import "../assets/css/captain.css";
import "../assets/css/exerciseLibrary.css";

type Tab = "training" | "nutrition" | "measurements";

const normalizeTraining = (t: any): TrainingPlanForm => ({
  ...emptyTrainingPlan(),
  ...(t ?? {}),
  status: t?.status ?? "Draft",
  goal: t?.goal ?? goalOptions[0],
  startDate: t?.startDate ?? emptyTrainingPlan().startDate,
  endDate: t?.endDate ?? emptyTrainingPlan().endDate,
  days: (t?.days ?? []).map((d: any) => ({
    ...d,
    exercises: d?.exercises ?? [],
  })),
});

const normalizeNutrition = (n: any): NutritionPlanForm => ({
  ...emptyNutritionPlan(),
  ...(n ?? {}),
  status: n?.status ?? "Draft",
  meals: n?.meals ?? [],
});

const CaptainTraineePlan = () => {
  const { id } = useParams();
  const traineeId = Number(id);
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // ===== الشات مع المتدرب =====
  const [chatId, setChatId] = useState<number | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [openingChat, setOpeningChat] = useState(false);

  const openChat = useCallback(async () => {
    setOpeningChat(true);
    try {
      const c = await ChatServices.getOrCreateWithTrainee(traineeId);
      setChatId(c.id);
      setChatOpen(true);
    } catch {
      toast.error("تعذر فتح الشات");
    } finally {
      setOpeningChat(false);
    }
  }, [traineeId]);

  // لينك مباشر: /captain/trainees/5?chat=1
  useEffect(() => {
    if (searchParams.has("chat") && traineeId) {
      openChat();
      searchParams.delete("chat");
      setSearchParams(searchParams, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [traineeId]);

  const [tab, setTab] = useState<Tab>("training");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [summary, setSummary] = useState<TraineeSummary | null>(null);
  const [training, setTraining] =
    useState<TrainingPlanForm>(emptyTrainingPlan());
  const [nutrition, setNutrition] =
    useState<NutritionPlanForm>(emptyNutritionPlan());

  const [measureDate, setMeasureDate] = useState(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [measureWeight, setMeasureWeight] = useState("");
  const [measureHeight, setMeasureHeight] = useState("");
  // الطول بيتكتب مرة واحدة؛ لو محفوظ بنخفي الخانة إلا لو الكابتن عايز يعدّله
  const [editHeight, setEditHeight] = useState(false);
  const [savingMeasure, setSavingMeasure] = useState(false);

  const [pickerDayIdx, setPickerDayIdx] = useState<number | null>(null);

  const [templates, setTemplates] = useState<PlanTemplate[]>([]);
  const [showTemplatePicker, setShowTemplatePicker] = useState(false);
  const [showSaveTemplate, setShowSaveTemplate] = useState(false);
  const [templateName, setTemplateName] = useState("");

  const loadAll = () => {
    setLoading(true);
    Promise.all([
      CaptainServices.getTrainingPlan(traineeId),
      CaptainServices.getNutritionPlan(traineeId),
      CaptainServices.getTraineeSummary(traineeId),
    ])
      .then(([t, n, s]) => {
        setTraining(normalizeTraining(t));
        setNutrition(normalizeNutrition(n));
        setSummary(s);
      })
      .catch(() => toast.error("تعذر تحميل بيانات المتدرب"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!traineeId) return;
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [traineeId]);

  // ---------- خطة التدريب ----------
  const addDay = () => {
    const usedDays = (training.days ?? []).map((d) => d.dayOfWeek);
    const nextDay =
      [0, 1, 2, 3, 4, 5, 6].find((d) => !usedDays.includes(d)) ?? 0;
    setTraining((p) => ({
      ...p,
      days: [
        ...(p.days ?? []),
        { dayOfWeek: nextDay, title: "", exercises: [] },
      ],
    }));
  };
  const removeDay = (idx: number) =>
    setTraining((p) => ({
      ...p,
      days: (p.days ?? []).filter((_, i) => i !== idx),
    }));
  const updateDay = (
    idx: number,
    patch: Partial<{ dayOfWeek: number; title: string }>,
  ) =>
    setTraining((p) => ({
      ...p,
      days: (p.days ?? []).map((d, i) => (i === idx ? { ...d, ...patch } : d)),
    }));
  const removeExercise = (dayIdx: number, exIdx: number) =>
    setTraining((p) => ({
      ...p,
      days: (p.days ?? []).map((d, i) =>
        i === dayIdx
          ? {
              ...d,
              exercises: (d.exercises ?? []).filter((_, j) => j !== exIdx),
            }
          : d,
      ),
    }));
  const updateExercise = (
    dayIdx: number,
    exIdx: number,
    patch: Partial<TrainingPlanForm["days"][number]["exercises"][number]>,
  ) =>
    setTraining((p) => ({
      ...p,
      days: (p.days ?? []).map((d, i) =>
        i === dayIdx
          ? {
              ...d,
              exercises: (d.exercises ?? []).map((e, j) =>
                j === exIdx ? { ...e, ...patch } : e,
              ),
            }
          : d,
      ),
    }));

  const handlePickExercise = (exercise: Exercise) => {
    if (pickerDayIdx === null) return;
    setTraining((p) => ({
      ...p,
      days: (p.days ?? []).map((d, i) =>
        i === pickerDayIdx
          ? {
              ...d,
              exercises: [
                ...(d.exercises ?? []),
                {
                  exerciseId: exercise.id,
                  name: exercise.name,
                  sets: 3,
                  reps: 10,
                  restSeconds: 60,
                },
              ],
            }
          : d,
      ),
    }));
    setPickerDayIdx(null);
  };

  const applyTemplate = (tpl: PlanTemplate) => {
    setTraining((p) => ({ ...p, days: tpl.days }));
    setShowTemplatePicker(false);
    toast("تم تحميل القالب، متنسيش تحفظ/تنشر");
  };

  const openTemplatePicker = () => {
    setShowTemplatePicker(true);
    CaptainServices.getTemplates()
      .then(setTemplates)
      .catch(() => toast.error("تعذر تحميل القوالب"));
  };

  const saveTraining = async (publish: boolean) => {
    if ((training.days ?? []).length === 0)
      return toast.error("ضيف يوم تدريب واحد على الأقل");
    setSaving(true);
    try {
      const nameToSave =
        showSaveTemplate && templateName.trim()
          ? templateName.trim()
          : undefined;
      const payload: TrainingPlanForm = {
        ...training,
        days: training.days ?? [],
        status: publish ? "Published" : "Draft",
      };
      const saved = await CaptainServices.saveTrainingPlan(
        traineeId,
        payload,
        nameToSave,
      );
      setTraining(normalizeTraining(saved));
      if (nameToSave) {
        toast(`تم الحفظ وحفظ قالب باسم "${nameToSave}"`);
        setShowSaveTemplate(false);
        setTemplateName("");
      } else {
        toast(publish ? "تم نشر خطة التدريب للمتدرب" : "تم حفظ المسودة");
      }
    } catch {
      toast.error("تعذر حفظ خطة التدريب");
    } finally {
      setSaving(false);
    }
  };

  // ---------- خطة التغذية ----------
  const addMeal = () =>
    setNutrition((p) => ({ ...p, meals: [...(p.meals ?? []), emptyMeal()] }));
  const addMealFromFood = (food: string) =>
    setNutrition((p) => ({
      ...p,
      meals: [...(p.meals ?? []), { name: food, calories: 0, description: "" }],
    }));
  const removeMeal = (idx: number) =>
    setNutrition((p) => ({
      ...p,
      meals: (p.meals ?? []).filter((_, i) => i !== idx),
    }));
  const updateMeal = (
    idx: number,
    patch: Partial<NutritionPlanForm["meals"][number]>,
  ) =>
    setNutrition((p) => ({
      ...p,
      meals: (p.meals ?? []).map((m, i) =>
        i === idx ? { ...m, ...patch } : m,
      ),
    }));

  const saveNutrition = async (publish: boolean) => {
    setSaving(true);
    try {
      const payload: NutritionPlanForm = {
        ...nutrition,
        meals: nutrition.meals ?? [],
        status: publish ? "Published" : "Draft",
      };
      const saved = await CaptainServices.saveNutritionPlan(traineeId, payload);
      setNutrition(normalizeNutrition(saved));
      toast(publish ? "تم نشر خطة التغذية" : "تم حفظ المسودة");
    } catch {
      toast.error("تعذر حفظ خطة التغذية");
    } finally {
      setSaving(false);
    }
  };

  // ---------- قياسات الجسم ----------
  const saveMeasurement = async () => {
    const weight = Number(measureWeight);
    const needHeight = !summary?.height || editHeight;
    const height = needHeight ? Number(measureHeight) : null;
    if (!weight || weight <= 0 || weight > 400) return toast.error("اكتب وزن صحيح");
    if (needHeight && (!height || height < 50 || height > 250))
      return toast.error("اكتب الطول بالسنتيمتر (مثلاً 175)");

    setSavingMeasure(true);
    try {
      await CaptainServices.addMeasurement(traineeId, {
        date: measureDate,
        weight,
        height,
      });
      toast("تم تسجيل القياس");
      setMeasureWeight("");
      setMeasureHeight("");
      setEditHeight(false);
      loadAll();
    } catch (err: any) {
      toast.error(err?.response?.data ?? "تعذر تسجيل القياس");
    } finally {
      setSavingMeasure(false);
    }
  };

  if (loading)
    return (
      <p className="capEmpty" style={{ padding: 24 }}>
        جاري التحميل...
      </p>
    );

  return (
    <div className="capPage">
      <button
        type="button"
        className="capBackBtn"
        onClick={() => navigate("/captain")}
      >
        <ArrowRight size={18} />
        رجوع لقائمة المتدربين
      </button>

      {summary && (
        <div className="capProfileCard">
          <div className="capProfileTop">
            <div className="capAvatar lg">
              {summary.firstName.charAt(0)}
              {summary.lastName.charAt(0)}
            </div>
            <div>
              <div className="capProfileName">
                {summary.firstName} {summary.lastName}
              </div>
              <div className="capProfileSub">
                الهدف: {summary.goal ?? "—"}
                {summary.startDate && summary.endDate && (
                  <>
                    {" "}
                    — من {summary.startDate} إلى {summary.endDate}
                  </>
                )}
              </div>
            </div>
            <button
              type="button"
              className="chatOpenBtn"
              style={{ marginInlineStart: "auto" }}
              disabled={openingChat}
              onClick={openChat}
            >
              <MessageCircle size={16} />
              شات مع المتدرب
            </button>
          </div>
          <div className="capProfileStats">
            <div className="capProfileStat">
              <span className="capStatLabel">الوزن الحالي</span>
              <span className="capStatNum">
                {summary.currentWeight ?? "—"} كجم
              </span>
            </div>
            <div className="capProfileStat">
              <span className="capStatLabel">الطول</span>
              <span className="capStatNum">
                {summary.height ? `${summary.height} سم` : "—"}
              </span>
            </div>
            {(() => {
              const bmi = calcBmi(summary.currentWeight, summary.height);
              return (
                <div className="capProfileStat">
                  <span className="capStatLabel">مؤشر كتلة الجسم</span>
                  <span className="capStatNum">
                    {bmi ? `${bmi.toFixed(1)} · ${bmiLabel(bmi)}` : "—"}
                  </span>
                </div>
              );
            })()}
            <div className="capProfileStat">
              <span className="capStatLabel">الهدف</span>
              <span className="capStatNum">
                {summary.intakeTargetWeight ?? "—"} كجم
              </span>
            </div>
          </div>
        </div>
      )}

      {summary &&
        (summary.intakeGoals ||
          summary.intakeTargetWeight ||
          summary.likedFoods.length > 0 ||
          summary.dislikedFoods.length > 0) && (
          <div className="capCard" style={{ marginBottom: 18 }}>
            <h3>إجابات استبيان المتدرب</h3>
            {summary.intakeGoals && (
              <p className="capTableMuted" style={{ margin: "0 0 10px" }}>
                الأهداف: {summary.intakeGoals}
              </p>
            )}
            {summary.intakeTargetWeight && (
              <p className="capTableMuted" style={{ margin: "0 0 10px" }}>
                الوزن المستهدف: {summary.intakeTargetWeight} كجم
              </p>
            )}
            {summary.likedFoods.length > 0 && (
              <div style={{ marginBottom: 8 }}>
                <span className="capStatLabel">بيحب: </span>
                {summary.likedFoods.map((f) => (
                  <span
                    key={f}
                    className="capPill ok"
                    style={{ marginInlineEnd: 6 }}
                  >
                    {f}
                  </span>
                ))}
              </div>
            )}
            {summary.dislikedFoods.length > 0 && (
              <div>
                <span className="capStatLabel">مبيحبش: </span>
                {summary.dislikedFoods.map((f) => (
                  <span
                    key={f}
                    className="capPill danger"
                    style={{ marginInlineEnd: 6 }}
                  >
                    {f}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

      <div className="capTabs">
        <button
          type="button"
          className={tab === "measurements" ? "active" : ""}
          onClick={() => setTab("measurements")}
        >
          تطور القياسات
        </button>
        <button
          type="button"
          className={tab === "nutrition" ? "active" : ""}
          onClick={() => setTab("nutrition")}
        >
          خطة التنفيذة
        </button>
        <button
          type="button"
          className={tab === "training" ? "active" : ""}
          onClick={() => setTab("training")}
        >
          خطة التدريب
        </button>
      </div>

      {tab === "training" && (
        <div className="capCard">
          <div className="capPlanTopRow">
            <span
              className={`capBadge ${training.status === "Published" ? "on" : ""}`}
            >
              {training.status === "Published"
                ? "منشورة - ظاهرة للمتدرب"
                : "مسودة - مش ظاهرة للمتدرب"}
            </span>
            <button
              type="button"
              className="capLinkBtn"
              onClick={openTemplatePicker}
            >
              <FolderOpen size={14} /> تحميل من قالب
            </button>
          </div>

          <div className="capPlanMeta">
            <label>
              الهدف
              <select
                value={training.goal}
                onChange={(e) =>
                  setTraining((p) => ({ ...p, goal: e.target.value }))
                }
              >
                {goalOptions.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </label>
            <label>
              من
              <input
                type="date"
                value={training.startDate}
                onChange={(e) =>
                  setTraining((p) => ({ ...p, startDate: e.target.value }))
                }
              />
            </label>
            <label>
              إلى
              <input
                type="date"
                value={training.endDate}
                onChange={(e) =>
                  setTraining((p) => ({ ...p, endDate: e.target.value }))
                }
              />
            </label>
          </div>

          {(training.days ?? []).map((day, dIdx) => (
            <div key={dIdx} className="capDayBlock">
              <div className="capDayRow">
                <select
                  value={day.dayOfWeek}
                  onChange={(e) =>
                    updateDay(dIdx, { dayOfWeek: Number(e.target.value) })
                  }
                >
                  {dayNamesAr.map((name, i) => (
                    <option key={i} value={i}>
                      {name}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  placeholder="عنوان اليوم (مثلاً: صدر وترايسبس)"
                  value={day.title}
                  onChange={(e) => updateDay(dIdx, { title: e.target.value })}
                />
                <button
                  type="button"
                  className="capIconBtn danger"
                  onClick={() => removeDay(dIdx)}
                >
                  <Trash2 size={16} />
                </button>
              </div>

              {(day.exercises ?? []).length > 0 && (
                <table className="capExTable">
                  <thead>
                    <tr>
                      <th>التمرين</th>
                      <th>المجموعات</th>
                      <th>التكرارات</th>
                      <th>الراحة</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {(day.exercises ?? []).map((ex, eIdx) => (
                      <tr key={eIdx}>
                        <td>{ex.name}</td>
                        <td>
                          <input
                            type="number"
                            value={ex.sets}
                            onChange={(e) =>
                              updateExercise(dIdx, eIdx, {
                                sets: Number(e.target.value),
                              })
                            }
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            value={ex.reps}
                            onChange={(e) =>
                              updateExercise(dIdx, eIdx, {
                                reps: Number(e.target.value),
                              })
                            }
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            value={ex.restSeconds ?? ""}
                            onChange={(e) =>
                              updateExercise(dIdx, eIdx, {
                                restSeconds:
                                  e.target.value === ""
                                    ? null
                                    : Number(e.target.value),
                              })
                            }
                          />
                        </td>
                        <td>
                          <button
                            type="button"
                            className="capIconBtn danger"
                            onClick={() => removeExercise(dIdx, eIdx)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              <button
                type="button"
                className="capLinkBtn"
                onClick={() => setPickerDayIdx(dIdx)}
              >
                <Plus size={14} /> إضافة تمرين من المكتبة
              </button>
            </div>
          ))}

          <button type="button" className="capAddBtn outline" onClick={addDay}>
            <Plus size={16} /> إضافة يوم تدريب
          </button>

          {showSaveTemplate && (
            <input
              type="text"
              className="capSearchInput"
              style={{ marginTop: 14 }}
              placeholder="اسم القالب"
              value={templateName}
              onChange={(e) => setTemplateName(e.target.value)}
            />
          )}

          <div className="capSaveRow">
            <button
              type="button"
              className="capSaveBtn"
              disabled={saving}
              onClick={() => saveTraining(false)}
            >
              <Save size={16} /> حفظ كمسودة
            </button>
            <button
              type="button"
              className="capSaveBtn"
              disabled={saving}
              onClick={() => {
                if (!showSaveTemplate) return setShowSaveTemplate(true);
                saveTraining(false);
              }}
            >
              <FolderOpen size={16} />{" "}
              {showSaveTemplate ? "تأكيد الحفظ كقالب" : "حفظ كقالب"}
            </button>
            <button
              type="button"
              className="capPublishBtn"
              disabled={saving}
              onClick={() => saveTraining(true)}
            >
              <Send size={16} /> حفظ ونشر للمتدرب
            </button>
          </div>
        </div>
      )}

      {tab === "nutrition" && (
        <div className="capCard">
          <div className="capPlanStatus">
            <span
              className={`capBadge ${nutrition.status === "Published" ? "on" : ""}`}
            >
              {nutrition.status === "Published"
                ? "منشورة - ظاهرة للمتدرب"
                : "مسودة - مش ظاهرة للمتدرب"}
            </span>
          </div>

          <div className="capMacroInputs">
            <label>
              سعرات
              <input
                type="number"
                value={nutrition.calories}
                onChange={(e) =>
                  setNutrition((p) => ({
                    ...p,
                    calories: Number(e.target.value),
                  }))
                }
              />
            </label>
            <label>
              بروتين (جم)
              <input
                type="number"
                value={nutrition.protein}
                onChange={(e) =>
                  setNutrition((p) => ({
                    ...p,
                    protein: Number(e.target.value),
                  }))
                }
              />
            </label>
            <label>
              كارب (جم)
              <input
                type="number"
                value={nutrition.carbs}
                onChange={(e) =>
                  setNutrition((p) => ({ ...p, carbs: Number(e.target.value) }))
                }
              />
            </label>
            <label>
              دهون (جم)
              <input
                type="number"
                value={nutrition.fat}
                onChange={(e) =>
                  setNutrition((p) => ({ ...p, fat: Number(e.target.value) }))
                }
              />
            </label>
          </div>

          <label
            className="capStatLabel"
            style={{ display: "block", marginBottom: 8 }}
          >
            إضافة سريعة من قائمة الأكلات
          </label>
          <div className="exlTags" style={{ marginBottom: 16 }}>
            {foodCatalog.map((food) => (
              <button
                key={food}
                type="button"
                className="exlTag"
                onClick={() => addMealFromFood(food)}
              >
                {food}
              </button>
            ))}
          </div>

          {(nutrition.meals ?? []).map((meal, mIdx) => (
            <div key={mIdx} className="capMealRow">
              <input
                type="text"
                placeholder="اسم الوجبة"
                value={meal.name}
                onChange={(e) => updateMeal(mIdx, { name: e.target.value })}
              />
              <input
                type="number"
                placeholder="سعرات"
                value={meal.calories}
                onChange={(e) =>
                  updateMeal(mIdx, { calories: Number(e.target.value) })
                }
              />
              <input
                type="text"
                placeholder="وصف (مكونات/كميات)"
                value={meal.description}
                onChange={(e) =>
                  updateMeal(mIdx, { description: e.target.value })
                }
              />
              <button
                type="button"
                className="capIconBtn danger"
                onClick={() => removeMeal(mIdx)}
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
          <button type="button" className="capLinkBtn" onClick={addMeal}>
            <Plus size={14} /> إضافة وجبة
          </button>

          <div className="capSaveRow">
            <button
              type="button"
              className="capSaveBtn"
              disabled={saving}
              onClick={() => saveNutrition(false)}
            >
              <Save size={16} /> حفظ كمسودة
            </button>
            <button
              type="button"
              className="capPublishBtn"
              disabled={saving}
              onClick={() => saveNutrition(true)}
            >
              <Send size={16} /> نشر للمتدرب
            </button>
          </div>
        </div>
      )}

      {tab === "measurements" && (
        <div className="capCard">
          <div className="capMeasureForm">
            <label>
              التاريخ
              <input
                type="date"
                value={measureDate}
                onChange={(e) => setMeasureDate(e.target.value)}
              />
            </label>
            {!summary?.height || editHeight ? (
              <label>
                الطول (سم){summary?.height ? "" : " — أول مرة بس"}
                <input
                  type="number"
                  min={50}
                  max={250}
                  value={measureHeight}
                  onChange={(e) => setMeasureHeight(e.target.value)}
                  placeholder={summary?.height ? String(summary.height) : "مثلاً 175"}
                />
              </label>
            ) : (
              <div className="capHeightSaved">
                <span>الطول المحفوظ</span>
                <strong>{summary.height} سم</strong>
                <button type="button" onClick={() => setEditHeight(true)}>
                  تعديل
                </button>
              </div>
            )}
            <label>
              الوزن (كجم)
              <input
                type="number"
                step="0.1"
                value={measureWeight}
                onChange={(e) => setMeasureWeight(e.target.value)}
                placeholder="مثلاً 82.5"
              />
            </label>
            <button
              type="button"
              className="capSaveBtn"
              disabled={savingMeasure}
              onClick={saveMeasurement}
            >
              <Save size={16} /> تسجيل القياس
            </button>
          </div>

          {summary && summary.measurements.length > 0 && (
            <table className="capExTable" style={{ marginTop: 18 }}>
              <thead>
                <tr>
                  <th>التاريخ</th>
                  <th>الوزن (كجم)</th>
                </tr>
              </thead>
              <tbody>
                {[...summary.measurements].reverse().map((m, i) => (
                  <tr key={i}>
                    <td>{m.date}</td>
                    <td>{m.weight}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {pickerDayIdx !== null && (
        <ExercisePickerModal
          onPick={handlePickExercise}
          onClose={() => setPickerDayIdx(null)}
        />
      )}

      {showTemplatePicker && (
        <div
          className="capModalOverlay"
          onClick={() => setShowTemplatePicker(false)}
        >
          <div className="capModal" onClick={(e) => e.stopPropagation()}>
            <div className="capModalHeader">
              <h3>اختر قالب</h3>
            </div>
            <div className="capModalList">
              {templates.length === 0 ? (
                <p className="capEmpty">مفيش قوالب محفوظة لسه</p>
              ) : (
                templates.map((t) => (
                  <div key={t.id} className="capModalRow">
                    <div className="capName">{t.name}</div>
                    <button
                      type="button"
                      className="capAssignBtn"
                      onClick={() => applyTemplate(t)}
                    >
                      تحميل
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
      <ChatDrawer
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        conversationId={chatId}
        title={summary ? `${summary.firstName} ${summary.lastName}` : "المتدرب"}
        subtitle="متدرب"
        emptyHint="ابعت للمتدرب ملاحظة على خطته."
      />
    </div>
  );
};

export default CaptainTraineePlan;
