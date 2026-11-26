import { FormEvent, useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { AlertTriangle, Wallet } from "lucide-react";
import ShiftServices, { CurrentShiftResponse } from "../services/ShiftServices";
import { getRawRole, hasAccess } from "../utils/Auth";
import { money } from "../utils/revenueUtils";
import {
  PROMPT_DISMISSED_KEY,
  SHIFT_REQUIRED_EVENT,
  autoCloseText,
  notifyShiftChanged,
  shiftDate,
  shiftTime,
} from "../utils/shiftUtils";
import "../assets/css/captain.css";
import "../assets/css/shifts.css";

/**
 * بيظهر للموظف اللي عنده صلاحية المدفوعات:
 *  - أول ما يدخل ومالوش وردية مفتوحة (ممكن يقول "مش ماسك الدرج" ومش هيتسأل تاني في الجلسة دي)
 *  - أو لما يحاول يسجل فلوس والسيرفر يرفض عشان مفيش وردية (من غير زرار التخطي)
 * رصيد البداية مكتوب جاهز من آخر وردية، فلو الدرج مظبوط بيدوس "فتح" وخلاص.
 */
const OpenShiftPrompt = () => {
  const eligible = getRawRole() === "staff" && hasAccess("Payments");

  const [open, setOpen] = useState(false);
  const [required, setRequired] = useState(false); // جاي من عملية اترفضت
  const [data, setData] = useState<CurrentShiftResponse | null>(null);
  const [cash, setCash] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  const check = useCallback(
    async (fromRequired: boolean) => {
      if (!eligible) return;
      try {
        const d = await ShiftServices.getCurrent();
        setData(d);
        if (d.shift) {
          setOpen(false);
          return;
        }
        if (!fromRequired && sessionStorage.getItem(PROMPT_DISMISSED_KEY)) return;
        setCash(String(d.suggestedOpeningCash ?? 0));
        setNotes("");
        setRequired(fromRequired);
        setOpen(true);
      } catch {
        // لو الطلب فشل ما نزعجش الموظف
      }
    },
    [eligible],
  );

  // أول ما يدخل
  useEffect(() => {
    check(false);
  }, [check]);

  // لما عملية تترفض عشان مفيش وردية
  useEffect(() => {
    const onRequired = () => check(true);
    window.addEventListener(SHIFT_REQUIRED_EVENT, onRequired);
    return () => window.removeEventListener(SHIFT_REQUIRED_EVENT, onRequired);
  }, [check]);

  if (!eligible || !open || !data) return null;

  const last = data.lastShift;
  const suggested = data.suggestedOpeningCash ?? 0;
  const cashNum = Number(cash);
  const differs = cash !== "" && !isNaN(cashNum) && cashNum !== suggested;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (cash === "" || isNaN(cashNum) || cashNum < 0)
      return toast.error("اكتب الكاش اللي في الدرج");
    setBusy(true);
    try {
      await ShiftServices.open(cashNum, notes.trim() || undefined);
      toast.success(
        required
          ? "تم فتح الوردية — كرر العملية اللي كنت بتعملها"
          : "تم فتح الوردية",
      );
      sessionStorage.removeItem(PROMPT_DISMISSED_KEY);
      setOpen(false);
      notifyShiftChanged();
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "تعذر فتح الوردية");
    } finally {
      setBusy(false);
    }
  };

  const dismiss = () => {
    if (!required) sessionStorage.setItem(PROMPT_DISMISSED_KEY, "1");
    setOpen(false);
  };

  return (
    <div className="capModalOverlay">
      <div
        className="capModal shPromptModal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="shPromptTitle"
      >
        <div className="shPromptIcon">
          <Wallet size={26} />
        </div>
        <h3 id="shPromptTitle">
          {required ? "لازم تفتح وردية الأول" : "افتح ورديتك"}
        </h3>
        <p className="shHint">
          {required
            ? "العملية دي فيها فلوس، ولازم تتحسب على وردية. عدّ الدرج وافتح ورديتك وبعدين كرر العملية."
            : "عدّ الكاش اللي في الدرج وأكّد المبلغ. كل اللي هتسجله بعد كده هيتحسب على ورديتك."}
        </p>

        {last && (
          <div className="shPromptLast">
            آخر وردية: <strong>{last.staffName}</strong> —{" "}
            {shiftDate(last.closedAt)} {shiftTime(last.closedAt)}
            {last.autoClosed && last.countedCash == null ? (
              <div className="shHint warn" style={{ marginTop: 4 }}>
                <AlertTriangle size={13} /> اتقفلت تلقائي ومحدش عدّها — المفروض
                كان فيها {money(last.expectedCash ?? 0)}. المبلغ اللي هتكتبه
                هيتحسب عدّ ليها.
              </div>
            ) : (
              <> وسابت {money(last.countedCash ?? 0)}</>
            )}
          </div>
        )}

        <form className="shForm col" onSubmit={submit}>
          <div className="rfField">
            <label htmlFor="promptCash">الكاش اللي في الدرج دلوقتي</label>
            <input
              id="promptCash"
              type="number"
              min={0}
              step="any"
              autoFocus
              value={cash}
              onChange={(e) => setCash(e.target.value)}
            />
          </div>
          {differs && (
            <p className="shHint warn">
              مختلف عن المتوقع ({money(suggested)}) — لو متأكد من العدّ اكتب
              ملاحظة.
            </p>
          )}
          {differs && (
            <div className="rfField">
              <label htmlFor="promptNotes">ملاحظة</label>
              <input
                id="promptNotes"
                type="text"
                maxLength={200}
                value={notes}
                placeholder="مثلًا: المدير سحب ٥٠٠ امبارح"
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          )}

          <p className="shHint">
            الوردية بتتقفل تلقائي {autoCloseText(data.settings)}
            {data.settings.autoCloseMode !== "off" &&
              "، بس الأحسن تقفلها بنفسك وتعدّ الدرج قبل ما تمشي."}
          </p>

          <div className="capSaveRow">
            <button type="button" className="capSaveBtn" onClick={dismiss}>
              {required ? "إلغاء" : "مش ماسك الدرج دلوقتي"}
            </button>
            <button type="submit" className="capPublishBtn" disabled={busy}>
              {busy ? "جاري الفتح..." : `فتح الوردية بـ ${money(cashNum || 0)}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default OpenShiftPrompt;
