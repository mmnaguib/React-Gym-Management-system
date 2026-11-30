import { FormEvent, useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { Snowflake } from "lucide-react";
import MembershipServices, { FreezeInfo } from "../services/MembershipServices";
import { canEdit } from "../utils/Auth";
import { dayKey } from "../utils/Paymentutils";
import "../assets/css/memberPhoto.css";
import { countText, DAYS } from "../utils/arabic";

interface Props {
  subscriptionId: number;
  onChanged: () => void; // تاريخ نهاية الاشتراك اتغير → الصفحة تعيد التحميل
}

const fmt = (d: string) =>
  new Date(d).toLocaleDateString("ar-EG", { day: "numeric", month: "short", year: "numeric" });
const n = (v: number) => v.toLocaleString("ar-EG");

/** تجميد الاشتراك الحالي: الحالة + سجل التجميد + فورم تجميد جديد */
const FreezePanel = ({ subscriptionId, onChanged }: Props) => {
  const [info, setInfo] = useState<FreezeInfo | null>(null);
  const [open, setOpen] = useState(false);
  const [startDate, setStartDate] = useState(dayKey(new Date()));
  const [days, setDays] = useState("7");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const editable = canEdit("Trainees") || canEdit("Plans");

  const load = useCallback(() => {
    MembershipServices.getFreezes(subscriptionId)
      .then(setInfo)
      .catch(() => setInfo(null));
  }, [subscriptionId]);

  useEffect(() => {
    load();
  }, [load]);

  if (!info) return null;

  const active = info.items.find((f) => f.isActive);
  const upcoming = info.items.find((f) => f.isUpcoming);
  const daysNum = Number(days) || 0;
  const exceeds = daysNum > info.remainingDays;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (daysNum < 1) return toast.error("اكتب عدد الأيام");
    if (!reason.trim()) return toast.error("اكتب سبب التجميد");
    setBusy(true);
    try {
      const res = await MembershipServices.freeze(subscriptionId, {
        startDate,
        days: daysNum,
        reason: reason.trim(),
      });
      toast.success(res.message ?? "تم التجميد");
      setOpen(false);
      setReason("");
      load();
      onChanged();
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "تعذر التجميد");
    } finally {
      setBusy(false);
    }
  };

  const endFreeze = async (id: number, isUpcoming: boolean) => {
    if (!window.confirm(isUpcoming ? "إلغاء التجميد ده؟" : "العضو رجع؟ هيتم إنهاء التجميد من النهاردة والأيام الباقية هتتشال من الاشتراك.")) return;
    setBusy(true);
    try {
      const res = await MembershipServices.endFreeze(id);
      toast.success(res.message ?? "تم");
      load();
      onChanged();
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "تعذر إنهاء التجميد");
    } finally {
      setBusy(false);
    }
  };

  const current = active ?? upcoming;

  return (
    <div className={`frzCard ${active ? "active" : ""}`}>
      <div className="frzHead">
        <h4>
          <Snowflake size={17} /> التجميد
          {active && <span className="frzBadge">متجمد دلوقتي</span>}
          {!active && upcoming && <span className="frzBadge upcoming">تجميد قادم</span>}
        </h4>
        <span className="frzMeta">
          المسموح للباقة {countText(info.allowedDays, DAYS)} · اتستخدم {n(info.usedDays)} · باقي{" "}
          {n(info.remainingDays)}
        </span>
      </div>

      {current && (
        <div className="frzHead">
          <span>
            من <strong>{fmt(current.startDate)}</strong> لحد{" "}
            <strong>{fmt(current.endDate)}</strong> ({countText(current.days, DAYS)}) — {current.reason}
          </span>
          {editable && (
            <button
              type="button"
              className="frzBtn"
              disabled={busy}
              onClick={() => endFreeze(current.id, !active)}
            >
              {active ? "العضو رجع — إنهاء التجميد" : "إلغاء التجميد"}
            </button>
          )}
        </div>
      )}

      {!current && editable && !open && (
        <div>
          <button type="button" className="frzBtn primary" onClick={() => setOpen(true)}>
            <Snowflake size={15} /> تجميد الاشتراك
          </button>
        </div>
      )}

      {open && (
        <form className="frzForm" onSubmit={submit}>
          <label>
            من يوم
            <input
              type="date"
              value={startDate}
              min={dayKey(new Date())}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </label>
          <label>
            عدد الأيام
            <input
              type="number"
              min={1}
              max={90}
              value={days}
              onChange={(e) => setDays(e.target.value)}
            />
          </label>
          <label>
            السبب
            <input
              type="text"
              maxLength={300}
              placeholder="سفر / إصابة / امتحانات"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </label>
          {exceeds && (
            <p className="frzMeta wide" style={{ color: info.canExceed ? "var(--warn)" : "var(--danger)", margin: 0 }}>
              {info.canExceed
                ? `أكتر من المسموح للباقة (${countText(info.remainingDays, DAYS)}) — هيتسجل بموافقتك كمدير.`
                : `المسموح ${countText(info.remainingDays, DAYS)} بس — الزيادة محتاجة مدير.`}
            </p>
          )}
          <p className="frzMeta wide" style={{ margin: 0 }}>
            الاشتراك هيتمد {countText(daysNum, DAYS)}، والعضو مش هيقدر يسجل حضور أثناء التجميد.
          </p>
          <div className="wide" style={{ display: "flex", gap: 8 }}>
            <button
              type="submit"
              className="frzBtn primary"
              disabled={busy || (exceeds && !info.canExceed)}
            >
              {busy ? "جاري..." : "تأكيد التجميد"}
            </button>
            <button type="button" className="frzBtn" onClick={() => setOpen(false)}>
              إلغاء
            </button>
          </div>
        </form>
      )}

      {info.items.filter((f) => f.days > 0 && !f.isActive && !f.isUpcoming).length > 0 && (
        <ul className="frzList">
          {info.items
            .filter((f) => f.days > 0 && !f.isActive && !f.isUpcoming)
            .map((f) => (
              <li key={f.id}>
                <span>
                  {fmt(f.startDate)} → {fmt(f.endDate)}
                </span>
                <span>
                  {f.reason} · {f.staffName}
                  {f.endedEarlyAt && " · اتنهى بدري"}
                </span>
                <strong>{n(f.days)} يوم</strong>
              </li>
            ))}
        </ul>
      )}
    </div>
  );
};

export default FreezePanel;
