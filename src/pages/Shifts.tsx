import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import {
  AlertTriangle,
  ArrowDownCircle,
  ArrowUpCircle,
  Lock,
  Unlock,
  Wallet,
  X,
} from "lucide-react";
import PageTitle from "../components/PageTitle";
import ShiftServices, {
  CurrentShiftResponse,
  ShiftDetails,
  ShiftListResponse,
  ShiftSummary,
} from "../services/ShiftServices";
import { dayKey } from "../utils/Paymentutils";
import { money } from "../utils/revenueUtils";
import {
  LONG_SHIFT_HOURS,
  SHIFT_CHANGED_EVENT,
  autoCloseText,
  notifyShiftChanged,
  diffText,
  diffTone,
  durationMinutes,
  durationText,
  shiftDate,
  shiftTime,
} from "../utils/shiftUtils";
import "../assets/css/captain.css";
import "../assets/css/shifts.css";
import { countText, OPERATIONS } from "../utils/arabic";

const errMsg = (e: any, fallback: string) =>
  e?.response?.data?.message ?? fallback;

// ===================== ملخص طرق الدفع =====================
const MethodTable = ({ summary }: { summary: ShiftSummary }) => (
  <div className="shTableWrap">
    <table className="shTable">
      <thead>
        <tr>
          <th>الطريقة</th>
          <th>اشتراكات</th>
          <th>منتجات</th>
          <th>مرتجعات</th>
          <th>الصافي</th>
        </tr>
      </thead>
      <tbody>
        {summary.byMethod.map((m) => (
          <tr key={m.method}>
            <td className="shStrong">{m.label}</td>
            <td>{money(m.payments)}</td>
            <td>{money(m.sales)}</td>
            <td className={m.refunds > 0 ? "shNeg" : ""}>
              {m.refunds > 0 ? `- ${money(m.refunds)}` : "—"}
            </td>
            <td className="shStrong">{money(m.net)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

// معادلة الكاش المتوقع بشكل واضح للموظف
const CashFormula = ({ summary }: { summary: ShiftSummary }) => {
  const cash = summary.byMethod.find((m) => m.method === "Cash");
  return (
    <div className="shFormula">
      <div>
        <span>رصيد البداية</span>
        <strong>{money(summary.openingCash)}</strong>
      </div>
      <div>
        <span>+ صافي الكاش</span>
        <strong>{money(cash?.net ?? 0)}</strong>
      </div>
      {summary.cashIn > 0 && (
        <div>
          <span>+ إيداعات</span>
          <strong>{money(summary.cashIn)}</strong>
        </div>
      )}
      {summary.cashOut > 0 && (
        <div>
          <span>− سحب / تسليم</span>
          <strong className="shNeg">{money(summary.cashOut)}</strong>
        </div>
      )}
      {(summary.expenses ?? 0) > 0 && (
        <div>
          <span>− مصروفات من الدرج ({(summary.expensesCount ?? 0).toLocaleString("ar-EG")})</span>
          <strong className="shNeg">{money(summary.expenses ?? 0)}</strong>
        </div>
      )}
      <div className="total">
        <span>= المفروض في الدرج</span>
        <strong>{money(summary.expectedCash)}</strong>
      </div>
    </div>
  );
};

// ===================== ورديات اتقفلت تلقائي ومحتاجة عدّ =====================
const CountLaterForm = ({
  shiftId,
  expected,
  onDone,
}: {
  shiftId: number;
  expected: number;
  onDone: () => void;
}) => {
  const [counted, setCounted] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const n = counted === "" ? null : Number(counted);
  const diff = n == null || isNaN(n) ? null : n - expected;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (n == null || isNaN(n) || n < 0) return toast.error("اكتب الكاش اللي اتعدّ");
    if (diff !== 0 && !notes.trim()) return toast.error("فيه فرق — اكتب السبب");
    setBusy(true);
    try {
      const res = await ShiftServices.countLater(shiftId, n, notes.trim() || undefined);
      toast.success(`تم تسجيل العدّ — ${diffText(res?.shift?.difference)}`);
      onDone();
    } catch (err) {
      toast.error(errMsg(err, "تعذر تسجيل العدّ"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="shForm" onSubmit={submit}>
      <div className="rfField">
        <label htmlFor={`cl${shiftId}`}>اتعدّ كام؟ (المفروض {money(expected)})</label>
        <input
          id={`cl${shiftId}`}
          type="number"
          min={0}
          step="any"
          value={counted}
          onChange={(e) => setCounted(e.target.value)}
        />
      </div>
      {diff != null && diff !== 0 && (
        <div className="rfField grow">
          <label htmlFor={`cln${shiftId}`}>السبب ({diffText(diff)})</label>
          <input
            id={`cln${shiftId}`}
            type="text"
            maxLength={300}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>
      )}
      <button type="submit" className="capSaveBtn" disabled={busy}>
        تسجيل العدّ
      </button>
    </form>
  );
};

// ===================== الوردية الحالية =====================
const CurrentShiftPanel = ({ onChanged }: { onChanged: () => void }) => {
  const [data, setData] = useState<CurrentShiftResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const [openingCash, setOpeningCash] = useState("");
  const [openNotes, setOpenNotes] = useState("");

  const [mvType, setMvType] = useState<"In" | "Out">("Out");
  const [mvAmount, setMvAmount] = useState("");
  const [mvReason, setMvReason] = useState("");

  const [counted, setCounted] = useState("");
  const [closeNotes, setCloseNotes] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const d = await ShiftServices.getCurrent();
      setData(d);
      if (!d.shift) setOpeningCash(String(d.suggestedOpeningCash ?? 0));
    } catch (e) {
      toast.error(errMsg(e, "تعذر تحميل الوردية"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    // تحديث الأرقام كل دقيقة لو الصفحة مفتوحة
    const t = setInterval(() => {
      if (document.visibilityState === "visible") load();
    }, 60000);
    // وردية اتفتحت من شباك الدخول مثلًا
    const onChange = () => {
      load();
      onChanged();
    };
    window.addEventListener(SHIFT_CHANGED_EVENT, onChange);
    return () => {
      clearInterval(t);
      window.removeEventListener(SHIFT_CHANGED_EVENT, onChange);
    };
  }, [load, onChanged]);

  const afterChange = async () => {
    await load();
    onChanged();
    notifyShiftChanged();
  };

  const pending = data?.pendingCount ?? [];
  const pendingBlock = pending.length > 0 && (
    <div className="shPending">
      <div className="shAlert warn">
        <AlertTriangle size={16} />
        {pending.length === 1
          ? "عندك وردية اتقفلت تلقائي ومحدش عدّ الدرج بتاعها"
          : `عندك ${pending.length.toLocaleString("ar-EG")} ورديات اتقفلت تلقائي ومحدش عدّها`}
      </div>
      {pending.map((p) => (
        <div key={p.id} className="shPendingRow">
          <span className="shMuted">
            {shiftDate(p.openedAt)} {shiftTime(p.openedAt)} →{" "}
            {shiftTime(p.closedAt)}
          </span>
          <CountLaterForm
            shiftId={p.id}
            expected={p.expectedCash ?? 0}
            onDone={afterChange}
          />
        </div>
      ))}
    </div>
  );

  const openShift = async (e: FormEvent) => {
    e.preventDefault();
    const n = Number(openingCash);
    if (openingCash === "" || isNaN(n) || n < 0)
      return toast.error("اكتب الكاش اللي في الدرج");
    setBusy(true);
    try {
      await ShiftServices.open(n, openNotes.trim() || undefined);
      toast.success("تم فتح الوردية");
      setOpenNotes("");
      await afterChange();
    } catch (err) {
      toast.error(errMsg(err, "تعذر فتح الوردية"));
    } finally {
      setBusy(false);
    }
  };

  const addMovement = async (e: FormEvent) => {
    e.preventDefault();
    if (!data?.shift) return;
    const n = Number(mvAmount);
    if (!n || n <= 0) return toast.error("اكتب مبلغ صحيح");
    if (!mvReason.trim()) return toast.error("اكتب السبب");
    setBusy(true);
    try {
      await ShiftServices.addMovement(data.shift.id, mvType, n, mvReason.trim());
      toast.success(mvType === "Out" ? "تم تسجيل السحب" : "تم تسجيل الإيداع");
      setMvAmount("");
      setMvReason("");
      await afterChange();
    } catch (err) {
      toast.error(errMsg(err, "تعذر تسجيل الحركة"));
    } finally {
      setBusy(false);
    }
  };

  const expected = data?.summary?.expectedCash ?? 0;
  const countedNum = counted === "" ? null : Number(counted);
  const liveDiff =
    countedNum == null || isNaN(countedNum) ? null : countedNum - expected;

  const closeShift = async (e: FormEvent) => {
    e.preventDefault();
    if (!data?.shift) return;
    if (countedNum == null || isNaN(countedNum) || countedNum < 0)
      return toast.error("عدّ الكاش اللي في الدرج واكتبه");
    if (liveDiff !== 0 && !closeNotes.trim())
      return toast.error("فيه فرق — اكتب ملاحظة بالسبب");
    setBusy(true);
    try {
      const res = await ShiftServices.close(
        data.shift.id,
        countedNum,
        closeNotes.trim() || undefined,
      );
      const d = res?.shift?.difference ?? 0;
      toast.success(`تم قفل الوردية — ${diffText(d)}`);
      setCounted("");
      setCloseNotes("");
      await afterChange();
    } catch (err) {
      toast.error(errMsg(err, "تعذر قفل الوردية"));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <div className="shCard">جاري التحميل...</div>;
  if (!data) return null;

  // ---------- مفيش وردية: فتح ----------
  if (!data.shift) {
    return (
      <div className="shCard">
        <div className="shCardHead">
          <h3>
            <Unlock size={18} /> فتح وردية جديدة
          </h3>
        </div>

        {pendingBlock}

        {data.unassignedToday > 0 && (
          <div className="shAlert warn">
            <AlertTriangle size={16} />
            سجلت النهاردة {countText(data.unassignedToday, OPERATIONS)}
            من غير وردية — مش هتظهر في حساب أي درج.
          </div>
        )}

        {data.lastShift && (
          <p className="shHint">
            آخر وردية اتقفلت مع {data.lastShift.staffName}{" "}
            {shiftDate(data.lastShift.closedAt)}{" "}
            {shiftTime(data.lastShift.closedAt)} وسابت في الدرج{" "}
            <strong>{money(data.lastShift.countedCash ?? 0)}</strong>.
          </p>
        )}

        <form className="shForm" onSubmit={openShift}>
          <div className="rfField">
            <label htmlFor="shOpening">الكاش اللي في الدرج دلوقتي</label>
            <input
              id="shOpening"
              type="number"
              min={0}
              step="any"
              value={openingCash}
              onChange={(e) => setOpeningCash(e.target.value)}
            />
          </div>
          <div className="rfField grow">
            <label htmlFor="shOpenNotes">ملاحظة (اختياري)</label>
            <input
              id="shOpenNotes"
              type="text"
              value={openNotes}
              maxLength={200}
              placeholder="مثلًا: استلمت من أحمد"
              onChange={(e) => setOpenNotes(e.target.value)}
            />
          </div>
          <button type="submit" className="capPublishBtn" disabled={busy}>
            {busy ? "جاري الفتح..." : "فتح الوردية"}
          </button>
        </form>
        {data.lastShift?.autoClosed && data.lastShift.countedCash == null && (
          <p className="shHint warn">
            آخر وردية اتقفلت تلقائي ومحدش عدّها (المفروض{" "}
            {money(data.lastShift.expectedCash ?? 0)}) — المبلغ اللي هتفتح بيه
            هيتسجل عدّ ليها.
          </p>
        )}
        <p className="shHint">
          القفل التلقائي: {autoCloseText(data.settings)}
          {!data.settings.requireOpen && " · تسجيل الفلوس من غير وردية مسموح"}
        </p>
        {data.lastShift?.countedCash != null &&
          !data.lastShift.autoClosed &&
          Number(openingCash) !== data.lastShift.countedCash && (
            <p className="shHint warn">
              المبلغ مختلف عن اللي الوردية اللي قبلك سابته (
              {money(data.lastShift.countedCash)}) — اتأكد إن مفيش فلوس اتسحبت
              بين الورديتين.
            </p>
          )}
      </div>
    );
  }

  // ---------- وردية مفتوحة ----------
  const s = data.shift;
  const sum = data.summary!;
  const tooLong = durationMinutes(s.openedAt) > LONG_SHIFT_HOURS * 60;

  return (
    <div className="shCard">
      <div className="shCardHead">
        <h3>
          <Wallet size={18} /> ورديتك الحالية
        </h3>
        <span className="shBadge open">مفتوحة</span>
      </div>

      {pendingBlock}

      {data.autoCloseAt && (
        <p className="shHint">
          الوردية هتتقفل تلقائي{" "}
          <strong>
            {shiftDate(data.autoCloseAt)} {shiftTime(data.autoCloseAt)}
          </strong>{" "}
          لو ما قفلتهاش — والأحسن تقفلها بنفسك وتعدّ الدرج.
        </p>
      )}

      {tooLong && (
        <div className="shAlert warn">
          <AlertTriangle size={16} />
          الوردية مفتوحة من {durationText(s.openedAt)} — لو نسيت تقفلها امبارح
          اقفلها دلوقتي.
        </div>
      )}

      <div className="shStats">
        <div>
          <span>بدأت</span>
          <strong>
            {shiftTime(s.openedAt)}
            <small> · {durationText(s.openedAt)}</small>
          </strong>
        </div>
        <div>
          <span>إيراد الوردية</span>
          <strong>{money(sum.totalRevenue)}</strong>
        </div>
        <div>
          <span>عمليات</span>
          <strong>
            {(sum.paymentsCount + sum.salesCount).toLocaleString("ar-EG")}
            {sum.refundsCount > 0 && (
              <small className="shNeg">
                {" "}
                · {sum.refundsCount.toLocaleString("ar-EG")} مرتجع
              </small>
            )}
          </strong>
        </div>
        <div className="accent">
          <span>المفروض في الدرج</span>
          <strong>{money(sum.expectedCash)}</strong>
        </div>
      </div>

      <div className="shTwoCol">
        <div>
          <h4>حسب طريقة الدفع</h4>
          <MethodTable summary={sum} />
          <CashFormula summary={sum} />
        </div>

        <div>
          <h4>سحب / إيداع يدوي</h4>
          <p className="shHint">
            لو أخدت فلوس من الدرج لمصروف أو سلّمت جزء للإدارة، سجّله هنا عشان
            الحساب يطلع مظبوط.
          </p>
          <form className="shForm col" onSubmit={addMovement}>
            <div className="shSeg">
              <button
                type="button"
                className={mvType === "Out" ? "active out" : ""}
                onClick={() => setMvType("Out")}
              >
                <ArrowUpCircle size={15} /> سحب
              </button>
              <button
                type="button"
                className={mvType === "In" ? "active in" : ""}
                onClick={() => setMvType("In")}
              >
                <ArrowDownCircle size={15} /> إيداع
              </button>
            </div>
            <div className="shForm">
              <div className="rfField">
                <label htmlFor="mvAmount">المبلغ</label>
                <input
                  id="mvAmount"
                  type="number"
                  min={1}
                  step="any"
                  value={mvAmount}
                  onChange={(e) => setMvAmount(e.target.value)}
                />
              </div>
              <div className="rfField grow">
                <label htmlFor="mvReason">السبب</label>
                <input
                  id="mvReason"
                  type="text"
                  value={mvReason}
                  maxLength={200}
                  placeholder={
                    mvType === "Out" ? "مثلًا: تسليم للمدير / شراء مياه" : "مثلًا: فكة"
                  }
                  onChange={(e) => setMvReason(e.target.value)}
                />
              </div>
            </div>
            <button type="submit" className="capSaveBtn" disabled={busy}>
              تسجيل
            </button>
          </form>

          <h4 style={{ marginTop: 22 }}>
            <Lock size={15} /> قفل الوردية
          </h4>
          <form className="shForm col" onSubmit={closeShift}>
            <div className="rfField">
              <label htmlFor="shCounted">عدّيت كام في الدرج؟</label>
              <input
                id="shCounted"
                type="number"
                min={0}
                step="any"
                value={counted}
                onChange={(e) => setCounted(e.target.value)}
              />
            </div>
            {liveDiff != null && (
              <div className={`shDiff ${diffTone(liveDiff)}`}>
                {diffText(liveDiff)}
              </div>
            )}
            <div className="rfField">
              <label htmlFor="shCloseNotes">
                ملاحظة {liveDiff !== null && liveDiff !== 0 ? "(مطلوبة)" : "(اختياري)"}
              </label>
              <input
                id="shCloseNotes"
                type="text"
                value={closeNotes}
                maxLength={300}
                onChange={(e) => setCloseNotes(e.target.value)}
              />
            </div>
            <button type="submit" className="capPublishBtn" disabled={busy}>
              {busy ? "جاري القفل..." : "قفل الوردية"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

// ===================== تفاصيل وردية =====================
const ShiftDetailsModal = ({
  id,
  onClose,
  canForceClose,
  onClosedShift,
}: {
  id: number;
  onClose: () => void;
  canForceClose: boolean;
  onClosedShift: () => void;
}) => {
  const [d, setD] = useState<ShiftDetails | null>(null);
  const [counted, setCounted] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  const forceClose = async (e: FormEvent) => {
    e.preventDefault();
    const n = Number(counted);
    if (counted === "" || isNaN(n) || n < 0) return toast.error("اكتب الكاش اللي اتعدّ");
    if (!notes.trim()) return toast.error("اكتب ملاحظة (مثلًا: الموظف نسي يقفل)");
    setBusy(true);
    try {
      const res = await ShiftServices.close(id, n, notes.trim());
      toast.success(`تم قفل الوردية — ${diffText(res?.shift?.difference)}`);
      onClosedShift();
      notifyShiftChanged();
      onClose();
    } catch (err) {
      toast.error(errMsg(err, "تعذر قفل الوردية"));
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    ShiftServices.getDetails(id)
      .then(setD)
      .catch((e) => {
        toast.error(errMsg(e, "تعذر تحميل الوردية"));
        onClose();
      });
  }, [id, onClose]);

  return (
    <div className="capModalOverlay" onClick={onClose}>
      <div
        className="capModal shDetailsModal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="capModalHeader">
          <h3>
            وردية {d?.shift.staffName ?? ""}{" "}
            {d && <small>{shiftDate(d.shift.openedAt)}</small>}
          </h3>
          <button type="button" onClick={onClose} aria-label="إغلاق">
            <X size={18} />
          </button>
        </div>
        {!d ? (
          <p className="capEmpty">جاري التحميل...</p>
        ) : (
          <>
            <div className="shStats">
              <div>
                <span>من → إلى</span>
                <strong>
                  {shiftTime(d.shift.openedAt)} →{" "}
                  {d.shift.closedAt ? shiftTime(d.shift.closedAt) : "مفتوحة"}
                </strong>
              </div>
              <div>
                <span>المتوقع</span>
                <strong>
                  {money(d.shift.expectedCash ?? d.summary.expectedCash)}
                </strong>
              </div>
              <div>
                <span>الفعلي</span>
                <strong>
                  {d.shift.countedCash != null ? money(d.shift.countedCash) : "—"}
                </strong>
              </div>
              <div>
                <span>الفرق</span>
                <strong className={`shDiffText ${diffTone(d.shift.difference)}`}>
                  {diffText(d.shift.difference)}
                </strong>
              </div>
            </div>
            {d.shift.closeNotes && (
              <p className="shHint">ملاحظة القفل: {d.shift.closeNotes}</p>
            )}
            {d.shift.closedByName && d.shift.closedByName !== d.shift.staffName && (
              <p className="shHint warn">اتقفلت بواسطة {d.shift.closedByName}</p>
            )}

            <MethodTable summary={d.summary} />

            {!d.shift.isOpen && d.shift.countedCash == null && (
              <div className="shForceClose">
                <p className="shHint warn" style={{ marginBottom: 8 }}>
                  الوردية دي اتقفلت تلقائي ومحدش عدّ الدرج.
                </p>
                <CountLaterForm
                  shiftId={d.shift.id}
                  expected={d.shift.expectedCash ?? d.summary.expectedCash}
                  onDone={() => {
                    onClosedShift();
                    notifyShiftChanged();
                    onClose();
                  }}
                />
              </div>
            )}

            {d.shift.isOpen && canForceClose && (
              <form className="shForm shForceClose" onSubmit={forceClose}>
                <div className="rfField">
                  <label htmlFor="fcCounted">
                    قفل الوردية (المفروض {money(d.summary.expectedCash)})
                  </label>
                  <input
                    id="fcCounted"
                    type="number"
                    min={0}
                    step="any"
                    placeholder="الكاش الفعلي"
                    value={counted}
                    onChange={(e) => setCounted(e.target.value)}
                  />
                </div>
                <div className="rfField grow">
                  <label htmlFor="fcNotes">ملاحظة</label>
                  <input
                    id="fcNotes"
                    type="text"
                    value={notes}
                    maxLength={300}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>
                <button type="submit" className="capPublishBtn" disabled={busy}>
                  قفل
                </button>
              </form>
            )}

            {d.movements.length > 0 && (
              <>
                <h4>السحب والإيداع</h4>
                <ul className="shList">
                  {d.movements.map((m) => (
                    <li key={m.id}>
                      <span className={m.type === "Out" ? "shNeg" : "shPos"}>
                        {m.type === "Out" ? "سحب" : "إيداع"} {money(m.amount)}
                      </span>
                      <span>{m.reason}</span>
                      <span className="shMuted">{shiftTime(m.date)}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}

            <h4>العمليات ({d.transactions.length.toLocaleString("ar-EG")})</h4>
            {d.transactions.length === 0 ? (
              <p className="shHint">مفيش عمليات في الوردية دي.</p>
            ) : (
              <div className="shTableWrap" style={{ maxHeight: 320 }}>
                <table className="shTable">
                  <thead>
                    <tr>
                      <th>الوقت</th>
                      <th>النوع</th>
                      <th>التفاصيل</th>
                      <th>الطريقة</th>
                      <th>المبلغ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {d.transactions.map((t) => (
                      <tr key={`${t.kind}-${t.id}`}>
                        <td className="shMuted">{shiftTime(t.date)}</td>
                        <td>
                          {t.kind === "Payment"
                            ? "اشتراك"
                            : t.kind === "Sale"
                              ? "منتجات"
                              : t.kind === "Expense"
                                ? "مصروف"
                                : "مرتجع"}
                        </td>
                        <td className="shEllipsis" title={t.description}>
                          {t.description}
                        </td>
                        <td className="shMuted">{t.methodLabel}</td>
                        <td className={t.amount < 0 ? "shNeg shStrong" : "shStrong"}>
                          {money(t.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

// ===================== الصفحة =====================
const Shifts = () => {
  const [from, setFrom] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return dayKey(d);
  });
  const [to, setTo] = useState(() => dayKey(new Date()));
  const [staff, setStaff] = useState("");
  const [onlyDiff, setOnlyDiff] = useState(false);
  const [list, setList] = useState<ShiftListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailsId, setDetailsId] = useState<number | null>(null);

  const loadList = useCallback(async () => {
    if (!from || !to || to < from) return;
    setLoading(true);
    try {
      setList(await ShiftServices.getList(from, to, staff || undefined));
    } catch (e) {
      toast.error(errMsg(e, "تعذر تحميل الورديات"));
    } finally {
      setLoading(false);
    }
  }, [from, to, staff]);

  useEffect(() => {
    loadList();
  }, [loadList]);

  const rows = useMemo(
    () =>
      (list?.items ?? []).filter(
        (r) => !onlyDiff || (r.difference != null && r.difference !== 0),
      ),
    [list, onlyDiff],
  );

  const closeDetails = useCallback(() => setDetailsId(null), []);

  return (
    <div className="shPage">
      <PageTitle
        title="الورديات والخزنة"
        desc="افتح ورديتك لما تستلم الدرج، واقفلها بعدّ الكاش — السيستم بيحسب المفروض والفرق"
      />

      <CurrentShiftPanel onChanged={loadList} />

      <div className="shCard">
        <div className="shCardHead">
          <h3>{list?.isManager ? "كل الورديات" : "وردياتي"}</h3>
          <div className="shFilters">
            <div className="rfField">
              <label htmlFor="shFrom">من</label>
              <input
                id="shFrom"
                type="date"
                value={from}
                max={to}
                onChange={(e) => setFrom(e.target.value)}
              />
            </div>
            <div className="rfField">
              <label htmlFor="shTo">إلى</label>
              <input
                id="shTo"
                type="date"
                value={to}
                min={from}
                onChange={(e) => setTo(e.target.value)}
              />
            </div>
            {list?.isManager && (
              <div className="rfField">
                <label htmlFor="shStaff">الموظف</label>
                <select
                  id="shStaff"
                  value={staff}
                  onChange={(e) => setStaff(e.target.value)}
                >
                  <option value="">الكل</option>
                  {list.staff?.map((s) => (
                    <option key={s.staffUserId} value={s.staffUserId}>
                      {s.staffName}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <label className="revToggle">
              <input
                type="checkbox"
                checked={onlyDiff}
                onChange={(e) => setOnlyDiff(e.target.checked)}
              />
              اللي فيها فرق بس
            </label>
          </div>
        </div>

        {list && (
          <div className="shStats">
            <div>
              <span>عدد الورديات</span>
              <strong>{list.totals.shifts.toLocaleString("ar-EG")}</strong>
            </div>
            <div>
              <span>إيراد الورديات</span>
              <strong>{money(list.totals.revenue)}</strong>
            </div>
            <div>
              <span>إجمالي العجز</span>
              <strong className="shNeg">{money(-list.totals.shortage)}</strong>
            </div>
            <div>
              <span>إجمالي الزيادة</span>
              <strong className="shPos">{money(list.totals.surplus)}</strong>
            </div>
          </div>
        )}

        <div className="shTableWrap">
          <table className="shTable">
            <thead>
              <tr>
                <th>التاريخ</th>
                {list?.isManager && <th>الموظف</th>}
                <th>المدة</th>
                <th>الإيراد</th>
                <th>المتوقع</th>
                <th>الفعلي</th>
                <th>الفرق</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="shEmpty">
                    جاري التحميل...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="shEmpty">
                    مفيش ورديات في الفترة دي
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.id}>
                    <td>
                      {shiftDate(r.openedAt)}
                      <div className="shMuted">
                        {shiftTime(r.openedAt)} →{" "}
                        {r.closedAt ? shiftTime(r.closedAt) : "…"}
                      </div>
                    </td>
                    {list?.isManager && <td className="shStrong">{r.staffName}</td>}
                    <td className="shMuted">
                      {durationText(r.openedAt, r.closedAt)}
                    </td>
                    <td>
                      {money(r.revenue)}
                      <div className="shMuted">
                        {countText(r.transactions, OPERATIONS)}
                        {r.refundsCount > 0 &&
                          ` · ${r.refundsCount.toLocaleString("ar-EG")} مرتجع`}
                      </div>
                    </td>
                    <td>{r.expectedCash != null ? money(r.expectedCash) : "—"}</td>
                    <td>{r.countedCash != null ? money(r.countedCash) : "—"}</td>
                    <td>
                      {r.isOpen ? (
                        <span className="shBadge open">مفتوحة</span>
                      ) : r.countedCash == null ? (
                        <span className="shBadge pending">ما اتعدّتش</span>
                      ) : (
                        <span className={`shBadge ${diffTone(r.difference)}`}>
                          {diffText(r.difference)}
                        </span>
                      )}
                      {r.autoClosed && (
                        <div className="shMuted">اتقفلت تلقائي</div>
                      )}
                      {r.closeNotes && (
                        <div className="shMuted shEllipsis" title={r.closeNotes}>
                          {r.closeNotes}
                        </div>
                      )}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="capSaveBtn shSmallBtn"
                        onClick={() => setDetailsId(r.id)}
                      >
                        التفاصيل
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {detailsId != null && (
        <ShiftDetailsModal
          id={detailsId}
          onClose={closeDetails}
          canForceClose={!!list?.isManager}
          onClosedShift={loadList}
        />
      )}
    </div>
  );
};

export default Shifts;
