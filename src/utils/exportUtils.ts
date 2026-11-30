import axiosInstance from '../services/axiosInstance'
import { toArabicDigits } from './arabic'

// خلية في جدول التصدير: الأرقام بتفضل أرقام في Excel (تتجمع وتتفلتر)
export type ExportCell = string | number | null | undefined

export interface ExportSheet {
    name: string
    columns: string[]
    rows: ExportCell[][]
}

export interface ExportPayload {
    title: string
    subtitle?: string
    sheets: ExportSheet[]
}

const cleanRows = (sheets: ExportSheet[]) =>
    sheets.map((s) => ({
        ...s,
        rows: s.rows.map((r) =>
            // الأرقام تفضل أرقام (تتجمع في Excel)، والنصوص بأرقام عربية زي الواجهة
            r.map((c) =>
                c === undefined || c === null || (typeof c === 'number' && !Number.isFinite(c))
                    ? ''
                    : typeof c === 'string'
                      ? toArabicDigits(c)
                      : c,
            ),
        ),
    }))

const fileNameFrom = (header: string | undefined, fallback: string) => {
    if (!header) return fallback
    // filename*=UTF-8''... (أسماء عربي)
    const star = /filename\*=UTF-8''([^;]+)/i.exec(header)
    if (star) {
        try {
            return decodeURIComponent(star[1].replace(/"/g, ''))
        } catch {
            /* نكمل */
        }
    }
    const plain = /filename="?([^";]+)"?/i.exec(header)
    return plain ? plain[1] : fallback
}

export const downloadBlob = (blob: Blob, fileName: string) => {
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = fileName
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Excel حقيقي (xlsx) من السيرفر — عربي ومن اليمين للشمال */
export const exportToExcel = async (payload: ExportPayload) => {
    const res = await axiosInstance.post(
        'Reports/export',
        {
            ...payload,
            title: toArabicDigits(payload.title),
            subtitle: payload.subtitle ? toArabicDigits(payload.subtitle) : payload.subtitle,
            sheets: cleanRows(payload.sheets),
        },
        { responseType: 'blob' },
    )
    const name = fileNameFrom(res.headers['content-disposition'], `${payload.title}.xlsx`)
    downloadBlob(res.data, name)
}

const esc = (v: ExportCell) =>
    toArabicDigits(String(v ?? ''))
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')

const fmtCell = (v: ExportCell) =>
    typeof v === 'number' ? v.toLocaleString('ar-EG', { maximumFractionDigits: 2 }) : esc(v)

/**
 * PDF: بيفتح صفحة طباعة منسّقة (عربي RTL) والمتصفح يحفظها PDF من "Save as PDF".
 * الطريقة دي بتطلع العربي صح من غير مكتبات خطوط.
 */
export const exportToPdf = (payload: ExportPayload, gymName?: string) => {
    const win = window.open('', '_blank')
    if (!win) {
        alert('المتصفح منع فتح نافذة الطباعة — اسمح بالـ popups للموقع وجرب تاني')
        return
    }

    const tables = payload.sheets
        .filter((s) => s.rows.length > 0)
        .map(
            (s) => `
      <section>
        <h2>${esc(s.name)}</h2>
        <table>
          <thead><tr>${s.columns.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead>
          <tbody>
            ${s.rows
                .map((r) => `<tr>${r.map((c) => `<td class="${typeof c === 'number' ? 'n' : ''}">${fmtCell(c)}</td>`).join('')}</tr>`)
                .join('')}
          </tbody>
        </table>
      </section>`,
        )
        .join('')

    const printedAt = new Date().toLocaleString('ar-EG', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
    })

    win.document.open()
    win.document.write(`<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8" />
<title>${esc(payload.title)}</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: "Segoe UI", Tahoma, "Noto Naskh Arabic", Arial, sans-serif; color: #111; margin: 24px; }
  header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #111; padding-bottom: 10px; margin-bottom: 18px; }
  header h1 { margin: 0; font-size: 20px; }
  header .sub { color: #555; font-size: 13px; margin-top: 4px; }
  header .gym { font-weight: 700; font-size: 15px; text-align: left; }
  header .gym small { display: block; font-weight: 400; color: #777; font-size: 11px; }
  section { margin-bottom: 22px; page-break-inside: auto; }
  h2 { font-size: 15px; margin: 0 0 8px; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th, td { border: 1px solid #ccc; padding: 6px 8px; text-align: right; }
  th { background: #f1f1f6; }
  td.n { direction: ltr; text-align: left; font-variant-numeric: tabular-nums; }
  tr { page-break-inside: avoid; }
  thead { display: table-header-group; }
  @page { size: A4; margin: 14mm; }
  @media print { body { margin: 0; } }
</style>
</head>
<body>
  <header>
    <div>
      <h1>${esc(payload.title)}</h1>
      ${payload.subtitle ? `<div class="sub">${esc(payload.subtitle)}</div>` : ''}
    </div>
    <div class="gym">${esc(gymName || '')}<small>طُبع في ${esc(printedAt)}</small></div>
  </header>
  ${tables || '<p>لا توجد بيانات</p>'}
  <script>
    window.onload = function () { setTimeout(function () { window.focus(); window.print(); }, 250); };
  </script>
</body>
</html>`)
    win.document.close()
}
