import { useMemo, useState } from 'react'
import { dayKey, methodLabel, methodOptions, num, PaymentRow } from '../utils/Paymentutils'

interface Props {
  payments: PaymentRow[]
  loading: boolean
}

const PaymentTable = ({ payments, loading }: Props) => {
  const now = new Date()
  const [from, setFrom] = useState(dayKey(new Date(now.getFullYear(), now.getMonth(), 1)))
  const [to, setTo] = useState(dayKey(now))
  const [method, setMethod] = useState('')
  const [staff, setStaff] = useState('')

  const staffOptions = useMemo(
    () => Array.from(new Set(payments.map((p) => p.staffName).filter(Boolean))) as string[],
    [payments]
  )

  const filtered = useMemo(
    () =>
      payments.filter((p) => {
        const key = dayKey(p.date as any)
        if (from && key < from) return false
        if (to && key > to) return false
        if (method && methodLabel(p.paymentMethod) !== method) return false
        if (staff && p.staffName !== staff) return false
        return true
      }),
    [payments, from, to, method, staff]
  )

  const total = filtered.reduce((sum, p) => sum + (Number(p.amount) || 0), 0)

  return (
    <div className='payCard payTableCard'>
      <div className='payFilters'>
        <div className='payField'>
          <label htmlFor='fromDate'>من تاريخ</label>
          <input id='fromDate' type='date' value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div className='payField'>
          <label htmlFor='toDate'>إلى تاريخ</label>
          <input id='toDate' type='date' value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
        <div className='payField'>
          <label htmlFor='methodFilter'>طريقة الدفع</label>
          <select id='methodFilter' value={method} onChange={(e) => setMethod(e.target.value)}>
            <option value=''>الكل</option>
            {methodOptions.map((m) => (
              <option key={m.value} value={m.label}>
                {m.label}
              </option>
            ))}
          </select>
        </div>
        <div className='payField'>
          <label htmlFor='staffFilter'>الموظف</label>
          <select id='staffFilter' value={staff} onChange={(e) => setStaff(e.target.value)}>
            <option value=''>الكل</option>
            {staffOptions.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className='payTableWrap'>
        <table className='payTable'>
          <thead>
            <tr>
              <th>التاريخ</th>
              <th>العميل</th>
              <th>البند</th>
              <th>المبلغ</th>
              <th>الطريقة</th>
              <th>الموظف</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className='payEmpty'>
                  جاري التحميل...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className='payEmpty'>
                  لا توجد مدفوعات في هذه الفترة
                </td>
              </tr>
            ) : (
              filtered.map((p, i) => (
                <tr key={(p as any).id ?? i}>
                  <td>
                    {new Date(p.date as any).toLocaleDateString('ar-EG', {
                      day: 'numeric',
                      month: 'long',
                    })}
                  </td>
                  <td className='payName'>{p.traineeName}</td>
                  <td>{p.notes?.length ? p.notes : "اشتراك"}</td>
                  <td className='payAmount'>{num(Number(p.amount) || 0)}</td>
                  <td>{methodLabel(p.paymentMethod)}</td>
                  <td>{p.staffName}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className='payTotal'>
        الإجمالي حسب الفلتر: <strong>{num(total)} ج.م</strong>
      </div>
    </div>
  )
}

export default PaymentTable