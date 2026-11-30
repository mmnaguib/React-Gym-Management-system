import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { BellRing, CalendarClock, CircleAlert, MessageCircle, RefreshCw } from "lucide-react";
import SubscrioptionServices, { RenewalRow } from "../services/Subscrioption";
import RenewModal from "../components/RenewModal";
import { useSettings } from "../context/SettingsContext";
import { renewalMessage, whatsAppLink } from "../utils/whatsapp";
import { hasAccess } from "../utils/Auth";
import "../assets/css/business.css";
import { countText, DAYS } from "../utils/arabic";

type Filter = "soon" | "expired" | "all";

const num = (n: number) => n.toLocaleString("ar-EG", { maximumFractionDigits: 2 });

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("ar-EG", { day: "numeric", month: "long" });

const statusOf = (d: number) => {
  if (d < 0) return { text: `منتهي من ${countText(Math.abs(d), DAYS)}`, cls: "danger" };
  if (d === 0) return { text: "ينتهي النهارده", cls: "danger" };
  if (d === 1) return { text: "ينتهي بكرة", cls: "warn" };
  if (d <= 10) return { text: `فاضل ${countText(d, DAYS)}`, cls: d <= 3 ? "warn" : "info" };
  return { text: `فاضل ${countText(d, DAYS)}`, cls: "info" };
};

const Renewals = () => {
  const { settings } = useSettings();
  const [rows, setRows] = useState<RenewalRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>("all");
  const [days, setDays] = useState<number | null>(null);
  const [renewing, setRenewing] = useState<RenewalRow | null>(null);

  const reminderDays = days ?? settings.subscriptionReminderDays ?? 7;
  const canOpenTrainee = hasAccess("Trainees");

  const load = async () => {
    setLoading(true);
    try {
      setRows(await SubscrioptionServices.getRenewals(reminderDays, 30));
    } catch {
      toast.error("تعذر تحميل التجديدات");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reminderDays]);

  const soon = useMemo(() => rows.filter((r) => r.daysLeft >= 0), [rows]);
  const expired = useMemo(() => rows.filter((r) => r.daysLeft < 0), [rows]);
  const visible = filter === "soon" ? soon : filter === "expired" ? expired : rows;
  const expectedRevenue = useMemo(() => rows.reduce((s, r) => s + (r.planActive ? r.planPrice : 0), 0), [rows]);

  return (
    <div className="bizPage">
      <header className="bizHeader">
        <div>
          <h1>التجديدات</h1>
          <p>العملاء اللي اشتراكاتهم قربت تخلص أو خلصت في آخر ٣٠ يوم ومجددوش.</p>
        </div>
        <div className="bizActions">
          <div className="bizField" style={{ minWidth: 170 }}>
            <label htmlFor="rnDays">ينتهي خلال</label>
            <select id="rnDays" value={reminderDays} onChange={(e) => setDays(Number(e.target.value))}>
              {[3, 7, 14, 30].map((d) => (
                <option key={d} value={d}>
                  {countText(d, DAYS)}
                </option>
              ))}
              {![3, 7, 14, 30].includes(reminderDays) && <option value={reminderDays}>{num(reminderDays)} أيام</option>}
            </select>
          </div>
        </div>
      </header>

      <div className="bizStats">
        <div className="bizStat">
          <span className="label">
            <CalendarClock size={16} /> قربت تخلص
          </span>
          <span className="value">{num(soon.length)}</span>
          <span className="hint">خلال {num(reminderDays)} أيام</span>
        </div>
        <div className="bizStat">
          <span className="label">
            <CircleAlert size={16} /> خلصت ومجددتش
          </span>
          <span className="value">{num(expired.length)}</span>
          <span className="hint">آخر ٣٠ يوم</span>
        </div>
        <div className="bizStat accent">
          <span className="label">
            <BellRing size={16} /> إيراد متوقع لو جددوا
          </span>
          <span className="value">
            {num(expectedRevenue)}
            <small>ج.م</small>
          </span>
          <span className="hint">بأسعار الباقات الحالية</span>
        </div>
      </div>

      <div className="bizCard">
        <div className="bizCardHeader">
          <div className="bizSegment" role="tablist">
            {(
              [
                ["all", "الكل", rows.length],
                ["soon", "قربت تخلص", soon.length],
                ["expired", "خلصت", expired.length],
              ] as [Filter, string, number][]
            ).map(([key, label, count]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={filter === key}
                className={filter === key ? "active" : ""}
                onClick={() => setFilter(key)}
              >
                {label}
                <span className="count">{num(count)}</span>
              </button>
            ))}
          </div>
          <button type="button" className="bizBtn ghost" onClick={load} title="تحديث" aria-label="تحديث">
            <RefreshCw size={16} />
          </button>
        </div>

        {loading ? (
          <div style={{ display: "grid", gap: 12 }}>
            {[1, 2, 3].map((i) => (
              <div key={i} className="bizSkeleton" />
            ))}
          </div>
        ) : visible.length === 0 ? (
          <div className="bizEmpty">
            <BellRing size={40} />
            <h4>مفيش حد محتاج تجديد هنا</h4>
            <p>كل الاشتراكات في الأمان 👌</p>
          </div>
        ) : (
          <div className="bizTableWrap">
            <table className="bizTable">
              <thead>
                <tr>
                  <th>العميل</th>
                  <th>الباقة</th>
                  <th>تاريخ الانتهاء</th>
                  <th>الحالة</th>
                  <th>متبقي عليه</th>
                  <th aria-label="إجراءات" />
                </tr>
              </thead>
              <tbody>
                {visible.map((r) => {
                  const st = statusOf(r.daysLeft);
                  const wa = whatsAppLink(
                    r.phone,
                    renewalMessage({
                      name: r.traineeName,
                      gymName: settings.gymName,
                      planName: r.planName,
                      daysLeft: r.daysLeft,
                      gymPhone: settings.gymPhone,
                    }),
                  );
                  return (
                    <tr key={r.traineeId}>
                      <td>
                        <div className="name">
                          {canOpenTrainee ? <Link to={`/trainees/${r.traineeId}`}>{r.traineeName}</Link> : r.traineeName}
                        </div>
                        <div className="sub">{r.phone || "مفيش رقم"}</div>
                      </td>
                      <td>
                        {r.planName}
                        {!r.planActive && <div className="sub">الباقة متوقفة</div>}
                      </td>
                      <td>{formatDate(r.endDate)}</td>
                      <td>
                        <span className={`bizBadge ${st.cls}`}>{st.text}</span>
                      </td>
                      <td className="num">{r.remaining > 0 ? `${num(r.remaining)} ج.م` : "—"}</td>
                      <td>
                        <div className="rowActions">
                          {wa && (
                            <a className="bizBtn whatsapp" href={wa} target="_blank" rel="noreferrer">
                              <MessageCircle size={16} />
                              تذكير
                            </a>
                          )}
                          <button
                            type="button"
                            className="bizBtn primary sm"
                            disabled={!r.planActive}
                            title={r.planActive ? "" : "الباقة متوقفة — سجّل اشتراك بباقة تانية"}
                            onClick={() => setRenewing(r)}
                          >
                            تجديد
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {renewing && (
        <RenewModal
          row={renewing}
          onClose={() => setRenewing(null)}
          onDone={() => {
            setRenewing(null);
            load();
          }}
        />
      )}
    </div>
  );
};

export default Renewals;
