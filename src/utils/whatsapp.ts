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
      ? `هينتهي بعد ${opts.daysLeft} أيام`
      : opts.daysLeft === 1
        ? "هينتهي بكرة"
        : opts.daysLeft === 0
          ? "بينتهي النهارده"
          : `انتهى من ${Math.abs(opts.daysLeft)} يوم`;
  return (
    `أهلاً ${first} 👋\n` +
    `اشتراكك في ${gym} (باقة ${opts.planName}) ${when}.\n` +
    `جدّد دلوقتي عشان تكمّل تمرينك من غير ما تقطع 💪` +
    (opts.gymPhone ? `\nللاستفسار: ${opts.gymPhone}` : "")
  );
};
