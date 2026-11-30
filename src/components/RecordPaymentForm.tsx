import { FormEvent, useMemo, useState } from 'react'
import { toastWithReceipt } from '../utils/receiptToast'
import PaymentServices from '../services/PaymentServices'
import { ArrearDto, daysSince, methodOptions, num, sinceText } from '../utils/Paymentutils'

interface Props {
  // الاشتراكات اللي لسه عليها متبقي (نفس قائمة المتأخرات)، لأن السيرفر بيرفض أي دفعة على اشتراك مسدد
  arrears: ArrearDto[]
  onSaved: () => void
}

const RecordPaymentForm = ({ arrears, onSaved }: Props) => {
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<ArrearDto | null>(null)
  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState(methodOptions[0].value)
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const matches = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q || selected) return []
    return arrears
      .filter(
        (a) =>
          a.traineeName.toLowerCase().includes(q) || (a.phone ?? '').toString().includes(q)
      )
      .slice(0, 6)
  }, [search, selected, arrears])

  const noMatches = search.trim() !== '' && !selected && matches.length === 0

  const choose = (a: ArrearDto) => {
    setSelected(a)
    setSearch(a.traineeName)
    setAmount(String(a.remaining)) // الأغلب بيسدد المتبقي، وممكن يعدّله
    setError('')
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccess(false)

    const value = Number(amount)
    if (!selected) {
      setError('اختار العميل والاشتراك من القائمة')
      return
    }
    if (!Number.isFinite(value) || value <= 0) {
      setError('اكتب مبلغ صحيح')
      return
    }
    if (value > selected.remaining) {
      setError(`المبلغ أكبر من المتبقي (${num(selected.remaining)} ج.م)`)
      return
    }

    try {
      setSaving(true)
      // التاريخ والموظف والعميل بيتحددوا في السيرفر
      const res = await PaymentServices.savePayment({
        subscriptionId: selected.subscriptionId,
        amount: value,
        paymentMethod: method,
        notes: note.trim(),
      })
      setSearch('')
      setSelected(null)
      setAmount('')
      setNote('')
      setSuccess(true)
      setTimeout(() => setSuccess(false), 3000)
      toastWithReceipt('تم تسجيل الدفعة', res?.data?.id)
      onSaved()
    } catch (err: any) {
      console.error(err)
      const data = err?.response?.data
      setError(typeof data === 'string' && data ? data : data?.message ?? 'حدث خطأ أثناء حفظ الدفعة')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form id='recordPayment' className='payCard payFormCard' onSubmit={handleSubmit} noValidate>
      <h3>تسجيل دفعة</h3>

      <div className='payField payCustomerField'>
        <label htmlFor='payCustomer'>العميل</label>
        <input
          id='payCustomer'
          type='text'
          placeholder='ابحث بالاسم أو التليفون'
          autoComplete='off'
          value={search}
          onChange={(e) => {
            setSearch(e.target.value)
            setSelected(null)
            setAmount('')
          }}
        />

        {matches.length > 0 && (
          <ul className='payMatches'>
            {matches.map((a) => (
              <li key={a.subscriptionId}>
                <button type='button' onClick={() => choose(a)}>
                  <span>{a.traineeName}</span>
                  <small>
                    {a.planName} — متبقي {num(a.remaining)} ج.م
                  </small>
                </button>
              </li>
            ))}
          </ul>
        )}

        {noMatches && <p className='paySub'>مفيش اشتراكات عليها متبقي بالبحث ده</p>}

        {selected && (
          <p className='paySub'>
            اشتراك {selected.planName} — بدأ {sinceText(daysSince(selected.startDate))} — المتبقي{' '}
            {num(selected.remaining)} ج.م
          </p>
        )}
      </div>

      <div className='payTwoCols'>
        <div className='payField'>
          <label htmlFor='payAmount'>المبلغ</label>
          <input
            id='payAmount'
            type='number'
            min={1}
            max={selected?.remaining}
            placeholder='0'
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>
        <div className='payField'>
          <label htmlFor='payMethod'>الطريقة</label>
          <select id='payMethod' value={method} onChange={(e) => setMethod(e.target.value)}>
            {methodOptions.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className='payField'>
        <label htmlFor='payNote'>ملاحظة</label>
        <input id='payNote' type='text' value={note} onChange={(e) => setNote(e.target.value)} />
      </div>

      {error && (
        <div className='payMsg danger' role='alert'>
          {error}
        </div>
      )}
      {success && (
        <div className='payMsg success' role='status'>
          تم حفظ الدفعة
        </div>
      )}

      <button type='submit' className='paySubmit' disabled={saving}>
        {saving ? 'جاري الحفظ...' : 'حفظ الدفعة'}
      </button>
    </form>
  )
}

export default RecordPaymentForm