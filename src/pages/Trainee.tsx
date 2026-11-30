import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import LeadServices from "../services/LeadServices";
import { toast } from "react-toastify";
import PlanServices, { IPlan, effectivePrice } from "../services/Plan";
import { toastWithReceipt } from "../utils/receiptToast";
import TraineeServices from "../services/TraineeServices";
import SubscrioptionServices from "../services/Subscrioption";
import "../assets/css/traineeForm.css";
import ParentServices from "../services/ParentServices";
import { dayKey, methodOptions } from "../utils/Paymentutils";
import MembershipCardModal from "../components/MembershipCardModal";
import PhotoCaptureModal from "../components/PhotoCaptureModal";
import { countText, endDateFor, SESSIONS } from "../utils/arabic";
import { useSettings } from "../context/SettingsContext";
import { welcomeMessage, whatsAppLink } from "../utils/whatsapp";

const n = (v: number) => v.toLocaleString("ar-EG");

// تاريخ اليوم بالتوقيت المحلي (toISOString كان بيرجّع تاريخ أمس بين ١٢ و٢ بعد منتصف الليل في القاهرة)
const todayIso = () => dayKey(new Date());

// إضافة شهور مع الحفاظ على آخر يوم في الشهر (٣١ يناير + شهر = ٢٨ فبراير) زي DateOnly.AddMonths

interface IParentOption {
  id: number;
  firstName: string;
  lastName: string;
  phone?: string;
}
interface ICredential {
  who: string;
  userName: string;
  password: string;
}

const Field = ({
  label,
  htmlFor,
  children,
  wide,
}: {
  label: string;
  htmlFor?: string;
  children: React.ReactNode;
  wide?: boolean;
}) => (
  <div className={wide ? "tf-field tf-wide" : "tf-field"}>
    <label htmlFor={htmlFor}>{label}</label>
    {children}
  </div>
);

const TraineeForm = () => {
  // بيانات العميل
  // جاي من "العملاء المحتملين" → البيانات بتتملي، وبعد التسجيل بيتعلّم "اشترك"
  const [searchParams] = useSearchParams();
  const leadId = Number(searchParams.get("leadId")) || null;
  const [firstName, setFirstName] = useState(searchParams.get("firstName") ?? "");
  const [lastName, setLastName] = useState(searchParams.get("lastName") ?? "");
  const [birthDate, setBirthDate] = useState("");
  const [gender, setGender] = useState(Number(searchParams.get("gender")) || 0);
  const [phone, setPhone] = useState(searchParams.get("phone") ?? "");
  const [cardNumber, setCardNumber] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");

  // ولي الأمر
  const [useExistingParent, setUseExistingParent] = useState(false);
  const [parents, setParents] = useState<IParentOption[]>([]);
  const [existingParentId, setExistingParentId] = useState("");
  const [parentFirstName, setParentFirstName] = useState("");
  const [parentLastName, setParentLastName] = useState("");
  const [parentPhone, setParentPhone] = useState("");
  const [relation, setRelation] = useState("أب");

  // الاشتراك
  const [plans, setPlans] = useState<IPlan[]>([]);
  const [planId, setPlanId] = useState("");
  const [startDate, setStartDate] = useState(todayIso());
  const [paidNow, setPaidNow] = useState("");
  const [payMethod, setPayMethod] = useState(methodOptions[0].value);

  const [saving, setSaving] = useState(false);
  const [credentials, setCredentials] = useState<ICredential[]>([]);
  // نتيجة رسالة الترحيب: اتبعتت أوتوماتيك من السيرفر، أو لينك واتساب يدوي كبديل
  const [welcome, setWelcome] = useState<{ sent: boolean; link: string | null } | null>(null);
  const { settings } = useSettings();
  // لو العميل اتسجل ونجح لكن الاشتراك فشل، نحتفظ بالـ id عشان إعادة المحاولة ما تكرّرش العميل
  const [createdTraineeId, setCreatedTraineeId] = useState<number | null>(null);
  // الرقم اللي هيتولّد لو الموظف ما مسحش كارت
  const [nextCardNumber, setNextCardNumber] = useState("");
  // آخر عضو اتسجل — عشان زرار "كارت العضوية"
  const [lastCard, setLastCard] = useState<{
    id: number;
    name: string;
    cardNumber: string;
    hasPhoto?: boolean;
  } | null>(null);
  const [showCard, setShowCard] = useState(false);
  const [showPhoto, setShowPhoto] = useState(false);

  const refreshNextCardNumber = () =>
    TraineeServices.getNextCardNumber()
      .then(setNextCardNumber)
      .catch(() => setNextCardNumber(""));

  useEffect(() => {
    refreshNextCardNumber();
  }, []);

  const age = useMemo(() => {
    if (!birthDate) return null;
    const b = new Date(birthDate);
    const t = new Date();
    let a = t.getFullYear() - b.getFullYear();
    const m = t.getMonth() - b.getMonth();
    if (m < 0 || (m === 0 && t.getDate() < b.getDate())) a--;
    return a;
  }, [birthDate]);
  const isMinor = age !== null && age < 18;

  const selectedPlan = plans.find((p) => String(p.id) === planId);
  const endDate =
    selectedPlan && startDate
      ? endDateFor(startDate, selectedPlan.durationInMonths, selectedPlan.durationUnit || "Month")
      : "";
  const paid = Number(paidNow || 0);
  // السعر بعد العرض الشغال (السيرفر بيطبقه تلقائي)
  const planPrice = selectedPlan ? effectivePrice(selectedPlan) : 0;
  const remaining = selectedPlan ? Math.max(planPrice - paid, 0) : 0;

  useEffect(() => {
    (async () => {
      try {
        const res = await PlanServices.getPlans(false); // المفعّلة بس
        setPlans(res); // لو بترجّع response: res.data
        if (res.length) {
          const wanted = searchParams.get("planId");
          setPlanId(wanted && res.some((p: IPlan) => String(p.id) === wanted) ? wanted : String(res[0].id));
        }
      } catch {
        toast.error("تعذر تحميل الباقات");
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // تحميل قائمة أولياء الأمور لما يختار "مسجل من قبل"
  useEffect(() => {
    if (!useExistingParent || parents.length) return;
    ParentServices.getParents()
      .then((res: IParentOption[]) => setParents(res))
      .catch(() => toast.error("تعذر تحميل أولياء الأمور"));
  }, [useExistingParent, parents.length]);

  const resetForm = () => {
    setFirstName("");
    setLastName("");
    setBirthDate("");
    setGender(1);
    setPhone("");
    setCardNumber("");
    setAddress("");
    setNotes("");
    setUseExistingParent(false);
    setExistingParentId("");
    setParentFirstName("");
    setParentLastName("");
    setParentPhone("");
    setRelation("أب");
    setStartDate(todayIso());
    setPaidNow("");
    setPayMethod(methodOptions[0].value);
    setCreatedTraineeId(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedPlan) return toast.error("اختر الباقة");
    if (paid < 0 || paid > planPrice)
      return toast.error(
        `المبلغ المدفوع لازم يكون بين ٠ و${n(planPrice)}`,
      );

    // التحقق من بيانات العميل بس لو لسه ما اتسجلش
    if (createdTraineeId === null) {
      if (isMinor) {
        if (useExistingParent && !existingParentId)
          return toast.error("اختر ولي الأمر من القائمة");
        if (
          !useExistingParent &&
          (!parentFirstName.trim() ||
            !parentLastName.trim() ||
            !parentPhone.trim())
        )
          return toast.error("أكمل بيانات ولي الأمر");
      }
    }

    setSaving(true);
    let traineeId = createdTraineeId;
    try {
      if (traineeId === null) {
        const creds: ICredential[] = [];
        let parentId: number | null = null;

        if (isMinor) {
          if (useExistingParent) {
            parentId = Number(existingParentId);
          } else {
            const pr = await ParentServices.saveParent({
              firstName: parentFirstName.trim(),
              lastName: parentLastName.trim(),
              phone: parentPhone.trim(),
              relation,
            });
            parentId = pr.data.parentId;
            if (pr.data.tempPassword)
              creds.push({
                who: "ولي الأمر",
                userName: pr.data.userName,
                password: pr.data.tempPassword,
              });
          }
        }

        const tr = await TraineeServices.saveTainee({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          phone: phone.trim() || null,
          gender,
          cardNumber: cardNumber.trim() || null,
          birthDate,
          address: address.trim() || null,
          parentId,
        });
        if (tr.data.tempPassword)
          creds.push({
            who: "العميل",
            userName: tr.data.userName,
            password: tr.data.tempPassword,
          });

        traineeId = tr.data.traineeId as number;
        setCreatedTraineeId(traineeId);
        if (tr.data.cardNumber)
          setLastCard({
            id: traineeId,
            name: `${firstName.trim()} ${lastName.trim()}`,
            cardNumber: tr.data.cardNumber,
          });
        setCredentials(creds); // نعرضها فورًا حتى لو الاشتراك فشل بعدها

        const welcomePhone = phone.trim() || (isMinor ? parentPhone.trim() : "");
        if (welcomePhone) {
          const own = creds.find((c) => c.who === "العميل");
          setWelcome({
            sent: !!tr.data.whatsAppSent,
            link: whatsAppLink(
              welcomePhone,
              welcomeMessage({
                name: `${firstName.trim()} ${lastName.trim()}`,
                gymName: settings.gymName,
                cardNumber: tr.data.cardNumber,
                userName: own?.userName,
                password: own?.password,
              }),
            ),
          });
        } else setWelcome(null);
      }

      // الاشتراك + الدفعة الأولى في طلب واحد (السيرفر بيحسب السعر والنهاية ويسجل الدفعة)
      const subRes = await SubscrioptionServices.saveSubscribtion({
        traineeId: traineeId as number,
        planId: Number(selectedPlan.id),
        startDate,
        initialPayment: paid,
        paymentMethod: paid > 0 ? payMethod : null,
      });

      if (leadId && traineeId !== null)
        LeadServices.convert(leadId, traineeId).catch(() => undefined);
      toastWithReceipt(
        remaining > 0
          ? `تم تسجيل العميل وإنشاء الاشتراك — المتبقي ${n(remaining)} ج.م`
          : "تم تسجيل العميل وإنشاء الاشتراك",
        subRes?.data?.paymentId,
      );
      resetForm();
      refreshNextCardNumber();
    } catch (err: any) {
      const data = err?.response?.data;
      const msg = typeof data === "string" ? data : data?.message;
      if (traineeId !== null) {
        toast.error(
          `تم حفظ العميل لكن تعذر إنشاء الاشتراك${msg ? `: ${msg}` : ""}`,
        );
      } else {
        toast.error(msg ?? "تعذر حفظ البيانات، راجع الحقول");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="tf-page">
      <h1>تسجيل عميل جديد</h1>

      {credentials.length > 0 && (
        <section className="tf-creds" role="status">
          <h2>بيانات الدخول (تظهر مرة واحدة فقط)</h2>
          {credentials.map((c) => (
            <p key={c.who}>
              <strong>{c.who}:</strong> اسم المستخدم <code>{c.userName}</code> —
              كلمة المرور المؤقتة <code>{c.password}</code>
            </p>
          ))}
          <p className="tf-hint">
            سلّمها للعميل، وسيُطلب منه تغيير كلمة المرور عند أول دخول.
          </p>
          <button
            type="button"
            className="tf-btn-outline"
            onClick={() => setCredentials([])}
          >
            تم، إغلاق
          </button>
        </section>
      )}

      {welcome && (
        <section className="tf-creds" role="status">
          {welcome.sent ? (
            <p>✅ اتبعتت رسالة ترحيب للعميل على الواتساب.</p>
          ) : (
            <>
              <p>
                الرسالة ما اتبعتتش أوتوماتيك (بوابة الواتساب مش متضبطة أو
                رفضت). تقدر تبعتها بنفسك:
              </p>
              {welcome.link && (
                <a
                  className="tf-btn-outline"
                  href={welcome.link}
                  target="_blank"
                  rel="noreferrer"
                >
                  فتح الواتساب وإرسال الرسالة
                </a>
              )}
            </>
          )}
          <button
            type="button"
            className="tf-btn-outline"
            onClick={() => setWelcome(null)}
          >
            إغلاق
          </button>
        </section>
      )}

      {lastCard && (
        <section className="tf-creds" role="status">
          <h2>كارت العضوية جاهز</h2>
          <p>
            <strong>{lastCard.name}</strong> — رقم العضوية{" "}
            <code>{lastCard.cardNumber}</code>
          </p>
          <p className="tf-hint">
            اطبع الكارت أو ابعت الصورة للعضو يحفظها على موبايله — بيسجل حضوره
            بالـ QR اللي فيها.
          </p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              className="tf-btn-outline"
              onClick={() => setShowPhoto(true)}
            >
              {lastCard.hasPhoto ? "تغيير صورة العضو" : "التقط صورة العضو"}
            </button>
            <button
              type="button"
              className="tf-btn-outline"
              onClick={() => setShowCard(true)}
            >
              عرض / طباعة الكارت
            </button>
            <button
              type="button"
              className="tf-btn-outline"
              onClick={() => setLastCard(null)}
            >
              إغلاق
            </button>
          </div>
        </section>
      )}

      {showPhoto && lastCard && (
        <PhotoCaptureModal
          title={`صورة ${lastCard.name}`}
          hasPhoto={lastCard.hasPhoto}
          onSave={async (blob) => {
            await TraineeServices.uploadPhoto(lastCard.id, blob);
            setLastCard({ ...lastCard, hasPhoto: true });
            toast.success("تم حفظ الصورة");
          }}
          onClose={() => setShowPhoto(false)}
        />
      )}

      {showCard && lastCard && (
        <MembershipCardModal
          memberName={lastCard.name}
          cardNumber={lastCard.cardNumber}
          onClose={() => setShowCard(false)}
        />
      )}

      {createdTraineeId !== null && (
        <p className="tf-hint" role="status">
          تم حفظ بيانات العميل. راجع الاشتراك واضغط «حفظ العميل» لإعادة
          المحاولة، أو «إلغاء» للبدء من جديد.
        </p>
      )}

      <form onSubmit={handleSave} className="tf-form">
        {/* بيانات العميل */}
        <section className="tf-card">
          <h2>بيانات العميل</h2>
          <div className="tf-grid">
            <Field label="الاسم الأول" htmlFor="fn">
              <input
                id="fn"
                required
                maxLength={50}
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
              />
            </Field>
            <Field label="الاسم الأخير" htmlFor="ln">
              <input
                id="ln"
                required
                maxLength={50}
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
              />
            </Field>
            <Field label="تاريخ الميلاد" htmlFor="bd">
              <input
                id="bd"
                type="date"
                required
                max={todayIso()}
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
              />
            </Field>
            <Field label="النوع" htmlFor="gn">
              <select
                id="gn"
                value={gender}
                onChange={(e) => setGender(+e.target.value)}
              >
                <option value={0}>ذكر</option>
                <option value={1}>أنثى</option>
              </select>
            </Field>
            <Field label="رقم التليفون" htmlFor="ph">
              <input
                id="ph"
                inputMode="numeric"
                maxLength={11}
                placeholder="01XXXXXXXXX"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
              />
            </Field>
            <Field
              label={
                isMinor
                  ? "رقم العضوية (تلقائي)"
                  : "رقم العضوية (تلقائي — وهو اسم المستخدم)"
              }
              htmlFor="cn"
            >
              <input
                id="cn"
                placeholder={
                  nextCardNumber
                    ? `هيتولّد: ${nextCardNumber} — أو امسح كارت جاهز`
                    : "هيتولّد تلقائي — أو امسح كارت جاهز"
                }
                value={cardNumber}
                onChange={(e) => setCardNumber(e.target.value)}
              />
            </Field>
            <Field label="العنوان" htmlFor="ad" wide>
              <input
                id="ad"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </Field>
            <Field label="ملاحظات (اختياري)" htmlFor="nt" wide>
              <textarea
                id="nt"
                rows={3}
                maxLength={500}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </Field>
          </div>
          {!isMinor && age !== null && (
            <p className="tf-hint">
              سيتم إنشاء حساب دخول للعميل (اسم المستخدم = رقم الكارت) بكلمة مرور
              مؤقتة.
            </p>
          )}
        </section>

        {/* ولي الأمر */}
        {isMinor && (
          <section className="tf-card tf-parent">
            <div className="tf-card-head">
              <h2>بيانات ولي الأمر</h2>
              <span className="tf-note">
                يظهر تلقائيًا لأن العميل أقل من ١٨ سنة
              </span>
            </div>

            {!useExistingParent ? (
              <div className="tf-grid">
                <Field label="الاسم الأول" htmlFor="pfn">
                  <input
                    id="pfn"
                    maxLength={50}
                    value={parentFirstName}
                    onChange={(e) => setParentFirstName(e.target.value)}
                  />
                </Field>
                <Field label="الاسم الأخير" htmlFor="pln">
                  <input
                    id="pln"
                    maxLength={50}
                    value={parentLastName}
                    onChange={(e) => setParentLastName(e.target.value)}
                  />
                </Field>
                <Field label="تليفون ولي الأمر (اسم المستخدم)" htmlFor="pph">
                  <input
                    id="pph"
                    inputMode="numeric"
                    maxLength={11}
                    placeholder="01XXXXXXXXX"
                    value={parentPhone}
                    onChange={(e) =>
                      setParentPhone(e.target.value.replace(/\D/g, ""))
                    }
                  />
                </Field>
                <Field label="صلة القرابة" htmlFor="rel">
                  <select
                    id="rel"
                    value={relation}
                    onChange={(e) => setRelation(e.target.value)}
                  >
                    <option>أب</option>
                    <option>أم</option>
                    <option>أخ</option>
                    <option>أخت</option>
                    <option>آخر</option>
                  </select>
                </Field>
              </div>
            ) : (
              <div className="tf-grid">
                <Field label="اختر ولي الأمر" htmlFor="ep" wide>
                  <select
                    id="ep"
                    value={existingParentId}
                    onChange={(e) => setExistingParentId(e.target.value)}
                  >
                    <option value="">— اختر —</option>
                    {parents.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.firstName} {p.lastName}{" "}
                        {p.phone ? `— ${p.phone}` : ""}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
            )}

            <div className="tf-parent-switch">
              <span>ولي الأمر مسجل من قبل؟</span>
              <button
                type="button"
                className="tf-btn-outline tf-btn-sm"
                onClick={() => setUseExistingParent((v) => !v)}
              >
                {useExistingParent ? "إضافة ولي أمر جديد" : "اختيار من القائمة"}
              </button>
            </div>
            {!useExistingParent && (
              <p className="tf-hint">
                سيتم إنشاء حساب لولي الأمر بكلمة مرور مؤقتة ليتابع أبناءه.
              </p>
            )}
          </section>
        )}

        {/* الاشتراك الأول */}
        <section className="tf-card">
          <h2>الاشتراك الأول</h2>
          <div className="tf-grid">
            <Field label="الباقة" htmlFor="pl" wide>
              <select
                id="pl"
                required
                value={planId}
                onChange={(e) => setPlanId(e.target.value)}
              >
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — {n(effectivePrice(p))} ج.م
                    {p.offer ? ` (عرض ${p.offer.discountLabel} بدل ${n(p.price)})` : ""}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="تاريخ البداية" htmlFor="sd">
              <input
                id="sd"
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </Field>
            <Field label="تاريخ النهاية (تلقائي)" htmlFor="ed">
              <input id="ed" readOnly className="tf-readonly" value={endDate} />
            </Field>
            <Field label="المبلغ المدفوع الآن" htmlFor="pn">
              <input
                id="pn"
                type="number"
                min={0}
                max={planPrice || undefined}
                placeholder="٠"
                value={paidNow}
                onChange={(e) => setPaidNow(e.target.value)}
              />
            </Field>
            <Field label="طريقة الدفع" htmlFor="pm">
              <select
                id="pm"
                value={payMethod}
                onChange={(e) => setPayMethod(e.target.value)}
                disabled={paid === 0}
              >
                {methodOptions.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          {selectedPlan && (
            <div className="tf-remaining">
              المتبقي: {n(remaining)} ج.م
              <small>
                {selectedPlan.totalSessions
                  ? ` — ${countText(selectedPlan.totalSessions, SESSIONS)}، وينتهي بنهاية المدة أو الحصص أيهما أقرب`
                  : " — حصص غير محدودة"}
              </small>
            </div>
          )}
        </section>

        <div className="tf-actions">
          <button type="submit" className="tf-btn-primary" disabled={saving}>
            {saving ? "جارٍ الحفظ..." : "حفظ العميل"}
          </button>
          <button type="button" className="tf-btn-outline" onClick={resetForm}>
            إلغاء
          </button>
        </div>
      </form>
    </div>
  );
};

export default TraineeForm;
