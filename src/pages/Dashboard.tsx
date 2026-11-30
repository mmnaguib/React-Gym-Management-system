import { ReactNode, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import {
  CalendarClock,
  CircleAlert,
  MessageCircle,
  Plus,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
  UserCog,
  Dumbbell,
  TrendingDown,
  Banknote,
} from "lucide-react";
import PageTitle from "../components/PageTitle";
import RenewModal from "../components/RenewModal";
import AttendanceServices from "../services/AttendanceServices";
import DashboardServices, {
  DashboardSummary,
} from "../services/DashboardServices";
import { RenewalRow } from "../services/Subscrioption";
import {
  AttendanceRow,
  formatTime,
  methodLabel,
} from "../utils/AttendanceUtils";
import { hasAccess } from "../utils/Auth";
import { useSettings } from "../context/SettingsContext";
import { renewalMessage, whatsAppLink } from "../utils/whatsapp";
import {
  findSource,
  growthText,
  growthTone,
  revenueSources,
  sourceMeta,
} from "../utils/revenueUtils";
import "../assets/css/dashboard.css";
import "../assets/css/revenue.css";
import "../assets/css/business.css";
import { countText, DAYS } from "../utils/arabic";

const num = (n: number) =>
  n.toLocaleString("ar-EG", { maximumFractionDigits: 0 });

const daysText = (d: number) => {
  if (d === 0) return "ينتهي النهارده";
  if (d === 1) return "ينتهي بكرة";
  if (d === 2) return "ينتهي بعد يومين";
  return `ينتهي بعد ${countText(d, DAYS)}`;
};

// مؤشر المقارنة: ▲ / ▼ نسبة التغيير. invert = الزيادة وحشة (زي المصروفات)
const Trend = ({
  value,
  label,
  invert = false,
}: {
  value: number | null | undefined;
  label: string;
  invert?: boolean;
}) => {
  if (value == null) return <span className="hint">{label}: مفيش بيانات للمقارنة</span>;
  const tone = growthTone(invert ? -value : value);
  return (
    <span className="hint">
      <span className={`revGrowth ${tone}`}>{growthText(value)}</span> {label}
    </span>
  );
};

// الكارت بيبقى لينك لصفحة التجديدات بس لو المستخدم عنده صلاحيتها
const RenewalsCard = ({
  linked,
  children,
}: {
  linked: boolean;
  children: ReactNode;
}) =>
  linked ? (
    <Link className="bizStat" to="/renewals">
      {children}
    </Link>
  ) : (
    <div className="bizStat">{children}</div>
  );

const Dashboard = () => {
  const { settings } = useSettings();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [todaySign, setTodaySign] = useState<AttendanceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [renewing, setRenewing] = useState<RenewalRow | null>(null);

  const canRenew = hasAccess("Plans");
  const canAddTrainee = hasAccess("NewTrainee");
  const canAttendance = hasAccess("Attendance");

  const today = new Date().toLocaleDateString("ar-EG", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const load = async () => {
    try {
      const [s, att] = await Promise.all([
        DashboardServices.getSummary(),
        AttendanceServices.getToday(),
      ]);
      setSummary(s);
      setTodaySign(att);
    } catch {
      toast.error("تعذر تحميل لوحة التحكم");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const s = summary;

  return (
    <div className="dashboardContent bizPage">
      <div className="dashboardHeader" style={{ marginBottom: 0 }}>
        <PageTitle title="لوحة التحكم" desc={today} />
        <div className="dashboardBtns">
          {canAttendance && (
            <Link className="headerBtn default" to="/attendance">
              تسجيل حضور
            </Link>
          )}
          {canAddTrainee && (
            <Link className="headerBtn primary" to="/trainees/new">
              <Plus size={16} />
              عميل جديد
            </Link>
          )}
        </div>
      </div>

      <div className="bizStats">
        <div className="bizStat">
          <span className="label">
            <UserCheck size={16} /> حاضرين اليوم
          </span>
          <span className="value">
            {loading ? "—" : num(s?.todayAttendance ?? 0)}
          </span>
          {s && (
            <Trend
              value={s.attendanceGrowth}
              label={`عن نفس اليوم الأسبوع اللي فات (${num(s.attendanceLastWeek ?? 0)})`}
            />
          )}
        </div>
        {s && s.todayRevenue !== undefined && (
          <div className="bizStat">
            <span className="label">
              <Banknote size={16} /> إيراد النهارده
            </span>
            <span className="value">
              {num(s.todayRevenue)}
              <small>ج.م</small>
            </span>
            <Trend
              value={s.todayRevenueGrowth}
              label={`عن إمبارح لنفس الساعة (${num(s.yesterdayRevenue ?? 0)})`}
            />
          </div>
        )}
        <div className="bizStat">
          <span className="label">
            <UserCog size={16} /> الموظفين النشطين
          </span>
          <span className="value">
            {loading ? "—" : num(s?.staffCounts ?? 0)}
          </span>
          <span className="hint">منهم {num(s?.captainCounts ?? 0)} كابتن</span>
        </div>
        <div className="bizStat">
          <span className="label">
            <Dumbbell size={16} /> الكباتن النشطين
          </span>
          <span className="value">
            {loading ? "—" : num(s?.captainCounts ?? 0)}
          </span>
          <span className="hint">
            {s && s.captainCounts > 0
              ? `${num(Math.round((s.activeMembers ?? 0) / s.captainCounts))} مشترك لكل كابتن`
              : "—"}
          </span>
        </div>
        <div className="bizStat">
          <span className="label">
            <Users size={16} /> مشتركين حاليًا
          </span>
          <span className="value">
            {loading ? "—" : num(s?.activeMembers ?? 0)}
          </span>
          {s && (
            <Trend
              value={s.activeMembersGrowth}
              label={`عن الشهر اللي فات (${num(s.activeMembersMonthAgo ?? 0)})`}
            />
          )}
          <span className="hint">
            <UserPlus size={12} style={{ verticalAlign: "-2px" }} />{" "}
            {num(s?.newTraineesThisMonth ?? 0)} عميل جديد الشهر ده
            {s?.newTraineesGrowth != null && (
              <>
                {" "}
                <span className={`revGrowth ${growthTone(s.newTraineesGrowth)}`}>
                  {growthText(s.newTraineesGrowth)}
                </span>
              </>
            )}
          </span>
        </div>
        <RenewalsCard linked={canRenew}>
          <span className="label">
            <CalendarClock size={16} /> تنتهي خلال{" "}
            {countText(s?.reminderDays ?? settings.subscriptionReminderDays, DAYS)}
          </span>
          <span className="value">
            {loading ? "—" : num(s?.expiringSoonCount ?? 0)}
          </span>
          <span className="hint" style={{ color: "var(--warn)" }}>
            تحتاج متابعة
          </span>
        </RenewalsCard>
        <RenewalsCard linked={canRenew}>
          <span className="label">
            <CircleAlert size={16} /> اشتراكات منتهية
          </span>
          <span className="value">
            {loading ? "—" : num(s?.expiredCount ?? 0)}
          </span>
          <span className="hint" style={{ color: "var(--danger)" }}>
            لم تُجدد بعد
          </span>
        </RenewalsCard>
        <div className="bizStat accent">
          <span className="label">
            <Wallet size={16} /> إيراد الشهر
          </span>
          <span className="value">
            {loading ? "—" : num(s?.monthRevenue ?? 0)}
            <small>ج.م</small>
          </span>
          {s?.monthBySource && s.monthRevenue > 0 && (
            <div
              className="revSplitBar"
              style={{ height: 6, margin: "6px 0 2px" }}
              title={revenueSources
                .map(
                  (src) =>
                    `${sourceMeta[src].label}: ${num(
                      findSource(s.monthBySource, src)?.amount ?? 0,
                    )}`,
                )
                .join(" · ")}
            >
              {revenueSources.map((src) => (
                <span
                  key={src}
                  style={{
                    width: `${findSource(s.monthBySource, src)?.percent ?? 0}%`,
                    backgroundColor: sourceMeta[src].color,
                  }}
                />
              ))}
            </div>
          )}
          {s?.monthBySource && (
            <span className="hint">
              {revenueSources
                .map(
                  (src) =>
                    `${sourceMeta[src].short} ${num(
                      findSource(s.monthBySource, src)?.amount ?? 0,
                    )}`,
                )
                .join(" · ")}
            </span>
          )}
          {s && (
            <Trend
              value={s.revenueGrowth}
              label={`عن نفس الفترة الشهر اللي فات (${num(s.prevMonthToDateRevenue ?? 0)})`}
            />
          )}
        </div>
        {/* المصروفات وصافي الربح بيظهروا بس لمن عنده صلاحية المصروفات أو التقارير */}
        {s?.monthExpenses != null && (
          <div className="bizStat">
            <span className="label">
              <TrendingDown size={16} /> مصروفات الشهر
            </span>
            <span className="value">
              {num(s.monthExpenses)}
              <small>ج.م</small>
            </span>
            <Trend
              value={s.expensesGrowth}
              invert
              label={`عن نفس الفترة الشهر اللي فات (${num(s.prevMonthExpenses ?? 0)})`}
            />
          </div>
        )}
        {s?.netProfit != null && (
          <div className="bizStat accent">
            <span className="label">
              <Wallet size={16} /> صافي ربح الشهر
            </span>
            <span
              className="value"
              style={{ color: s.netProfit < 0 ? "var(--danger)" : undefined }}
            >
              {num(s.netProfit)}
              <small>ج.م</small>
            </span>
            <Trend
              value={s.netProfitGrowth}
              label={`عن نفس الفترة الشهر اللي فات (${num(s.prevNetProfit ?? 0)})`}
            />
          </div>
        )}
      </div>

      {!!s?.lowStockCount && hasAccess("Products") && (
        <Link
          to="/products"
          className="bizCard"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            padding: "12px 16px",
            borderColor: "var(--warn-border)",
            background: "var(--warn-bg)",
            color: "var(--warn)",
            fontWeight: 600,
            textDecoration: "none",
          }}
        >
          <CircleAlert size={18} />
          {num(s.lowStockCount)} منتج قرب يخلص من المخزون — راجع المنتجات
        </Link>
      )}

      <div className="bizGrid2">
        <div className="bizCard">
          <div className="bizCardHeader">
            <h3>آخر الحضور اليوم</h3>
            {canAttendance && <Link to="/attendance">عرض الكل</Link>}
          </div>
          {todaySign.length === 0 ? (
            <div className="bizEmpty">
              <UserCheck size={36} />
              <p>لسه محدش سجّل حضور النهارده</p>
            </div>
          ) : (
            <div className="bizTableWrap">
              <table className="bizTable">
                <thead>
                  <tr>
                    <th>الاسم</th>
                    <th>الوقت</th>
                    <th>الطريقة</th>
                  </tr>
                </thead>
                <tbody>
                  {todaySign.slice(0, 8).map((row) => (
                    <tr key={row.id}>
                      <td className="name">{row.traineeName}</td>
                      <td>{formatTime(row.checkInTime)}</td>
                      <td>
                        <span className="bizBadge muted">
                          {methodLabel(row.method)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="bizCard">
          <div className="bizCardHeader">
            <h3>اشتراكات قربت تنتهي</h3>
            {canRenew && <Link to="/renewals">كل التجديدات</Link>}
          </div>
          {!s || s.expiring.length === 0 ? (
            <div className="bizEmpty">
              <CalendarClock size={36} />
              <p>مفيش اشتراكات بتخلص قريب</p>
            </div>
          ) : (
            <ul className="bizList">
              {s.expiring.map((m) => {
                const wa = whatsAppLink(
                  m.phone,
                  renewalMessage({
                    name: m.traineeName,
                    gymName: settings.gymName,
                    planName: m.planName,
                    daysLeft: m.daysLeft,
                    gymPhone: settings.gymPhone,
                  }),
                );
                return (
                  <li key={m.traineeId}>
                    <div>
                      <div className="cellName" style={{ fontWeight: 600 }}>
                        {m.traineeName}
                      </div>
                      <div
                        className="subText"
                        style={{
                          fontSize: 12,
                          color:
                            m.daysLeft <= 2 ? "var(--danger)" : "var(--muted)",
                        }}
                      >
                        {m.planName} · {daysText(m.daysLeft)}
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: 6 }}>
                      {wa && (
                        <a
                          className="bizBtn whatsapp"
                          href={wa}
                          target="_blank"
                          rel="noreferrer"
                          title="تذكير واتساب"
                          aria-label="تذكير واتساب"
                        >
                          <MessageCircle size={16} />
                        </a>
                      )}
                      {canRenew && m.planActive && (
                        <button
                          type="button"
                          className="bizBtn primary sm"
                          onClick={() => setRenewing(m)}
                        >
                          تجديد
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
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

export default Dashboard;
