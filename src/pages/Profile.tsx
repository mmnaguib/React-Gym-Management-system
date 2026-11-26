import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { CheckCircle2, Circle, MessageCircle, QrCode } from "lucide-react";
import MembershipCardModal from "../components/MembershipCardModal";
import MemberAvatar from "../components/MemberAvatar";
import "../assets/css/memberPhoto.css";
import "../assets/css/membershipCard.css";
import TraineeServices from "../services/TraineeServices";
import { useSettings } from "../context/SettingsContext";
import { logout } from "../utils/Auth";
import { assetUrl } from "../utils/media";
// import { imgUrl } from '../utils/imgUrl'
import CaptainIntakeModal from "../components/CaptainIntakeModel";
import {
  dayNamesAr,
  formatDate,
  MyProfileData,
  num,
  progressPercent,
  restLabel,
} from "../utils/myProfileUtils";
import "../assets/css/myProfile.css";
import ChatServices from "../services/ChatServices";
import ChatDrawer from "../components/ChatDrawer";
import { badgeCount } from "../utils/ChatUtils";

const MyProfile = () => {
  const navigate = useNavigate();
  const { settings } = useSettings();
  const [chatConvId, setChatConvId] = useState<number | null>(null);
  const [captainName, setCaptainName] = useState("");
  const [chatOpen, setChatOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [showCard, setShowCard] = useState(false);
  const [data, setData] = useState<MyProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showFullWeek, setShowFullWeek] = useState(false);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  const load = () => {
    TraineeServices.getMyProfile()
      .then(setData)
      .catch((err) => {
        console.error(err);
        setError("تعذر تحميل بياناتك");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);
  // الشات متاح أول ما يكون عنده كابتن (حتى لو الخطة لسه ما اتنشرتش)
  const hasCaptain = !!data?.hasCaptain;
  useEffect(() => {
    if (!hasCaptain) return;
    ChatServices.getOrCreateWithCaptain()
      .then((c) => {
        setChatConvId(c.id);
        setCaptainName(c.otherName);
      })
      .catch(() => {});
  }, [hasCaptain]);

  // عدد الرسائل الجديدة على الزرار العائم
  useEffect(() => {
    if (!chatConvId || chatOpen) return;
    const refresh = () =>
      ChatServices.getUnreadCount()
        .then(setUnread)
        .catch(() => {});
    refresh();
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") refresh();
    }, 15000);
    return () => clearInterval(interval);
  }, [chatConvId, chatOpen]);

  const openChat = () => {
    setChatOpen(true);
    setUnread(0);
  };

  const handleToggleExercise = async (exerciseId: number) => {
    setTogglingId(exerciseId);
    try {
      await TraineeServices.toggleExerciseComplete(exerciseId);
      load();
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "تعذر تحديث التمرين");
    } finally {
      setTogglingId(null);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/", { replace: true });
  };

  if (loading) return <p style={{ padding: 24 }}>جاري التحميل...</p>;
  if (error || !data)
    return <p style={{ padding: 24 }}>{error || "تعذر عرض البيانات"}</p>;

  const sub = data.subscription;
  const progressBarPct = sub
    ? Math.round((sub.daysLeft / Math.max(sub.totalDays, 1)) * 100)
    : 0;

  const todayDow = new Date().getDay();
  const todayPlan =
    data.trainingPlan?.days.find((d) => d.dayOfWeek === todayDow) ?? null;

  return (
    <div className="mpPage">
      <header className="mpHeader">
        <button type="button" className="mpLogoutBtn" onClick={handleLogout}>
          خروج
        </button>
        <div className="mpBrand">
          <span>{settings.gymName}</span>
          {settings.logoUrl ? (
            <img src={assetUrl(settings.logoUrl)} alt="" className="mpLogo" />
          ) : (
            <div className="mpLogo placeholder" aria-hidden="true">
              {(settings.gymName || "G").trim().charAt(0)}
            </div>
          )}
        </div>
      </header>

      <main className="mpContent">
        <p className="mpWelcome">أهلًا بيك</p>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          {data.photoUrl && (
            <MemberAvatar
              name={data.firstName}
              photoUrl={data.photoUrl}
              size={56}
            />
          )}
          <h1 className="mpTitle">
            {data.firstName} {data.lastName}
          </h1>
        </div>

        {data.frozenUntil && (
          <div className="frzCard active" style={{ marginBottom: 16 }}>
            <strong>❄️ اشتراكك متجمد</strong>
            <span className="frzMeta">
              لحد{" "}
              {new Date(data.frozenUntil).toLocaleDateString("ar-EG", {
                day: "numeric",
                month: "long",
              })}
              — الأيام دي اتضافت على اشتراكك. لو رجعت بدري كلّم الريسبشن يلغوا
              التجميد.
            </span>
          </div>
        )}

        {/* كارت العضوية — QR لتسجيل الحضور */}
        {data.cardNumber && (
          <button
            type="button"
            className="mcOpenBtn"
            style={{ marginBottom: 16 }}
            onClick={() => setShowCard(true)}
          >
            <span className="mcOpenIcon">
              <QrCode size={22} />
            </span>
            <span>
              كارت العضوية
              <small>اعرض الـ QR على الريسبشن لتسجيل الحضور · احفظ الصورة</small>
            </span>
          </button>
        )}
        {showCard && data.cardNumber && (
          <MembershipCardModal
            memberName={`${data.firstName} ${data.lastName}`}
            cardNumber={data.cardNumber}
            subtitle={data.subscription?.planName}
            onClose={() => setShowCard(false)}
          />
        )}

        {/* الاشتراك */}
        {sub ? (
          <div className="mpCard mpSubCard">
            <div className="mpSubTop">
              <span className="mpBadge success">ساري</span>
              <span className="mpSubRange">باقة {sub.planName}</span>
            </div>
            <div className="mpSubLabel">المتبقي من اشتراكك</div>
            <div className="mpSubDays">
              {sub.daysLeft.toLocaleString("ar-EG")}{" "}
              <span>يوم من {sub.totalDays.toLocaleString("ar-EG")}</span>
            </div>
            <div className="mpProgressTrack">
              <div
                className="mpProgressFill"
                style={{ width: `${progressBarPct}%` }}
              />
            </div>
            <div className="mpSubEnd">ينتهي في {formatDate(sub.endDate)}</div>
          </div>
        ) : (
          <div className="mpCard">
            <p className="mpEmpty">لا يوجد اشتراك حالي</p>
          </div>
        )}

        {/* ملخص سريع */}
        <div className="mpStatsRow">
          <div className="mpStatBox">
            <div className="mpStatNum">
              {data.attendanceThisMonth.toLocaleString("ar-EG")}
            </div>
            <div className="mpStatLabel">حضور هذا الشهر</div>
          </div>
          <div className="mpStatBox">
            <div className="mpStatNum">
              {sub ? num(sub.remaining) : "٠"} ج.م
            </div>
            <div className="mpStatLabel">المتبقي للدفع</div>
          </div>
        </div>

        {/* خطة التدريب: بتظهر بس لو عنده كابتن وعنده خطة منشورة */}
        {data.trainingPlan && (
          <div className="mpCard">
            <h3>{showFullWeek ? "الجدول الأسبوعي" : "تمرين اليوم"}</h3>

            {!showFullWeek ? (
              todayPlan ? (
                <>
                  <div className="mpDayTitle">
                    {dayNamesAr[todayDow]} — {todayPlan.title}
                  </div>
                  <ul className="mpExerciseList">
                    {todayPlan.exercises.map((ex) => (
                      <li key={ex.id}>
                        <button
                          type="button"
                          className="mpCheckBtn"
                          disabled={togglingId === ex.id}
                          onClick={() => handleToggleExercise(ex.id)}
                        >
                          {ex.completedToday ? (
                            <CheckCircle2 size={18} className="mpCheckOn" />
                          ) : (
                            <Circle size={18} />
                          )}
                        </button>
                        <span className={ex.completedToday ? "mpDone" : ""}>
                          {ex.name}
                        </span>
                        <span className="mpExerciseDetail">
                          {ex.sets} × {ex.reps} — راحة{" "}
                          {restLabel(ex.restSeconds)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <p className="mpEmpty">مفيش تمرين مجدول النهاردة — يوم راحة</p>
              )
            ) : (
              data.trainingPlan.days.map((d) => (
                <div key={d.dayOfWeek} className="mpWeekDay">
                  <div className="mpDayTitle">
                    {dayNamesAr[d.dayOfWeek]} — {d.title}
                  </div>
                  <ul className="mpExerciseList">
                    {d.exercises.map((ex) => (
                      <li key={ex.id}>
                        {d.dayOfWeek === todayDow && (
                          <button
                            type="button"
                            className="mpCheckBtn"
                            disabled={togglingId === ex.id}
                            onClick={() => handleToggleExercise(ex.id)}
                          >
                            {ex.completedToday ? (
                              <CheckCircle2 size={18} className="mpCheckOn" />
                            ) : (
                              <Circle size={18} />
                            )}
                          </button>
                        )}
                        <span className={ex.completedToday ? "mpDone" : ""}>
                          {ex.name}
                        </span>
                        <span className="mpExerciseDetail">
                          {ex.sets} × {ex.reps} — راحة{" "}
                          {restLabel(ex.restSeconds)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))
            )}

            <button
              type="button"
              className="mpLinkBtn"
              onClick={() => setShowFullWeek((v) => !v)}
            >
              {showFullWeek ? "عرض تمرين اليوم بس" : "عرض الجدول الأسبوعي كامل"}
            </button>
          </div>
        )}

        {/* خطة التغذية: نفس شرط خطة التدريب */}
        {data.nutritionPlan && (
          <div className="mpCard">
            <h3>وجبات اليوم</h3>
            <div className="mpMacros">
              <div className="mpMacroBox">
                <div className="mpMacroNum">
                  {num(data.nutritionPlan.calories)}
                </div>
                <div className="mpMacroLabel">سعرة</div>
              </div>
              <div className="mpMacroBox">
                <div className="mpMacroNum">
                  {num(data.nutritionPlan.protein)}
                </div>
                <div className="mpMacroLabel">بروتين جم</div>
              </div>
              <div className="mpMacroBox">
                <div className="mpMacroNum">
                  {num(data.nutritionPlan.carbs)}
                </div>
                <div className="mpMacroLabel">كارب جم</div>
              </div>
              <div className="mpMacroBox">
                <div className="mpMacroNum">{num(data.nutritionPlan.fat)}</div>
                <div className="mpMacroLabel">دهون جم</div>
              </div>
            </div>

            <ul className="mpMealList">
              {data.nutritionPlan.meals.map((m, i) => (
                <li key={i}>
                  <div className="mpMealHead">
                    <strong>{m.name}</strong>
                    <span>{num(m.calories)} سعرة</span>
                  </div>
                  <p className="mpMealDesc">{m.description}</p>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* لو مش مشترك مع كابتن أو الكابتن لسه ما حطش خطة */}
        {!data.trainingPlan && !data.nutritionPlan && (
          <div className="mpCard">
            {!data.hasCaptain ? (
              <>
                <p className="mpEmpty">
                  لسه مختارتش كابتن يساعدك ببرنامج تدريب وتغذية.
                </p>
                <button
                  type="button"
                  className="mpLinkBtn"
                  onClick={() => navigate("/me/choose-captain")}
                >
                  اختار كابتن دلوقتي
                </button>
              </>
            ) : (
              <p className="mpEmpty">
                خطط التدريب والتغذية بتظهر هنا لما الكابتن ينشرها.
              </p>
            )}
          </div>
        )}

        {/* التقدّم */}
        {data.progress && (
          <div className="mpCard">
            <h3>تقدّمي</h3>
            <ul className="mpKeyValue">
              <li>
                <span>الوزن الحالي</span>
                <strong>{data.progress.currentWeight} كجم</strong>
              </li>
              <li>
                <span>وزن البداية</span>
                <strong>{data.progress.startWeight} كجم</strong>
              </li>
              {data.progress.goalWeight !== null && (
                <li>
                  <span>الهدف</span>
                  <strong>{data.progress.goalWeight} كجم</strong>
                </li>
              )}
            </ul>
            {data.progress.goalWeight !== null && (
              <>
                <div className="mpProgressTrack">
                  <div
                    className="mpProgressFill"
                    style={{
                      width: `${progressPercent(
                        data.progress.currentWeight,
                        data.progress.startWeight,
                        data.progress.goalWeight,
                      )}%`,
                    }}
                  />
                </div>
                <p className="mpHint">
                  قطعت{" "}
                  {progressPercent(
                    data.progress.currentWeight,
                    data.progress.startWeight,
                    data.progress.goalWeight,
                  )}
                  % من الطريق للهدف
                </p>
              </>
            )}
          </div>
        )}

        {/* آخر المدفوعات */}
        {data.recentPayments.length > 0 && (
          <div className="mpCard">
            <h3>آخر المدفوعات</h3>
            <ul className="mpPaymentList">
              {data.recentPayments.map((p, i) => (
                <li key={i}>
                  <div>
                    <strong>{p.planName}</strong>
                    <div className="mpPaymentDate">{formatDate(p.date)}</div>
                  </div>
                  <span>{num(p.amount)} ج.م</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </main>

      {chatConvId && !chatOpen && (
        <button type="button" className="chatFab" onClick={openChat}>
          <MessageCircle size={22} />
          كلّم الكابتن
          {unread > 0 && (
            <span className="chatUnreadBadge">{badgeCount(unread)}</span>
          )}
        </button>
      )}

      <ChatDrawer
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        conversationId={chatConvId}
        title={captainName || "الكابتن"}
        subtitle="الكابتن بتاعك"
        emptyHint="اسأل الكابتن عن التمرين أو الأكل أو أي حاجة."
      />

      {data.needsIntake && <CaptainIntakeModal onDone={load} />}
    </div>
  );
};

export default MyProfile;
