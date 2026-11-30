import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import TraineeServices from "../services/TraineeServices";
import AttendanceServices from "../services/AttendanceServices";
import { useSettings } from "../context/SettingsContext";
import AttendanceCalendar from "../components/AttendanceCalendar";
import SubscriptionsTab from "../components/SubscriptionsTab";
import PaymentsTab from "../components/PaymentsTab";
import QuickPaymentPanel from "../components/QuickPaymentPanel";
import RenewModal from "../components/RenewModal";
import PlanServices from "../services/Plan";
import { RenewalRow } from "../services/Subscrioption";
import { toast } from "react-toastify";
import {
  calcAge,
  currentSubscription,
  dayKey,
  getDayStatus,
  getOverallStatus,
  num,
  paidOf,
  remainingOf,
  statusMeta,
  TraineeDetail,
} from "../utils/TraineeDetailUtils";
import "../assets/css/traineeDetails.css";
import { canEdit, hasAccess } from "../utils/Auth";
import MembershipCardModal from "../components/MembershipCardModal";
import MemberAvatar from "../components/MemberAvatar";
import PhotoCaptureModal from "../components/PhotoCaptureModal";
import FreezePanel from "../components/FreezePanel";
import ChangePlanModal from "../components/ChangePlanModal";
import { Camera } from "lucide-react";
import { countText, YEARS } from "../utils/arabic";

type Tab = "attendance" | "payments" | "subscriptions" | "overview";

// الجمعة = 5 في JS Date.getDay()؛ عدّلها لو الجيم بيقفل يوم تاني
const WEEKLY_OFF_DAY = 5;

const MemberDetails = () => {
  const { id } = useParams();
  const traineeId = Number(id);
  const { settings } = useSettings();
  const reminderDays = settings.subscriptionReminderDays || 7;

  const [trainee, setTrainee] = useState<TraineeDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<Tab>("attendance");
  const [showCard, setShowCard] = useState(false);
  const [assigningCard, setAssigningCard] = useState(false);
  const [showPhoto, setShowPhoto] = useState(false);
  const [showChangePlan, setShowChangePlan] = useState(false);
  const [showPay, setShowPay] = useState(false);
  const [renewRow, setRenewRow] = useState<RenewalRow | null>(null);

  const now = new Date();
  const [calYear, setCalYear] = useState(now.getFullYear());
  const [calMonth, setCalMonth] = useState(now.getMonth());
  const [attendanceDates, setAttendanceDates] = useState<Set<string>>(
    new Set(),
  );
  const [calLoading, setCalLoading] = useState(true);

  const loadTrainee = () => {
    setLoading(true);
    TraineeServices.getTrainee(traineeId)
      .then(setTrainee)
      .catch((err) => {
        console.error(err);
        setError("تعذر تحميل بيانات العميل");
      })
      .finally(() => setLoading(false));
  };

  useEffect(loadTrainee, [traineeId]);

  // تحديث هادي من غير "جاري التحميل" (بعد التجميد أو تغيير الصورة)
  const refreshTrainee = () => {
    TraineeServices.getTrainee(traineeId)
      .then(setTrainee)
      .catch(() => {});
  };

  useEffect(() => {
    let active = true;
    setCalLoading(true);
    AttendanceServices.getTraineeAttendance(traineeId, calYear, calMonth + 1)
      .then((dates: string[]) => {
        if (active) setAttendanceDates(new Set(dates));
      })
      .catch(() => active && setAttendanceDates(new Set()))
      .finally(() => active && setCalLoading(false));
    return () => {
      active = false;
    };
  }, [traineeId, calYear, calMonth]);

  const monthSummary = useMemo(() => {
    if (!trainee) return { present: 0, absent: 0 };
    const days = new Date(calYear, calMonth + 1, 0).getDate();
    let present = 0;
    let absent = 0;
    for (let d = 1; d <= days; d++) {
      const iso = `${calYear}-${String(calMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const status = getDayStatus(
        iso,
        attendanceDates,
        trainee.subscriptions,
        WEEKLY_OFF_DAY,
      );
      if (status === "present") present++;
      if (status === "absent") absent++;
    }
    return { present, absent };
  }, [trainee, attendanceDates, calYear, calMonth]);

  if (loading) return <p>جاري التحميل...</p>;
  if (error || !trainee) return <p>{error || "العميل غير موجود"}</p>;

  const current = currentSubscription(trainee.subscriptions);
  const age = calcAge(trainee.birthDate);
  const isMinor = age < 18;
  const status = getOverallStatus(trainee, current, reminderDays);
  const remaining = current ? remainingOf(current) : 0;

  return (
    <div className="memberDetailsPage">
      <Link className="backLink" to="/trainees">
        <ChevronRight size={16} />
        العودة للعملاء
      </Link>

      <div className="mdCard mdHeader">
        <div className="mdActions">
          {current && remaining > 0 && hasAccess("Payments") && (
            <button
              type="button"
              className="mdPrimaryBtn"
              onClick={() => setShowPay(true)}
            >
              + تسجيل دفعة
            </button>
          )}
          {current && hasAccess("Plans") && (
            <button
              type="button"
              className="mdOutlineBtn"
              onClick={async () => {
                // سعر الباقة الحالي (التجديد بيتحاسب بسعر الباقة النهارده)
                try {
                  const plans = await PlanServices.getPlans(true);
                  const plan = plans.find((p: any) => p.id === current.planId);
                  if (!plan) return toast.error("الباقة مش موجودة");
                  if (!plan.isActive)
                    return toast.error("الباقة دي متوقفة — سجّل اشتراك بباقة تانية");
                  setRenewRow({
                    traineeId: trainee.id,
                    traineeName: `${trainee.firstName} ${trainee.lastName}`,
                    phone: trainee.phone,
                    subscriptionId: current.id,
                    planId: plan.id,
                    planName: plan.name,
                    planPrice: plan.price,
                    offerPrice: plan.offerPrice ?? null,
                    offerName: plan.offer?.name ?? null,
                    planActive: plan.isActive,
                    endDate: current.endDate,
                    daysLeft: 0,
                    remaining: remainingOf(current),
                  });
                } catch {
                  toast.error("تعذر تحميل بيانات الباقة");
                }
              }}
            >
              تجديد اشتراك
            </button>
          )}
          {current && canEdit("Plans") && current.endDate >= new Date().toISOString().slice(0, 10) && (
            <button
              type="button"
              className="mdOutlineBtn"
              onClick={() => setShowChangePlan(true)}
            >
              ترقية / تخفيض الباقة
            </button>
          )}
          {trainee.cardNumber ? (
            <button
              type="button"
              className="mdOutlineBtn"
              onClick={() => setShowCard(true)}
            >
              كارت العضوية
            </button>
          ) : (
            <button
              type="button"
              className="mdOutlineBtn"
              disabled={assigningCard}
              onClick={async () => {
                setAssigningCard(true);
                try {
                  const cardNumber = await TraineeServices.assignCardNumber(trainee.id);
                  setTrainee({ ...trainee, cardNumber });
                  setShowCard(true);
                } catch (err: any) {
                  toast.error(err?.response?.data?.message ?? "تعذر إنشاء رقم الكارت");
                } finally {
                  setAssigningCard(false);
                }
              }}
            >
              إنشاء كارت عضوية
            </button>
          )}
          <Link className="mdOutlineBtn" to={`/members/${trainee.id}/edit`}>
            تعديل
          </Link>
        </div>

        <div className="mdIdentity">
          {hasAccess("Trainees") || hasAccess("NewTrainee") ? (
            <button
              type="button"
              className="avatarEditBtn"
              title={trainee.photoUrl ? "تغيير الصورة" : "إضافة صورة"}
              aria-label={trainee.photoUrl ? "تغيير صورة العضو" : "إضافة صورة للعضو"}
              onClick={() => setShowPhoto(true)}
            >
              <MemberAvatar
                name={trainee.firstName}
                photoUrl={trainee.photoUrl}
                size={64}
              />
              <span className="avatarEditBadge">
                <Camera size={13} />
              </span>
            </button>
          ) : (
            <MemberAvatar name={trainee.firstName} photoUrl={trainee.photoUrl} size={64} />
          )}
          <div>
            <div className="mdNameRow">
              <h2>
                {trainee.firstName} {trainee.lastName}
              </h2>
              <span className={`badge ${statusMeta[status].cls}`}>
                {statusMeta[status].label}
              </span>
              {isMinor && <span className="badge info">قاصر</span>}
            </div>
            <div className="mdSub">
              كارت رقم {trainee.cardNumber || "—"} —{" "}
              {countText(age, YEARS)} — {trainee.phone || "—"}
            </div>
          </div>
        </div>
      </div>

      {current && (
        <div style={{ marginBottom: 16 }}>
          <FreezePanel subscriptionId={current.id} onChanged={refreshTrainee} />
        </div>
      )}

      {showChangePlan && current && (
        <ChangePlanModal
          subscriptionId={current.id}
          currentPlanId={current.planId}
          title={`${trainee.firstName} ${trainee.lastName} · الباقة الحالية: ${current.planName}`}
          onClose={() => setShowChangePlan(false)}
          onDone={refreshTrainee}
        />
      )}

      {showPhoto && (
        <PhotoCaptureModal
          title={`صورة ${trainee.firstName}`}
          hasPhoto={!!trainee.photoUrl}
          onSave={async (blob) => {
            const photoUrl = await TraineeServices.uploadPhoto(trainee.id, blob);
            setTrainee({ ...trainee, photoUrl });
            toast.success("تم حفظ الصورة");
          }}
          onDelete={async () => {
            await TraineeServices.deletePhoto(trainee.id);
            setTrainee({ ...trainee, photoUrl: null });
          }}
          onClose={() => setShowPhoto(false)}
        />
      )}

      {showCard && trainee.cardNumber && (
        <MembershipCardModal
          memberName={`${trainee.firstName} ${trainee.lastName}`}
          cardNumber={trainee.cardNumber}
          subtitle={current?.planName}
          onClose={() => setShowCard(false)}
        />
      )}

      <div className="mdTabs">
        <button
          className={tab === "attendance" ? "active" : ""}
          onClick={() => setTab("attendance")}
        >
          الحضور
        </button>
        <button
          className={tab === "payments" ? "active" : ""}
          onClick={() => setTab("payments")}
        >
          المدفوعات
        </button>
        <button
          className={tab === "subscriptions" ? "active" : ""}
          onClick={() => setTab("subscriptions")}
        >
          الاشتراكات
        </button>
        <button
          className={tab === "overview" ? "active" : ""}
          onClick={() => setTab("overview")}
        >
          نظرة عامة
        </button>
      </div>

      <div className="mdGrid">
        <div className="mdSide">
          <div className="mdCard">
            <h3>ملخص الشهر</h3>
            <div className="mdSummaryRow">
              <div className="summaryBox absent">
                <div className="summaryNum">
                  {monthSummary.absent.toLocaleString("ar-EG")}
                </div>
                <div className="summaryLabel">أيام غياب</div>
              </div>
              <div className="summaryBox present">
                <div className="summaryNum">
                  {monthSummary.present.toLocaleString("ar-EG")}
                </div>
                <div className="summaryLabel">أيام حضور</div>
              </div>
            </div>
          </div>

          <div className="mdCard">
            <h3>الاشتراك الحالي</h3>
            {current ? (
              <ul className="mdKeyValue">
                <li>
                  <span>الباقة</span>
                  <strong>{current.planName}</strong>
                </li>
                <li>
                  <span>من</span>
                  <strong>{dayKey(current.startDate)}</strong>
                </li>
                <li>
                  <span>إلى</span>
                  <strong>{dayKey(current.endDate)}</strong>
                </li>
                <li>
                  <span>المدفوع / المتبقي</span>
                  <strong>
                    {num(paidOf(current))} / {num(remainingOf(current))} ج.م
                  </strong>
                </li>
              </ul>
            ) : (
              <p className="mdEmpty">لا يوجد اشتراك</p>
            )}
          </div>

          {isMinor && trainee.parent && (
            <div className="mdCard parentCard">
              <h3>ولي الأمر</h3>
              <ul className="mdKeyValue">
                <li>
                  <span>الاسم</span>
                  <strong>
                    {trainee.parent.firstName} {trainee.parent.lastName}
                  </strong>
                </li>
                <li>
                  <span>التليفون</span>
                  <strong>{trainee.parent.phone || "—"}</strong>
                </li>
              </ul>
            </div>
          )}
        </div>

        <div className="mdMain">
          {tab === "attendance" && (
            <AttendanceCalendar
              year={calYear}
              month={calMonth}
              onChangeMonth={(y, m) => {
                setCalYear(y);
                setCalMonth(m);
              }}
              attendanceDates={attendanceDates}
              subscriptions={trainee.subscriptions}
              weeklyOffDay={WEEKLY_OFF_DAY}
              loading={calLoading}
            />
          )}
          {tab === "payments" && (
            <PaymentsTab subscriptions={trainee.subscriptions} />
          )}
          {tab === "subscriptions" && (
            <SubscriptionsTab subscriptions={trainee.subscriptions} />
          )}
          {tab === "overview" && (
            <div className="mdCard">
              <h3>نظرة عامة</h3>
              <p className="mdHint">
                {trainee.firstName} {trainee.lastName} — اشترك أول مرة في{" "}
                {trainee.subscriptions.length
                  ? trainee.subscriptions[trainee.subscriptions.length - 1]
                      .startDate
                  : "—"}
                ، وعنده {trainee.subscriptions.length.toLocaleString("ar-EG")}{" "}
                اشتراك إجمالًا.
              </p>
            </div>
          )}
        </div>
      </div>

      {renewRow && (
        <RenewModal
          row={renewRow}
          onClose={() => setRenewRow(null)}
          onDone={() => {
            setRenewRow(null);
            loadTrainee();
          }}
        />
      )}

      {showPay && current && (
        <QuickPaymentPanel
          subscription={current}
          remaining={remainingOf(current)}
          onClose={() => setShowPay(false)}
          onSaved={loadTrainee}
        />
      )}
    </div>
  );
};

export default MemberDetails;
