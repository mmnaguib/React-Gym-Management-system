import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import AttendanceCalendar from "../components/AttendanceCalendar";
import PaymentRequestForm from "../components/PaymentRequestForm";
import ParentServices, {
  ChildSummary,
  ParentProfile,
  PaymentRequestRow,
} from "../services/ParentServices";
import { useSettings } from "../context/SettingsContext";
import { logout } from "../utils/Auth";
import { assetUrl } from "../utils/media";
// import { imgUrl } from '../utils/imgUrl'
import {
  currentSubscription,
  dayKey,
  formatDate,
  getDayStatus,
  num,
  paidOf,
  remainingOf,
} from "../utils/TraineeDetailUtils";
import "../assets/css/parentPortal.css";

const WEEKLY_OFF_DAY = 5; // الجمعة

type RowStatus = "active" | "soon" | "expired";
const statusMeta: Record<RowStatus, { label: string; cls: string }> = {
  active: { label: "ساري", cls: "success" },
  soon: { label: "ينتهي قريبًا", cls: "warn" },
  expired: { label: "منتهي", cls: "danger" },
};
const requestStatusLabel: Record<PaymentRequestRow["status"], string> = {
  Pending: "قيد المراجعة",
  Approved: "تم التأكيد",
  Rejected: "مرفوض",
};

const getRowStatus = (endDate: string): RowStatus => {
  const today = dayKey(new Date());
  const end = dayKey(endDate);
  if (end < today) return "expired";
  const diffDays = Math.round(
    (new Date(end).getTime() - new Date(today).getTime()) / 86400000,
  );
  return diffDays <= 7 ? "soon" : "active";
};

const ParentPortal = () => {
  const navigate = useNavigate();
  const { settings } = useSettings();

  const [profile, setProfile] = useState<ParentProfile | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const now = new Date();
  const [calYear, setCalYear] = useState(now.getFullYear());
  const [calMonth, setCalMonth] = useState(now.getMonth());
  const [attendanceDates, setAttendanceDates] = useState<Set<string>>(
    new Set(),
  );
  const [calLoading, setCalLoading] = useState(true);

  const [requests, setRequests] = useState<PaymentRequestRow[]>([]);
  const [showPayForm, setShowPayForm] = useState(false);

  useEffect(() => {
    ParentServices.getMyChildren()
      .then((res) => {
        setProfile(res);
        if (res.children.length > 0) setSelectedId(res.children[0].id);
      })
      .catch((err) => {
        console.error(err);
        setError("تعذر تحميل البيانات");
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    let active = true;
    setCalLoading(true);
    ParentServices.getChildAttendance(selectedId, calYear, calMonth + 1)
      .then((dates) => active && setAttendanceDates(new Set(dates)))
      .catch(() => active && setAttendanceDates(new Set()))
      .finally(() => active && setCalLoading(false));
    return () => {
      active = false;
    };
  }, [selectedId, calYear, calMonth]);

  const loadRequests = () => {
    if (!selectedId) return;
    ParentServices.getPaymentRequests(selectedId)
      .then(setRequests)
      .catch(() => setRequests([]));
  };
  useEffect(loadRequests, [selectedId]);

  const selectedChild: ChildSummary | null =
    profile?.children.find((c) => c.id === selectedId) ?? null;
  const current = selectedChild
    ? currentSubscription(selectedChild.subscriptions)
    : null;
  const remaining = current ? remainingOf(current) : 0;
  const hasPendingRequest = requests.some((r) => r.status === "Pending");

  const monthSummary = useMemo(() => {
    if (!selectedChild) return { present: 0, absent: 0 };
    const days = new Date(calYear, calMonth + 1, 0).getDate();
    let present = 0;
    let absent = 0;
    for (let d = 1; d <= days; d++) {
      const iso = `${calYear}-${String(calMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const status = getDayStatus(
        iso,
        attendanceDates,
        selectedChild.subscriptions,
        WEEKLY_OFF_DAY,
      );
      if (status === "present") present++;
      if (status === "absent") absent++;
    }
    return { present, absent };
  }, [selectedChild, attendanceDates, calYear, calMonth]);

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  if (loading) return <p style={{ padding: 24 }}>جاري التحميل...</p>;
  if (error || !profile)
    return <p style={{ padding: 24 }}>{error || "تعذر عرض البيانات"}</p>;

  return (
    <div className="ppPage">
      <header className="ppHeader">
        <button type="button" className="ppLogoutBtn" onClick={handleLogout}>
          خروج
        </button>
        <div className="ppBrand">
          <span>{settings.gymName}</span>
          {settings.logoUrl ? (
            <img
              src={assetUrl(settings.logoUrl)}
              alt=""
              className="ppLogo"
            />
          ) : (
            <div className="ppLogo placeholder" aria-hidden="true">
              {(settings.gymName || "G").trim().charAt(0)}
            </div>
          )}
        </div>
      </header>

      <main className="ppContent">
        <p className="ppWelcome">
          أهلًا، {profile.firstName} {profile.lastName}
        </p>
        <h1 className="ppTitle">متابعة أبنائك</h1>

        {profile.children.length === 0 ? (
          <p className="ppEmpty">لا يوجد أبناء مسجّلين على حسابك</p>
        ) : (
          <>
            <div className="ppChildTabs">
              {profile.children.map((c) => (
                <button
                  key={c.id}
                  className={c.id === selectedId ? "active" : ""}
                  onClick={() => setSelectedId(c.id)}
                >
                  {c.firstName}
                </button>
              ))}
            </div>

            {selectedChild && (
              <>
                <div className="ppCard">
                  {current ? (
                    <>
                      <span
                        className={`ppBadge ${statusMeta[getRowStatus(current.endDate)].cls}`}
                      >
                        {statusMeta[getRowStatus(current.endDate)].label}
                      </span>
                      <ul className="ppKeyValue">
                        <li>
                          <span>الباقة</span>
                          <strong>{current.planName}</strong>
                        </li>
                        <li>
                          <span>ينتهي في</span>
                          <strong>{formatDate(current.endDate)}</strong>
                        </li>
                        <li>
                          <span>المتبقي للدفع</span>
                          <strong className={remaining > 0 ? "ppDanger" : ""}>
                            {remaining > 0
                              ? `${num(remaining)} ج.م`
                              : "لا يوجد متبقي"}
                          </strong>
                        </li>
                      </ul>

                      {remaining > 0 && (
                        <div className="ppPaySection">
                          {hasPendingRequest ? (
                            <p className="ppPendingNote">
                              فيه طلب سداد قيد المراجعة من إدارة الجيم
                            </p>
                          ) : (
                            <button
                              type="button"
                              className="ppPrimaryBtn ppPayBtn"
                              onClick={() => setShowPayForm(true)}
                            >
                              سداد المتبقي
                            </button>
                          )}
                        </div>
                      )}
                    </>
                  ) : (
                    <p className="ppEmpty">لا يوجد اشتراك حالي</p>
                  )}
                </div>

                <div className="ppSummaryRow">
                  <div className="ppSummaryBox absent">
                    <div className="ppSummaryNum">
                      {monthSummary.absent.toLocaleString("ar-EG")}
                    </div>
                    <div className="ppSummaryLabel">أيام غياب</div>
                  </div>
                  <div className="ppSummaryBox present">
                    <div className="ppSummaryNum">
                      {monthSummary.present.toLocaleString("ar-EG")}
                    </div>
                    <div className="ppSummaryLabel">أيام حضور</div>
                  </div>
                </div>

                <AttendanceCalendar
                  year={calYear}
                  month={calMonth}
                  onChangeMonth={(y, m) => {
                    setCalYear(y);
                    setCalMonth(m);
                  }}
                  attendanceDates={attendanceDates}
                  subscriptions={selectedChild.subscriptions}
                  weeklyOffDay={WEEKLY_OFF_DAY}
                  loading={calLoading}
                />

                <p className="ppFooterNote">
                  للعرض فقط — للتعديل تواصل مع إدارة الجيم
                </p>
              </>
            )}
          </>
        )}
      </main>

      {showPayForm && current && selectedChild && (
        <PaymentRequestForm
          childId={selectedChild.id}
          subscriptionId={current.id}
          remaining={remaining}
          onClose={() => setShowPayForm(false)}
          onSent={loadRequests}
        />
      )}
    </div>
  );
};

export default ParentPortal;
