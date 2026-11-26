import { KeyboardEvent, useEffect, useRef, useState } from 'react'
import { Camera, ScanLine } from 'lucide-react'
import CameraScanModal from './CameraScanModal'
import MemberAvatar from './MemberAvatar'
import AttendanceServices from '../services/AttendanceServices'
import { formatEndDate, ScanResult } from '../utils/AttendanceUtils'

interface Props {
  onChecked: () => void
}

const HIDE_AFTER = 6000

// true لو المستخدم بيكتب في حقل تاني في الصفحة دلوقتي (زي حقل البحث اليدوي)
const isTypingElsewhere = (el: HTMLInputElement | null) => {
  const active = document.activeElement
  if (!active || active === el) return false
  const tag = active.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT'
}

const CardScan = ({ onChecked }: Props) => {
  const [value, setValue] = useState('')
  const [result, setResult] = useState<ScanResult | null>(null)
  const [resultError, setResultError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showCamera, setShowCamera] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // القارئ لازم يكتب في الحقل ده، فنرجّع له الفوكس بس لو مفيش حد بيكتب في حقل تاني
  useEffect(() => {
    const refocus = () => {
      if (document.querySelector('.camModal')) return
      if (!isTypingElsewhere(inputRef.current)) inputRef.current?.focus()
    }
    refocus()
    const interval = setInterval(refocus, 1500)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => () => {
    if (hideTimer.current) clearTimeout(hideTimer.current)
  }, [])

  const showResultTemporarily = () => {
    if (hideTimer.current) clearTimeout(hideTimer.current)
    hideTimer.current = setTimeout(() => {
      setResult(null)
      setResultError('')
    }, HIDE_AFTER)
  }

  // نفس المنطق للقارئ (كيبورد) والكاميرا — بيرجّع نص قصير للكاميرا
  const submitCard = async (cardNumber: string): Promise<{ ok: boolean; text: string }> => {
    setLoading(true)
    setResultError('')
    try {
      const res = await AttendanceServices.scanCard(cardNumber)
      setResult(res)
      showResultTemporarily()
      onChecked()
      return res.status === 'active'
        ? { ok: true, text: `${res.traineeName} — تم تسجيل الحضور` }
        : { ok: false, text: `${res.traineeName} — الاشتراك منتهي` }
    } catch (err: any) {
      setResult(null)
      const data = err?.response?.data
      const text =
        typeof data === 'string' && data ? data : data?.message ?? 'كارت غير معروف'
      setResultError(text)
      showResultTemporarily()
      return { ok: false, text }
    } finally {
      setLoading(false)
      if (!showCamera) inputRef.current?.focus()
    }
  }

  const handleKeyDown = async (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return
    const cardNumber = value.trim()
    setValue('')
    if (!cardNumber || loading) return
    await submitCard(cardNumber)
  }

  return (
    <div className='attCard'>
      <h3>مسح الكارت</h3>

      <div className='scanInputWrap'>
        <ScanLine size={18} />
        <input
          ref={inputRef}
          type='text'
          placeholder='امسح الكارت أو اكتب الرقم ثم Enter'
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
        />
      </div>

      {result && (
        <div className={`scanResult ${result.status === 'active' ? 'ok' : 'bad'}`}>
          <MemberAvatar
            name={result.traineeName}
            photoUrl={result.photoUrl}
            size={88}
            className='scanPhoto'
          />
          <div>
            <div className='scanName'>{result.traineeName}</div>
            <div className='scanSub'>
              باقة {result.planName} — ينتهي {formatEndDate(result.endDate)}
            </div>
            <div className='scanStatus'>
              {result.status === 'active'
                ? 'تم تسجيل الحضور — الاشتراك ساري'
                : 'الاشتراك منتهي — يلزم التجديد'}
            </div>
          </div>
        </div>
      )}

      {resultError && <div className='scanResult bad'>{resultError}</div>}

      <button type='button' className='scanCamBtn' onClick={() => setShowCamera(true)}>
        <Camera size={16} /> مسح بالكاميرا
      </button>

      <p className='attHint'>
        القارئ أو الكاميرا بيقروا رقم الكارت أو الـ QR — النتيجة تختفي تلقائيًا بعد ثوانٍ
      </p>

      {showCamera && (
        <CameraScanModal
          onClose={() => {
            setShowCamera(false)
            setTimeout(() => inputRef.current?.focus(), 0)
          }}
          onDetected={submitCard}
        />
      )}
    </div>
  )
}

export default CardScan