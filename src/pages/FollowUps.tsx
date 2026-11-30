import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { MessageCircle, Phone, RefreshCw } from "lucide-react";
import PageTitle from "../components/PageTitle";
import MemberAvatar from "../components/MemberAvatar";
import MembershipServices, {
  AtRiskResponse,
  AtRiskRow,
  FollowUpChannel,
} from "../services/MembershipServices";
import { useSettings } from "../context/SettingsContext";
import { whatsAppLink } from "../utils/whatsapp";
import "../assets/css/memberPhoto.css";
import { countText, DAYS } from "../utils/arabic";

const n = (v: number) => v.toLocaleString("ar-EG");
const fmt = (d: string) =>
  new Date(d).toLocaleDateString("ar-EG", { day: "numeric", month: "short" });

// اللي اتكلمنا معاه في آخر كام يوم بيتخفي (لو الفلتر شغال)
const RECENT_CONTACT_DAYS = 3;

/** يملا قالب الرسالة: {name} {gym} {days} {end} {plan} */
const fillTemplate = (tpl: string, row: AtRiskRow, gymName: string) =>
  tpl
    .split("{name}").join(row.traineeName.trim().split(" ")[0])
    .split("{gym}").join(gymName || "الجيم")
    .split("{days}").join(n(row.daysAbsent))
    .split("{end}").join(fmt(row.endDate))
    .split("{plan}").join(row.planName);

const contactText = (row: AtRiskRow) => {
  const f = row.lastFollowUp;
  if (!f || row.daysSinceFollowUp == null) return null;
  const when =
    row.daysSinceFollowUp === 0
      ? "النهاردة"
      : row.daysSinceFollowUp === 1
        ? "امبارح"
        : `من ${countText(row.daysSinceFollowUp, DAYS)}`;
  const how = f.channel === "Call" ? "مكالمة" : "واتساب";
  return `آخر تواصل ${when} (${how}) — ${f.staffName}${f.note ? ` · ${f.note}` : ""}`;
};

const FollowUps = () => {
  const { settings } = useSettings();
  const [data, setData] = useState<AtRiskResponse | null>(null);
  const [days, setDays] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [hideRecent, setHideRecent] = useState(true);
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = useCallback(async (d: number | null) => {
    setLoading(true);
    try {
      const res = await MembershipServices.getAtRisk(d ?? undefined);
      setData(res);
      if (d == null) setDays(res.threshold);
    } catch {
      toast.error("تعذر تحميل القايمة");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(null);
  }, [load]);

  const rows = useMemo(() => {
    const q = search.trim();
    return (data?.items ?? []).filter(
      (r) =>
        (!hideRecent ||
          r.daysSinceFollowUp == null ||
          r.daysSinceFollowUp >= RECENT_CONTACT_DAYS) &&
        (!q || r.traineeName.includes(q) || (r.phone ?? "").includes(q)),
    );
  }, [data, hideRecent, search]);

  const stats = useMemo(() => {
    const items = data?.items ?? [];
    return {
      total: items.length,
      never: items.filter((r) => r.neverAttended).length,
      contacted: items.filter(
        (r) => r.daysSinceFollowUp != null && r.daysSinceFollowUp < RECENT_CONTACT_DAYS,
      ).length,
      endingSoon: items.filter((r) => r.daysLeft <= 7).length,
    };
  }, [data]);

  const log = async (row: AtRiskRow, channel: FollowUpChannel, note?: string) => {
    setBusyId(row.traineeId);
    try {
      const res = await MembershipServices.addFollowUp({
        traineeId: row.traineeId,
        reason: "Absent",
        channel,
        note,
      });
      // نحدّث الصف محليًا من غير ما نعيد تحميل القايمة
      setData((prev) =>
        prev
          ? {
              ...prev,
              items: prev.items.map((r) =>
                r.traineeId === row.traineeId
                  ? {
                      ...r,
                      daysSinceFollowUp: 0,
                      lastFollowUp: {
                        date: res.date,
                        staffName: res.staffName,
                        channel,
                        reason: "Absent",
                        note: note ?? null,
                      },
                    }
                  : r,
              ),
            }
          : prev,
      );
    } catch {
      toast.error("تعذر تسجيل المتابعة");
    } finally {
      setBusyId(null);
    }
  };

  const sendWhatsApp = (row: AtRiskRow) => {
    const link = whatsAppLink(row.phone, fillTemplate(data?.message ?? "", row, settings.gymName));
    if (!link) return toast.error("رقم التليفون مش صحيح");
    window.open(link, "_blank", "noopener");
    log(row, "WhatsApp");
  };

  const logCall = (row: AtRiskRow) => {
    const note = window.prompt(`مكالمة مع ${row.traineeName} — اكتب النتيجة (اختياري):`, "");
    if (note === null) return; // إلغاء
    log(row, "Call", note.trim() || undefined);
  };

  return (
    <div className="fuPage">
      <PageTitle
        title="متابعة الغياب"
        desc="أعضاء اشتراكهم شغال ومش بيجوا — كلّمهم قبل ما يقرروا ما يجددوش"
      />

      <div className="fuToolbar">
        <label>
          غايب من
          <select
            value={days ?? ""}
            onChange={(e) => {
              const d = Number(e.target.value);
              setDays(d);
              load(d);
            }}
          >
            {[3, 5, 7, 10, 14, 21, 30]
              .concat(days && ![3, 5, 7, 10, 14, 21, 30].includes(days) ? [days] : [])
              .sort((a, b) => a - b)
              .map((d) => (
                <option key={d} value={d}>
                  {countText(d, DAYS)} أو أكتر
                </option>
              ))}
          </select>
        </label>
        <label>
          بحث
          <input
            type="search"
            placeholder="الاسم أو التليفون"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <label className="fuToggle">
          <input
            type="checkbox"
            checked={hideRecent}
            onChange={(e) => setHideRecent(e.target.checked)}
          />
          اخفي اللي اتكلمنا معاهم آخر {countText(RECENT_CONTACT_DAYS, DAYS)}
        </label>
        <button type="button" className="fuBtn" onClick={() => load(days)}>
          <RefreshCw size={15} /> تحديث
        </button>
      </div>

      <div className="fuStats">
        <div className="fuStat">
          <span>غايبين</span>
          <strong>{n(stats.total)}</strong>
        </div>
        <div className="fuStat">
          <span>ما جوش خالص من ساعة ما اشتركوا</span>
          <strong>{n(stats.never)}</strong>
        </div>
        <div className="fuStat">
          <span>اشتراكهم بيخلص خلال أسبوع</span>
          <strong>{n(stats.endingSoon)}</strong>
        </div>
        <div className="fuStat">
          <span>اتكلمنا معاهم مؤخرًا</span>
          <strong>{n(stats.contacted)}</strong>
        </div>
      </div>

      {loading ? (
        <div className="fuEmpty">جاري التحميل...</div>
      ) : rows.length === 0 ? (
        <div className="fuEmpty">
          {stats.total === 0
            ? "مفيش أعضاء غايبين — كل المشتركين بييجوا 👏"
            : "كل الغايبين اتكلمنا معاهم مؤخرًا"}
        </div>
      ) : (
        <div className="fuList">
          {rows.map((r) => {
            const contacted =
              r.daysSinceFollowUp != null && r.daysSinceFollowUp < RECENT_CONTACT_DAYS;
            const contact = contactText(r);
            return (
              <div key={r.traineeId} className={`fuRow ${contacted ? "contacted" : ""}`}>
                <MemberAvatar name={r.traineeName} photoUrl={r.photoUrl} size={46} />
                <div className="fuInfo">
                  <Link className="fuName" to={`/trainees/${r.traineeId}`}>
                    {r.traineeName}
                  </Link>
                  <div className="fuSub">
                    <span>{r.planName}</span>
                    <span>
                      ينتهي {fmt(r.endDate)}
                      {r.daysLeft <= 7 && ` (فاضل ${countText(r.daysLeft, DAYS)})`}
                    </span>
                    <span>
                      {r.neverAttended
                        ? "ما جاش ولا مرة"
                        : `آخر حضور ${fmt(r.lastAttendance!)}`}
                    </span>
                    {r.phone && <span dir="ltr">{r.phone}</span>}
                  </div>
                  {contact && (
                    <div className="fuSub">
                      <span className={contacted ? "fuDone" : ""}>{contact}</span>
                    </div>
                  )}
                </div>
                <div className={`fuDays ${r.daysAbsent < 14 ? "mid" : ""}`}>
                  <strong>{n(r.daysAbsent)}</strong>
                  <span>يوم غياب</span>
                </div>
                <div className="fuActions">
                  <button
                    type="button"
                    className="fuBtn wa"
                    disabled={!r.phone || busyId === r.traineeId}
                    onClick={() => sendWhatsApp(r)}
                  >
                    <MessageCircle size={15} /> واتساب
                  </button>
                  <button
                    type="button"
                    className="fuBtn"
                    disabled={busyId === r.traineeId}
                    onClick={() => logCall(r)}
                  >
                    <Phone size={15} /> اتصلت
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default FollowUps;
