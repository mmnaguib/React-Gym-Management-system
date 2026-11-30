import axiosInstance from '../services/axiosInstance'
import { assetUrl } from './media'
import { toArabicDigits } from './arabic'

// ===== إيصال استلام (دفعة اشتراك أو بيع منتجات) — صفحة طباعة 80mm أو A5 =====

interface GymInfo {
    name: string
    address: string
    phone: string
    logo: string
}

interface PaymentReceipt {
    kind: 'Payment'
    receiptNo: string
    id: number
    date: string
    amount: number
    refundedAmount: number
    methodLabel: string
    staffName: string
    notes: string | null
    trainee: { id: number; name: string; phone: string | null; cardNumber: string | null }
    subscription: {
        id: number
        planName: string
        planPrice: number
        startDate: string
        endDate: string
        price: number
        discount: number
        offerName: string | null
    }
    paidUpToThis: number
    remainingAfter: number
    remainingNow: number
    gym: GymInfo
}

interface SaleReceipt {
    kind: 'Sale'
    receiptNo: string
    id: number
    date: string
    amount: number
    methodLabel: string
    staffName: string
    notes: string | null
    items: { name: string; quantity: number; refundedQuantity: number; unitPrice: number; total: number }[]
    gym: GymInfo
}

// كل النصوص في الإيصال بأرقام عربية زي باقي السيستم
const esc = (v: unknown) =>
    toArabicDigits(String(v ?? ''))
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')

const money = (n: number) => `${(n ?? 0).toLocaleString('ar-EG', { maximumFractionDigits: 2 })} ج.م`

const dateTime = (iso: string) =>
    new Date(iso).toLocaleString('ar-EG', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
    })

const dateOnly = (iso: string) =>
    new Date(`${iso.slice(0, 10)}T00:00:00`).toLocaleDateString('ar-EG', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    })

const row = (label: string, value: string, strong = false) =>
    `<tr><td>${esc(label)}</td><td class="${strong ? 'strong' : ''}">${value}</td></tr>`

const pageHtml = (title: string, gym: GymInfo, receiptNo: string, date: string, body: string) => {
    // رابط كامل (نافذة الطباعة about:blank ومحتاجة عنوان مطلق)
    const logoUrl = gym.logo ? new URL(assetUrl(gym.logo), window.location.origin).href : ''
    const logo = logoUrl ? `<img class="logo" src="${logoUrl.replace(/"/g, '%22')}" alt="" onerror="this.remove()" />` : ''
    return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8" />
<title>${esc(title)} ${esc(receiptNo)}</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: "Segoe UI", Tahoma, Arial, sans-serif; color: #111; margin: 0; padding: 16px; display: flex; justify-content: center; }
  .receipt { width: 80mm; max-width: 100%; }
  .head { text-align: center; border-bottom: 1px dashed #999; padding-bottom: 8px; margin-bottom: 8px; }
  .logo { max-height: 48px; max-width: 120px; display: block; margin: 0 auto 4px; }
  .gym { font-weight: 800; font-size: 16px; }
  .muted { color: #666; font-size: 11px; }
  h1 { font-size: 14px; margin: 8px 0 2px; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  td { padding: 3px 0; vertical-align: top; }
  td:last-child { text-align: left; }
  .strong { font-weight: 800; }
  .total { border-top: 1px dashed #999; border-bottom: 1px dashed #999; margin: 8px 0; padding: 6px 0; font-size: 15px; display: flex; justify-content: space-between; font-weight: 800; }
  .items th { font-size: 11px; text-align: right; border-bottom: 1px solid #ddd; padding: 3px 0; }
  .items td:nth-child(2), .items th:nth-child(2) { text-align: center; }
  .sign { display: flex; justify-content: space-between; margin-top: 22px; font-size: 11px; color: #444; }
  .sign span { border-top: 1px solid #999; padding-top: 4px; min-width: 40%; text-align: center; }
  .foot { text-align: center; margin-top: 12px; font-size: 11px; color: #666; }
  @page { size: 80mm auto; margin: 4mm; }
  @media print { body { padding: 0; } }
</style>
</head>
<body>
  <div class="receipt">
    <div class="head">
      ${logo}
      <div class="gym">${esc(gym.name || 'الجيم')}</div>
      ${gym.address ? `<div class="muted">${esc(gym.address)}</div>` : ''}
      ${gym.phone ? `<div class="muted" dir="ltr">${esc(gym.phone)}</div>` : ''}
      <h1>${esc(title)}</h1>
      <div class="muted">رقم ${esc(receiptNo)} — ${esc(dateTime(date))}</div>
    </div>
    ${body}
    <div class="sign"><span>توقيع المستلم</span><span>توقيع العميل</span></div>
    <div class="foot">شكرًا لاختيارك ${esc(gym.name || 'الجيم')} 💪</div>
  </div>
  <script>window.onload = function () { setTimeout(function () { window.focus(); window.print(); }, 300); };</script>
</body>
</html>`
}

const paymentBody = (r: PaymentReceipt) => {
    const s = r.subscription
    const rows = [
        row('العميل', esc(r.trainee.name), true),
        r.trainee.cardNumber ? row('رقم الكارت', esc(r.trainee.cardNumber)) : '',
        r.trainee.phone ? row('التليفون', `<span dir="ltr">${esc(r.trainee.phone)}</span>`) : '',
        row('الباقة', esc(s.planName)),
        row('مدة الاشتراك', `${esc(dateOnly(s.startDate))} ← ${esc(dateOnly(s.endDate))}`),
        s.discount > 0 ? row('سعر الباقة', money(s.planPrice)) : '',
        s.discount > 0 ? row(s.offerName ? `خصم (${s.offerName})` : 'خصم', `− ${money(s.discount)}`) : '',
        row('قيمة الاشتراك', money(s.price), true),
        row('طريقة الدفع', esc(r.methodLabel)),
    ].join('')

    const after = [
        row('إجمالي المدفوع', money(r.paidUpToThis)),
        row('المتبقي', money(r.remainingAfter), true),
        r.refundedAmount > 0 ? row('مسترد من الدفعة دي', money(r.refundedAmount)) : '',
        r.remainingNow !== r.remainingAfter ? row('المتبقي حاليًا', money(r.remainingNow)) : '',
        row('الموظف', esc(r.staffName || '—')),
        r.notes ? row('ملاحظات', esc(r.notes)) : '',
    ].join('')

    return `<table>${rows}</table>
      <div class="total"><span>المبلغ المستلم</span><span>${money(r.amount)}</span></div>
      <table>${after}</table>`
}

const saleBody = (r: SaleReceipt) => {
    const items = r.items
        .map(
            (i) =>
                `<tr><td>${esc(i.name)}</td><td>${i.quantity.toLocaleString('ar-EG')}</td><td>${money(i.total)}</td></tr>`,
        )
        .join('')
    return `<table class="items">
        <thead><tr><th>الصنف</th><th>الكمية</th><th style="text-align:left">الإجمالي</th></tr></thead>
        <tbody>${items}</tbody>
      </table>
      <div class="total"><span>الإجمالي</span><span>${money(r.amount)}</span></div>
      <table>
        ${row('طريقة الدفع', esc(r.methodLabel))}
        ${row('الموظف', esc(r.staffName || '—'))}
        ${r.notes ? row('ملاحظات', esc(r.notes)) : ''}
      </table>`
}

/**
 * بيفتح نافذة الطباعة فورًا (عشان المتصفح ما يمنعهاش) وبعدين يجيب بيانات الإيصال ويكتبها.
 */
const openReceipt = async (url: string, build: (data: any) => string) => {
    const win = window.open('', '_blank', 'width=420,height=720')
    if (!win) {
        alert('المتصفح منع فتح نافذة الإيصال — اسمح بالـ popups للموقع وجرب تاني')
        return
    }
    win.document.write('<p dir="rtl" style="font-family:Tahoma;padding:16px">جاري تجهيز الإيصال...</p>')
    try {
        const res = await axiosInstance.get(url)
        win.document.open()
        win.document.write(build(res.data))
        win.document.close()
    } catch (err: any) {
        win.document.open()
        win.document.write(
            `<p dir="rtl" style="font-family:Tahoma;padding:16px;color:#b00">${esc(
                err?.response?.data?.message ?? 'تعذر تحميل الإيصال',
            )}</p>`,
        )
        win.document.close()
    }
}

export const printPaymentReceipt = (paymentId: number) =>
    openReceipt(`Payments/${paymentId}/receipt`, (r: PaymentReceipt) =>
        pageHtml('إيصال استلام نقدية', r.gym, r.receiptNo, r.date, paymentBody(r)),
    )

export const printSaleReceipt = (saleId: number) =>
    openReceipt(`Payments/sale/${saleId}/receipt`, (r: SaleReceipt) =>
        pageHtml('إيصال بيع', r.gym, r.receiptNo, r.date, saleBody(r)),
    )
