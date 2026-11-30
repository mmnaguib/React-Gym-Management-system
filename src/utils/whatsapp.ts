import { countText, DAYS } from "./arabic";
// تحويل رقم مصري (01xxxxxxxxx أو +20...) لصيغة wa.me الدولية (201xxxxxxxxx)
export const toWhatsAppNumber = (phone: string | null | undefined): string | null => {
  if (!phone) return null;
  let digits = phone.replace(/[^\d]/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.startsWith("0")) digits = "20" + digits.slice(1);
  else if (digits.length === 10 && digits.startsWith("1")) digits = "20" + digits;
  return digits.length >= 11 ? digits : null;
};

export const whatsAppLink = (phone: string | null | undefined, message: string): string | null => {
  const number = toWhatsAppNumber(phone);
  if (!number) return null;
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
};

// رسالة تذكير التجديد
export const renewalMessage = (opts: {
  name: string;
  gymName: string;
  planName: string;
  daysLeft: number;
  gymPhone?: string;
}) => {
  const first = opts.name.trim().split(" ")[0];
  const gym = opts.gymName || "الجيم";
  const when =
    opts.daysLeft > 1
      ? `هينتهي بعد ${countText(opts.daysLeft, DAYS)}`
      : opts.daysLeft === 1
        ? "هينتهي بكرة"
        : opts.daysLeft === 0
          ? "بينتهي النهارده"
          : `انتهى من ${countText(Math.abs(opts.daysLeft), DAYS)}`;
  return (
    `أهلاً ${first} 👋\n` +
    `اشتراكك في ${gym} (باقة ${opts.planName}) ${when}.\n` +
    `جدّد دلوقتي عشان تكمّل تمرينك من غير ما تقطع 💪` +
    (opts.gymPhone ? `\nللاستفسار: ${opts.gymPhone}` : "")
  );
};

// رسالة الترحيب بالعضو الجديد (بديل يدوي لو الإرسال الأوتوماتيك ما اشتغلش)
export const welcomeMessage = (opts: {
  name: string;
  gymName: string;
  cardNumber?: string | null;
  userName?: string;
  password?: string;
}) =>
  `أهلًا ${opts.name} 👋\n` +
  `تم تسجيلك بنجاح في ${opts.gymName || "الجيم"} 💪` +
  (opts.cardNumber ? `\nرقم الكارت: ${opts.cardNumber}` : "") +
  (opts.userName && opts.password
    ? `\nبيانات الدخول للتطبيق:\nاسم المستخدم: ${opts.userName}\nكلمة المرور المؤقتة: ${opts.password}\n(هيُطلب منك تغييرها أول مرة تدخل)`
    : "");
