import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  BadgePercent,
  CalendarCheck,
  CalendarOff,
  Check,
  Clock,
  Dumbbell,
  HeartPulse,
  LogIn,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import PublicServices, {
  PublicGym as GymData,
  PublicMachine,
  PublicPlan,
} from "../services/PublicServices";
import { whatsAppLink } from "../utils/whatsapp";
import { assetUrl } from "../utils/media";
import { useForcedTheme } from "../utils/theme";
import {
  approxDays,
  arNum,
  countText,
  DAYS,
  durationText,
  SESSIONS,
  TIMES,
} from "../utils/arabic";
import "../assets/css/publicGym.css";

// أيقونات السوشيال (lucide شالت أيقونات البراندات)
const FacebookIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.5V4.4c-.3 0-1.2-.1-2.2-.1-2.2 0-3.8 1.4-3.8 3.9v2.3H8v3h2.5V21h3Z" />
  </svg>
);
const InstagramIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
  </svg>
);

const num = (n: number) => arNum(n, 0);
const dayNames = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const WEEK_ORDER = [6, 0, 1, 2, 3, 4, 5];

const time12 = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  const period = h >= 12 ? "م" : "ص";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${arNum(h12, 0)}${m ? `:${String(m).padStart(2, "0")}` : ""} ${period}`;
};

const fmtDay = (iso: string) =>
  new Date(`${iso.slice(0, 10)}T00:00:00`).toLocaleDateString("ar-EG", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

const unitOf = (p: PublicPlan) => p.durationUnit ?? "Month";
const isSingle = (p: PublicPlan) => p.totalSessions === 1;
const priceOf = (p: PublicPlan) => p.offerPrice ?? p.price;
const perMonth = (p: PublicPlan) => (priceOf(p) / approxDays(p.durationInMonths, unitOf(p))) * 30;

const setMeta = (name: string, content: string, attr: "name" | "property" = "name") => {
  let el = document.querySelector(`meta[${attr}="${name}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, name);
    document.head.appendChild(el);
  }
  el.content = content;
};

// الصفحة العامة للجيم: بتتفتح من غير تسجيل دخول وتتشارك على السوشيال
const PublicGym = () => {
  useForcedTheme("light");
  const [gym, setGym] = useState<GymData | null>(null);
  const [error, setError] = useState(false);
  const formRef = useRef<HTMLElement>(null);

  // فورم "احجز حصة تجريبية / اشترك"
  const [fName, setFName] = useState("");
  const [fPhone, setFPhone] = useState("");
  const [fGender, setFGender] = useState<string>("");
  const [fPlan, setFPlan] = useState<string>("");
  const [fTrial, setFTrial] = useState(true);
  const [fMsg, setFMsg] = useState("");
  const [fTrap, setFTrap] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState("");
  const [formError, setFormError] = useState("");

  useEffect(() => {
    PublicServices.getGym()
      .then(setGym)
      .catch(() => setError(true));
  }, []);

  const name = gym?.gymName || "الجيم";

  // لون الجيم على الصفحة دي كمان
  useEffect(() => {
    if (gym?.primaryColor) document.documentElement.style.setProperty("--primary", gym.primaryColor);
  }, [gym?.primaryColor]);

  const singlePlans = useMemo(() => (gym?.plans ?? []).filter(isSingle), [gym]);
  const plans = useMemo(() => (gym?.plans ?? []).filter((p) => !isSingle(p)), [gym]);

  const bestPlanId = useMemo(() => {
    // الباقة "الأوفر": أقل سعر للشهر
    if (plans.length < 2) return null;
    return [...plans].sort((a, b) => perMonth(a) - perMonth(b))[0].id;
  }, [plans]);

  const offers = useMemo(() => (gym?.plans ?? []).filter((p) => p.offerPrice != null), [gym]);
  const offerEnds = offers
    .map((p) => p.offerEndDate)
    .filter(Boolean)
    .sort()[0] as string | undefined;

  // عنوان الصفحة والوصف للبحث والمشاركة
  useEffect(() => {
    if (!gym) return;
    const desc =
      gym.about?.slice(0, 160) ||
      `${name}${gym.gymAddress ? ` - ${gym.gymAddress}` : ""}. اعرف الباقات والأسعار واحجز حصتك التجريبية.`;
    document.title = `${name} | الباقات والأسعار`;
    setMeta("description", desc);
    setMeta("og:title", `${name} | الباقات والأسعار`, "property");
    setMeta("og:description", desc, "property");
    setMeta("og:type", "website", "property");
    if (gym.logoUrl)
      setMeta("og:image", new URL(assetUrl(gym.logoUrl), window.location.origin).href, "property");
  }, [gym, name]);

  // جدول المواعيد: لكل يوم مواعيد الشباب والبنات
  const schedule = useMemo(() => {
    const slots = gym?.schedule ?? [];
    if (slots.length === 0) return null;
    const off = new Set(gym?.weeklyOffDays ?? []);
    return WEEK_ORDER.map((d) => ({
      day: d,
      off: off.has(d),
      men: slots.filter((s) => s.dayOfWeek === d && s.gender === 0),
      women: slots.filter((s) => s.dayOfWeek === d && s.gender === 1),
    }));
  }, [gym]);

  const choosePlan = (p: PublicPlan, trial = false) => {
    setFPlan(String(p.id));
    setFTrial(trial);
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const sendLead = async (e: FormEvent) => {
    e.preventDefault();
    setFormError("");
    if (fName.trim().length < 2) return setFormError("اكتب اسمك");
    if (fPhone.replace(/\D/g, "").length < 10) return setFormError("اكتب رقم موبايل صحيح");
    setSending(true);
    try {
      const res = await PublicServices.sendLead({
        name: fName.trim(),
        phone: fPhone.trim(),
        gender: fGender === "" ? null : Number(fGender),
        planId: fPlan ? Number(fPlan) : null,
        message: fMsg.trim() || undefined,
        trial: fTrial,
        website: fTrap,
      });
      setSent(res.message);
    } catch (err: any) {
      setFormError(err?.response?.data?.message ?? "تعذر الإرسال، راسلنا على واتساب");
    } finally {
      setSending(false);
    }
  };

  if (error)
    return (
      <div className="pgState">
        <p>تعذر تحميل بيانات الجيم، حاول مرة أخرى بعد قليل.</p>
        <Link to="/">تسجيل الدخول</Link>
      </div>
    );

  if (!gym) return <div className="pgState">جارٍ التحميل...</div>;

  const wa = (msg: string) => whatsAppLink(gym.whatsAppNumber, msg);
  const joinLink = wa(`أهلًا، أريد معرفة تفاصيل الاشتراك في ${name}`);
  const planWa = (p: PublicPlan) =>
    wa(
      `أهلًا، أريد الاشتراك في باقة "${p.name}" (${durationText(p.durationInMonths, unitOf(p))} - ${num(priceOf(p))} ج.م) في ${name}`,
    );
  const mapLink = gym.gymAddress
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name} ${gym.gymAddress}`)}`
    : null;

  const PlanCard = ({ p }: { p: PublicPlan }) => {
    const best = p.id === bestPlanId;
    const hasOffer = p.offerPrice != null;
    const link = planWa(p);
    return (
      <article className={`pgPlan ${best ? "best" : ""} ${hasOffer ? "offer" : ""}`}>
        {hasOffer ? (
          <span className="pgPlanTag offer">
            <BadgePercent size={14} /> خصم {p.offerLabel}
          </span>
        ) : (
          best && <span className="pgPlanTag">الأوفر</span>
        )}
        <h3>{p.name}</h3>
        <div className="pgPrice">
          <strong>{num(priceOf(p))}</strong>
          <span>ج.م / {durationText(p.durationInMonths, unitOf(p))}</span>
        </div>
        {hasOffer && <div className="pgOldPrice">بدلًا من {num(p.price)} ج.م</div>}
        {approxDays(p.durationInMonths, unitOf(p)) > 31 && (
          <div className="pgPerMonth">≈ {num(perMonth(p))} ج.م في الشهر</div>
        )}
        <ul>
          <li>
            <Check size={16} /> مدة الاشتراك {durationText(p.durationInMonths, unitOf(p))}
          </li>
          <li>
            <Check size={16} />{" "}
            {p.totalSessions ? countText(p.totalSessions, SESSIONS) : "حضور غير محدود"}
          </li>
          {p.sessionsPerWeek && (
            <li>
              <Check size={16} /> {countText(p.sessionsPerWeek, TIMES)} في الأسبوع
            </li>
          )}
          {!!p.freezeDaysAllowed && (
            <li>
              <Check size={16} /> تجميد حتى {countText(p.freezeDaysAllowed, DAYS)}
            </li>
          )}
        </ul>
        {p.description && <p className="pgPlanDesc">{p.description}</p>}
        <div className="pgPlanActions">
          <button type="button" className={`pgBtn ${best || hasOffer ? "primary" : "outline"}`} onClick={() => choosePlan(p)}>
            اشترك الآن
          </button>
          {link && (
            <a className="pgIconBtn" href={link} target="_blank" rel="noreferrer" aria-label="اسأل على واتساب" title="اسأل على واتساب">
              <MessageCircle size={18} />
            </a>
          )}
        </div>
      </article>
    );
  };

  return (
    <div className="pg">
      {(gym.closedToday || (gym.upcomingHolidays?.length ?? 0) > 0) && (
        <div className="pgNotice">
          <CalendarOff size={16} />
          {gym.closedToday ? (
            <span>الجيم مغلق اليوم ({gym.closedToday})</span>
          ) : (
            <span>
              إجازة قادمة: {gym.upcomingHolidays![0].name} — {fmtDay(gym.upcomingHolidays![0].from)}
              {gym.upcomingHolidays![0].to !== gym.upcomingHolidays![0].from &&
                ` إلى ${fmtDay(gym.upcomingHolidays![0].to)}`}
            </span>
          )}
        </div>
      )}

      <nav className="pgNav">
        <div className="pgBrand">
          {gym.logoUrl ? (
            <img src={assetUrl(gym.logoUrl)} alt={name} />
          ) : (
            <span className="pgLogoFallback">
              <Dumbbell size={20} />
            </span>
          )}
          <strong>{name}</strong>
        </div>
        <div className="pgNavLinks">
          <a href="#plans">الباقات</a>
          {schedule && <a href="#schedule">المواعيد</a>}
          {(gym.machines?.length ?? 0) > 0 && <a href="#machines">الأجهزة</a>}
          {gym.captains.length > 0 && <a href="#captains">المدربون</a>}
          <a href="#join">احجز</a>
          <Link to="/" className="pgBtn ghost">
            <LogIn size={16} />
            دخول الأعضاء
          </Link>
        </div>
      </nav>

      <header className="pgHero">
        <div className="pgHeroInner">
          <span className="pgEyebrow">
            <Sparkles size={16} /> ابدأ رحلتك اليوم
          </span>
          <h1>{name}</h1>
          <p>
            {gym.about ||
              "تمرين بإشراف مدربين متخصصين، باقات تناسب وقتك وميزانيتك، ومتابعة لتقدمك خطوة بخطوة."}
          </p>
          <div className="pgHeroCtas">
            <a className="pgBtn primary" href="#join" onClick={() => setFTrial(true)}>
              <CalendarCheck size={18} />
              احجز حصة تجريبية
            </a>
            <a className="pgBtn light" href="#plans">
              الباقات والأسعار
            </a>
          </div>
          <ul className="pgHeroFacts">
            {gym.workingHours && (
              <li>
                <Clock size={16} /> {gym.workingHours}
              </li>
            )}
            {gym.gymAddress && (
              <li>
                <MapPin size={16} /> {gym.gymAddress}
              </li>
            )}
            {gym.activeMembers && (
              <li>
                <Users size={16} /> أكثر من {num(Math.floor(gym.activeMembers / 10) * 10)} مشترك
              </li>
            )}
          </ul>
        </div>
      </header>

      {offers.length > 0 && (
        <section className="pgOfferBar">
          <BadgePercent size={22} />
          <div>
            <strong>عرض لفترة محدودة!</strong>{" "}
            {offers.length === 1
              ? `خصم ${offers[0].offerLabel} على ${offers[0].name}`
              : `خصومات على ${countText(offers.length, { one: "باقة واحدة", two: "باقتان", few: "باقات", many: "باقة" })}`}
            {offerEnds && <span> — حتى {fmtDay(offerEnds)}</span>}
          </div>
          <a className="pgBtn light sm" href="#plans">
            تصفّح العروض
          </a>
        </section>
      )}

      <section className="pgFeatures">
        <div>
          <ShieldCheck size={22} />
          <strong>مدربون معتمدون</strong>
          <span>خطة تدريب وتغذية حسب هدفك</span>
        </div>
        <div>
          <HeartPulse size={22} />
          <strong>متابعة مستمرة</strong>
          <span>قياسات وتقدّم واضح كل شهر</span>
        </div>
        <div>
          <CalendarCheck size={22} />
          <strong>باقات مرنة</strong>
          <span>حصة واحدة، أسبوع، شهر أو أكثر</span>
        </div>
        <div>
          <Dumbbell size={22} />
          <strong>أجهزة حديثة</strong>
          <span>مساحة مجهزة ونظيفة</span>
        </div>
      </section>

      <section id="plans" className="pgSection">
        <div className="pgSectionHead">
          <h2>الباقات والأسعار</h2>
          <p>اختر الباقة المناسبة لك وسنتواصل معك لتجهيز اشتراكك.</p>
        </div>
        {plans.length === 0 && singlePlans.length === 0 ? (
          <p className="pgMuted">سيتم نشر الباقات قريبًا.</p>
        ) : (
          <>
            <div className="pgPlans">
              {plans.map((p) => (
                <PlanCard key={p.id} p={p} />
              ))}
            </div>
            {singlePlans.length > 0 && (
              <div className="pgSingle">
                <div>
                  <strong>لست مستعدًا للاشتراك بعد؟</strong>
                  <span>
                    احجز حصة واحدة بـ {num(Math.min(...singlePlans.map(priceOf)))} ج.م وجرّب بنفسك.
                  </span>
                </div>
                <button type="button" className="pgBtn outline" onClick={() => choosePlan(singlePlans[0], true)}>
                  احجز حصة واحدة
                </button>
              </div>
            )}
          </>
        )}
      </section>

      {schedule && (
        <section id="schedule" className="pgSection alt">
          <div className="pgSectionHead">
            <h2>مواعيد الجيم</h2>
            <p>مواعيد الرجال والسيدات خلال الأسبوع.</p>
          </div>
          <div className="pgScheduleWrap">
            <table className="pgSchedule">
              <thead>
                <tr>
                  <th>اليوم</th>
                  <th>رجال</th>
                  <th>سيدات</th>
                </tr>
              </thead>
              <tbody>
                {schedule.map((d) => (
                  <tr key={d.day} className={d.off ? "off" : ""}>
                    <td>{dayNames[d.day]}</td>
                    {d.off ? (
                      <td colSpan={2}>إجازة</td>
                    ) : (
                      <>
                        <td>
                          {d.men.length
                            ? d.men.map((s, i) => (
                                <div key={i}>
                                  {time12(s.startTime)} – {time12(s.endTime)}
                                </div>
                              ))
                            : "—"}
                        </td>
                        <td>
                          {d.women.length
                            ? d.women.map((s, i) => (
                                <div key={i}>
                                  {time12(s.startTime)} – {time12(s.endTime)}
                                </div>
                              ))
                            : "—"}
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {(gym.machines?.length ?? 0) > 0 && (
        <section id="machines" className="pgSection alt">
          <div className="pgSectionHead">
            <h2>الأجهزة والمعدات</h2>
            <p>أجهزة حديثة بصيانة دورية عشان تتمرن بأمان.</p>
          </div>
          <div className="pgMachines">
            {gym.machines!.map((m) => (
              <MachineCard key={m.id} machine={m} />
            ))}
          </div>
        </section>
      )}

      {gym.captains.length > 0 && (
        <section id="captains" className="pgSection">
          <div className="pgSectionHead">
            <h2>المدربون</h2>
            <p>يضعون لك خطة تدريب وتغذية مخصصة لهدفك.</p>
          </div>
          <div className="pgCaptains">
            {gym.captains.map((c) => (
              <article key={c.id} className="pgCaptain">
                <div className="pgAvatar">
                  {c.firstName.charAt(0)}
                  {c.lastName.charAt(0)}
                </div>
                <h3>
                  كابتن {c.firstName} {c.lastName}
                </h3>
                <p>{c.bio || "متخصص في بناء خطط التدريب والتغذية حسب هدفك."}</p>
              </article>
            ))}
          </div>
        </section>
      )}

      <section id="join" className="pgSection alt" ref={formRef}>
        <div className="pgJoin">
          <div className="pgJoinText">
            <h2>{fTrial ? "احجز حصتك التجريبية" : "اشترك الآن"}</h2>
            <p>اترك بياناتك وسنتصل بك خلال يوم عمل لتأكيد الموعد وتجهيز اشتراكك.</p>
            <ul>
              <li>
                <Check size={16} /> بدون أي التزام
              </li>
              <li>
                <Check size={16} /> جولة في الجيم مع مدرب
              </li>
              <li>
                <Check size={16} /> نساعدك تختار الباقة المناسبة
              </li>
            </ul>
          </div>
          {sent ? (
            <div className="pgJoinDone">
              <CalendarCheck size={36} />
              <strong>{sent}</strong>
              {joinLink && (
                <a className="pgBtn outline" href={joinLink} target="_blank" rel="noreferrer">
                  <MessageCircle size={16} /> أو راسلنا على واتساب
                </a>
              )}
            </div>
          ) : (
            <form className="pgJoinForm" onSubmit={sendLead}>
              <div className="pgSegment">
                <button type="button" className={fTrial ? "on" : ""} onClick={() => setFTrial(true)}>
                  حصة تجريبية
                </button>
                <button type="button" className={!fTrial ? "on" : ""} onClick={() => setFTrial(false)}>
                  اشتراك
                </button>
              </div>
              <label>
                الاسم
                <input value={fName} maxLength={100} onChange={(e) => setFName(e.target.value)} autoComplete="name" />
              </label>
              <label>
                رقم الموبايل
                <input
                  value={fPhone}
                  maxLength={15}
                  inputMode="tel"
                  dir="ltr"
                  placeholder="01XXXXXXXXX"
                  onChange={(e) => setFPhone(e.target.value)}
                  autoComplete="tel"
                />
              </label>
              <div className="pgRow2">
                <label>
                  النوع
                  <select value={fGender} onChange={(e) => setFGender(e.target.value)}>
                    <option value="">—</option>
                    <option value="0">ذكر</option>
                    <option value="1">أنثى</option>
                  </select>
                </label>
                <label>
                  الباقة
                  <select value={fPlan} onChange={(e) => setFPlan(e.target.value)}>
                    <option value="">لم أحدد بعد</option>
                    {(gym.plans ?? []).map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} — {num(priceOf(p))} ج.م
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <label>
                ملاحظات (اختياري)
                <textarea value={fMsg} maxLength={400} rows={2} onChange={(e) => setFMsg(e.target.value)} />
              </label>
              {/* فخ للبوتات — مخفي عن المستخدم */}
              <input
                className="pgTrap"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                value={fTrap}
                onChange={(e) => setFTrap(e.target.value)}
              />
              {formError && <div className="pgFormError">{formError}</div>}
              <button type="submit" className="pgBtn primary" disabled={sending}>
                {sending ? "جارٍ الإرسال..." : fTrial ? "احجز الحصة التجريبية" : "أرسل طلب الاشتراك"}
              </button>
            </form>
          )}
        </div>
      </section>

      <section id="contact" className="pgSection">
        <div className="pgContact">
          <div>
            <h2>تواصل معنا</h2>
            <p className="pgMuted">لديك سؤال؟ اتصل بنا أو تفضّل بزيارتنا.</p>
          </div>
          <div className="pgContactList">
            {gym.gymPhone && (
              <a href={`tel:${gym.gymPhone}`}>
                <Phone size={18} /> <span dir="ltr">{gym.gymPhone}</span>
              </a>
            )}
            {joinLink && (
              <a href={joinLink} target="_blank" rel="noreferrer">
                <MessageCircle size={18} /> واتساب
              </a>
            )}
            {mapLink && (
              <a href={mapLink} target="_blank" rel="noreferrer">
                <MapPin size={18} /> {gym.gymAddress}
              </a>
            )}
            {gym.facebookUrl && (
              <a href={gym.facebookUrl} target="_blank" rel="noreferrer">
                <FacebookIcon /> فيسبوك
              </a>
            )}
            {gym.instagramUrl && (
              <a href={gym.instagramUrl} target="_blank" rel="noreferrer">
                <InstagramIcon /> إنستجرام
              </a>
            )}
          </div>
        </div>
      </section>

      <footer className="pgFooter">
        © {new Date().getFullYear()} {name}
      </footer>

      {joinLink && (
        <a className="pgFloatWa" href={joinLink} target="_blank" rel="noreferrer" aria-label="تواصل على واتساب">
          <MessageCircle size={26} />
        </a>
      )}
    </div>
  );
};

// كارت جهاز في الصفحة العامة — الصورة اختيارية (لو مفيش بتظهر أيقونة)
const MachineCard = ({ machine }: { machine: PublicMachine }) => {
  const [failed, setFailed] = useState(false);
  const src = assetUrl(machine.imageUrl);
  return (
    <article className="pgMachine">
      <div className="pgMachineImg">
        {src && !failed ? (
          <img src={src} alt={machine.name} loading="lazy" onError={() => setFailed(true)} />
        ) : (
          <Dumbbell size={34} aria-hidden="true" />
        )}
      </div>
      <div className="pgMachineBody">
        <h3>{machine.name}</h3>
        {machine.brand && <span className="pgMachineBrand">{machine.brand}</span>}
        {machine.description && <p>{machine.description}</p>}
      </div>
    </article>
  );
};

export default PublicGym;
