import { FormEvent, useState } from "react";
import { toast } from "react-toastify";
import TraineeServices from "../services/TraineeServices";
import { emptyIntakeSubmit } from "../utils/myProfileUtils";
import { foodCatalog } from "../utils/foodCatalog";
import "../assets/css/captainIntake.css";
import { countText, DAYS } from "../utils/arabic";

interface Props {
  onDone: () => void;
}

type FoodState = "neutral" | "liked" | "disliked";

const PRIMARY_GOALS = [
  "خسارة دهون",
  "بناء عضل",
  "تنشيف وشد الجسم",
  "زيادة لياقة",
];
const EXPERIENCE_LEVELS = ["مبتدئ (أقل من 6 شهور)", "متوسط", "متقدم"];
const ACTIVITY_LEVELS = [
  "مكتبي / حركة قليلة",
  "حركة متوسطة",
  "مجهود بدني عالي",
];
const WORKOUT_DAYS = [2, 3, 4, 5, 6];
const MEALS_OPTIONS = [2, 3, 4, 5];

const CaptainIntakeModal = ({ onDone }: Props) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1: الأهداف والالتزام
  const [primaryGoal, setPrimaryGoal] = useState("");
  const [targetWeight, setTargetWeight] = useState("");
  const [experienceLevel, setExperienceLevel] = useState("");
  const [workoutDaysPerWeek, setWorkoutDaysPerWeek] = useState<number>(4);
  const [goals, setGoals] = useState("");

  // Step 2: الصحة ونمط الحياة
  const [injuries, setInjuries] = useState("");
  const [activityLevel, setActivityLevel] = useState("");
  const [sleepHours, setSleepHours] = useState("7");

  // Step 3: التغذية
  const [mealsPerDay, setMealsPerDay] = useState<number>(3);
  const [foodAllergies, setFoodAllergies] = useState("");
  const [foodStates, setFoodStates] = useState<Record<string, FoodState>>({});

  const [saving, setSaving] = useState(false);

  const cycleFood = (food: string) => {
    setFoodStates((prev) => {
      const current = prev[food] ?? "neutral";
      const next: FoodState =
        current === "neutral"
          ? "liked"
          : current === "liked"
            ? "disliked"
            : "neutral";
      return { ...prev, [food]: next };
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (step < 3) {
      setStep((prev) => (prev + 1) as 1 | 2 | 3);
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...emptyIntakeSubmit(),
        primaryGoal,
        targetWeight: targetWeight ? Number(targetWeight) : null,
        experienceLevel,
        workoutDaysPerWeek,
        goals: goals.trim(),
        injuries: injuries.trim(),
        activityLevel,
        sleepHours: sleepHours ? Number(sleepHours) : null,
        mealsPerDay,
        foodAllergies: foodAllergies.trim(),
        likedFoods: Object.entries(foodStates)
          .filter(([, s]) => s === "liked")
          .map(([f]) => f),
        dislikedFoods: Object.entries(foodStates)
          .filter(([, s]) => s === "disliked")
          .map(([f]) => f),
      };

      await TraineeServices.submitIntake(payload);
      toast.success("تم إرسال إجاباتك للكابتن بنجاح");
      onDone();
    } catch {
      toast.error("تعذر إرسال الإجابات");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="ciOverlay">
      <form className="ciModal" onSubmit={handleSubmit}>
        <h2 className="ciTitle">أهلًا بيك مع كابتنك الجديد 👋</h2>
        <p className="ciSub">
          خطوة {step} من 3 — إجاباتك بتساعد الكابتن يبنيلك خطة تفصيل ليك
        </p>

        {/* الخطوة 1: الأهداف والالتزام */}
        {step === 1 && (
          <>
            <label className="ciLabel">هدفك الأساسي إيه؟</label>
            <div className="ciFoodGrid">
              {PRIMARY_GOALS.map((g) => (
                <button
                  type="button"
                  key={g}
                  className={`ciFoodChip ${primaryGoal === g ? "liked" : "neutral"}`}
                  onClick={() => setPrimaryGoal(g)}
                >
                  {g}
                </button>
              ))}
            </div>

            <label className="ciLabel">الوزن المستهدف (كجم)</label>
            <input
              type="number"
              step="0.1"
              value={targetWeight}
              onChange={(e) => setTargetWeight(e.target.value)}
              placeholder="مثلاً 75"
            />

            <label className="ciLabel">مستواك في التمرين</label>
            <div className="ciFoodGrid">
              {EXPERIENCE_LEVELS.map((lvl) => (
                <button
                  type="button"
                  key={lvl}
                  className={`ciFoodChip ${experienceLevel === lvl ? "liked" : "neutral"}`}
                  onClick={() => setExperienceLevel(lvl)}
                >
                  {lvl}
                </button>
              ))}
            </div>

            <label className="ciLabel">كام يوم في الأسبوع تقدر تتمرن؟</label>
            <div className="ciFoodGrid">
              {WORKOUT_DAYS.map((days) => (
                <button
                  type="button"
                  key={days}
                  className={`ciFoodChip ${workoutDaysPerWeek === days ? "liked" : "neutral"}`}
                  onClick={() => setWorkoutDaysPerWeek(days)}
                >
                  {countText(days, DAYS)}
                </button>
              ))}
            </div>

            <label className="ciLabel">تفاصيل إضافية عن هدفك (اختياري)</label>
            <textarea
              rows={2}
              value={goals}
              onChange={(e) => setGoals(e.target.value)}
              placeholder="مثلاً: عايز أركز على الجزء العلوي أو عندي مناسبة بعد 3 شهور..."
            />
          </>
        )}

        {/* الخطوة 2: الصحة ونمط الحياة */}
        {step === 2 && (
          <>
            <label className="ciLabel">هل عندك إصابات أو مشاكل صحية؟</label>
            <textarea
              rows={2}
              value={injuries}
              onChange={(e) => setInjuries(e.target.value)}
              placeholder="مثلاً: ألم في أسفل الظهر، خشونة في الركبة، ضغط، أو اكتب (لا يوجد)"
            />

            <label className="ciLabel">طبيعة شغلك ونشاطك اليومي</label>
            <div className="ciFoodGrid">
              {ACTIVITY_LEVELS.map((act) => (
                <button
                  type="button"
                  key={act}
                  className={`ciFoodChip ${activityLevel === act ? "liked" : "neutral"}`}
                  onClick={() => setActivityLevel(act)}
                >
                  {act}
                </button>
              ))}
            </div>

            <label className="ciLabel">متوسط ساعات نومك في اليوم</label>
            <input
              type="number"
              step="0.5"
              min="3"
              max="14"
              value={sleepHours}
              onChange={(e) => setSleepHours(e.target.value)}
              placeholder="مثلاً 7"
            />
          </>
        )}

        {/* الخطوة 3: التغذية */}
        {step === 3 && (
          <>
            <label className="ciLabel">تفضل كام وجبة في اليوم؟</label>
            <div className="ciFoodGrid">
              {MEALS_OPTIONS.map((m) => (
                <button
                  type="button"
                  key={m}
                  className={`ciFoodChip ${mealsPerDay === m ? "liked" : "neutral"}`}
                  onClick={() => setMealsPerDay(m)}
                >
                  {m} وجبات
                </button>
              ))}
            </div>

            <label className="ciLabel">
              عندك حساسية من أكل معين؟ (اختياري)
            </label>
            <input
              type="text"
              value={foodAllergies}
              onChange={(e) => setFoodAllergies(e.target.value)}
              placeholder="مثلاً: منتجات الألبان، البيض، المكسرات..."
            />

            <label className="ciLabel">
              الأكلات (دوس عليها: محايد ← بحبها 👍 ← مبحبهاش 👎)
            </label>
            <div className="ciFoodGrid">
              {foodCatalog.map((food) => {
                const state = foodStates[food] ?? "neutral";
                return (
                  <button
                    type="button"
                    key={food}
                    className={`ciFoodChip ${state}`}
                    onClick={() => cycleFood(food)}
                  >
                    {food}
                    {state === "liked" && " 👍"}
                    {state === "disliked" && " 👎"}
                  </button>
                );
              })}
            </div>
          </>
        )}

        {/* أزرار التنقل */}
        <div style={{ display: "flex", gap: "10px", marginTop: "16px" }}>
          {step > 1 && (
            <button
              type="button"
              className="ciFoodChip neutral"
              style={{ flex: 1, padding: "12px" }}
              onClick={() => setStep((prev) => (prev - 1) as 1 | 2 | 3)}
              disabled={saving}
            >
              السابق
            </button>
          )}

          <button
            type="submit"
            className="ciSubmitBtn"
            style={{ flex: 2, marginTop: 0 }}
            disabled={saving}
          >
            {step < 3
              ? "التالي"
              : saving
                ? "جاري الإرسال..."
                : "إرسال الإجابات"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CaptainIntakeModal;
