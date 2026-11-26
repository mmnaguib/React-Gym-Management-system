import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Check,
  Clock,
  Dumbbell,
  LogIn,
  MapPin,
  MessageCircle,
  Phone,
} from "lucide-react";
import PublicServices, { PublicGym as GymData, PublicPlan } from "../services/PublicServices";
import { whatsAppLink } from "../utils/whatsapp";
import { assetUrl } from "../utils/media";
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

const num = (n: number) => n.toLocaleString("ar-EG", { maximumFractionDigits: 0 });

const durationText = (m: number) => {
  if (m === 1) return "شهر";
  if (m === 2) return "شهرين";
  if (m === 12) return "سنة";
  if (m === 6) return "٦ شهور";
  return `${num(m)} شهور`;
};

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
  const [gym, setGym] = useState<GymData | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    PublicServices.getGym()
      .then(setGym)
      .catch(() => setError(true));
  }, []);

  const name = gym?.gymName || "الجيم";
  const bestPlanId = useMemo(() => {
    // الباقة "الأوفر": أقل سعر للشهر الواحد
    const plans = gym?.plans ?? [];
    if (plans.length < 2) return null;
    return [...plans].sort(
      (a, b) => a.price / Math.max(1, a.durationInMonths) - b.price / Math.max(1, b.durationInMonths),
    )[0].id;
  }, [gym]);

  // عنوان الصفحة والوصف للبحث والمشاركة
  useEffect(() => {
    if (!gym) return;
    const desc =
      gym.about?.slice(0, 160) ||
      `${name}${gym.gymAddress ? ` - ${gym.gymAddress}` : ""}. اعرف الباقات والأسعار واشترك بسهولة.`;
    document.title = `${name} | الباقات والأسعار`;
    setMeta("description", desc);
    setMeta("og:title", `${name} | الباقات والأسعار`, "property");
    setMeta("og:description", desc, "property");
    setMeta("og:type", "website", "property");
    if (gym.logoUrl) setMeta("og:image", assetUrl(gym.logoUrl), "property");
  }, [gym, name]);

  if (error)
    return (
      <div className="pgState">
        <p>تعذر تحميل بيانات الجيم، حاول تاني بعد شوية.</p>
        <Link to="/">تسجيل الدخول</Link>
      </div>
    );

  if (!gym) return <div className="pgState">جاري التحميل...</div>;

  const wa = (msg: string) => whatsAppLink(gym.whatsAppNumber, msg);
  const joinLink = wa(`أهلاً، عايز أعرف تفاصيل الاشتراك في ${name}`);
  const planLink = (p: PublicPlan) =>
    wa(`أهلاً، عايز أشترك في باقة "${p.name}" (${durationText(p.durationInMonths)} - ${num(p.price)} ج.م) في ${name}`);
  const mapLink = gym.gymAddress
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name} ${gym.gymAddress}`)}`
    : null;

  return (
    <div className="pg">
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
          {gym.captains.length > 0 && <a href="#captains">الكباتن</a>}
          <a href="#contact">تواصل معانا</a>
          <Link to="/" className="pgBtn ghost">
            <LogIn size={16} />
            دخول الأعضاء
          </Link>
        </div>
      </nav>

      <header className="pgHero">
        <div className="pgHeroInner">
          <span className="pgEyebrow">
            <Dumbbell size={16} /> ابدأ رحلتك النهارده
          </span>
          <h1>{name}</h1>
          <p>{gym.about || "تمرين بإشراف كباتن متخصصين، باقات تناسبك، ومتابعة لتقدمك خطوة بخطوة."}</p>
          <div className="pgHeroCtas">
            {joinLink && (
              <a className="pgBtn primary" href={joinLink} target="_blank" rel="noreferrer">
                <MessageCircle size={18} />
                اشترك دلوقتي
              </a>
            )}
            <a className="pgBtn light" href="#plans">
              شوف الأسعار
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
          </ul>
        </div>
      </header>

      <section id="plans" className="pgSection">
        <div className="pgSectionHead">
          <h2>الباقات والأسعار</h2>
          <p>اختار الباقة اللي تناسبك وابعتلنا على واتساب نجهزلك اشتراكك.</p>
        </div>
        {gym.plans.length === 0 ? (
          <p className="pgMuted">الباقات هتتنشر قريب.</p>
        ) : (
          <div className="pgPlans">
            {gym.plans.map((p) => {
              const link = planLink(p);
              const best = p.id === bestPlanId;
              return (
                <article key={p.id} className={`pgPlan ${best ? "best" : ""}`}>
                  {best && <span className="pgPlanTag">الأوفر</span>}
                  <h3>{p.name}</h3>
                  <div className="pgPrice">
                    <strong>{num(p.price)}</strong>
                    <span>ج.م / {durationText(p.durationInMonths)}</span>
                  </div>
                  {p.durationInMonths > 1 && (
                    <div className="pgPerMonth">≈ {num(p.price / p.durationInMonths)} ج.م في الشهر</div>
                  )}
                  <ul>
                    <li>
                      <Check size={16} /> مدة الاشتراك {durationText(p.durationInMonths)}
                    </li>
                    <li>
                      <Check size={16} />{" "}
                      {p.totalSessions ? `${num(p.totalSessions)} حصة` : "حضور غير محدود"}
                    </li>
                    {p.sessionsPerWeek && (
                      <li>
                        <Check size={16} /> {num(p.sessionsPerWeek)} مرات في الأسبوع
                      </li>
                    )}
                  </ul>
                  {p.description && <p className="pgPlanDesc">{p.description}</p>}
                  {link && (
                    <a className={`pgBtn ${best ? "primary" : "outline"}`} href={link} target="_blank" rel="noreferrer">
                      اشترك في الباقة
                    </a>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {gym.captains.length > 0 && (
        <section id="captains" className="pgSection alt">
          <div className="pgSectionHead">
            <h2>الكباتن</h2>
            <p>هيعملولك خطة تدريب وتغذية مخصوصة لهدفك.</p>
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
                <p>{c.bio || "متخصص في بناء خطط تدريب وتغذية حسب هدفك."}</p>
              </article>
            ))}
          </div>
        </section>
      )}

      <section id="contact" className="pgSection">
        <div className="pgContact">
          <div>
            <h2>تواصل معانا</h2>
            <p className="pgMuted">عندك سؤال؟ كلّمنا أو تعالى زورنا.</p>
          </div>
          <div className="pgContactList">
            {gym.gymPhone && (
              <a href={`tel:${gym.gymPhone}`}>
                <Phone size={18} /> {gym.gymPhone}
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

export default PublicGym;
