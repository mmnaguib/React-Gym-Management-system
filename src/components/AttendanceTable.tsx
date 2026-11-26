import { useState } from 'react'
import AttendanceServices from '../services/AttendanceServices'
import { AttendanceRow, formatTime, methodLabel } from '../utils/AttendanceUtils'

interface Props {
  rows: AttendanceRow[]
  loading: boolean
  onCancelled: () => void
}

const AttendanceTable = ({ rows, loading, onCancelled }: Props) => {
  const [cancellingId, setCancellingId] = useState<number | null>(null)

  const cancel = async (id: number) => {
    if (!window.confirm('إلغاء هذا الحضور؟')) return
    setCancellingId(id)
    try {
      await AttendanceServices.cancel(id)
      onCancelled()
    } catch (err) {
      console.error(err)
    } finally {
      setCancellingId(null)
    }
  }

  return (
    <div className='attTableWrap'>
      <table className='attTable'>
        <thead>
          <tr>
            <th>الاسم</th>
            <th>وقت الدخول</th>
            <th>الطريقة</th>
            <th>سجّله</th>
            <th>إجراء</th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr>
              <td colSpan={5} className='attEmpty'>
                جاري التحميل...
              </td>
            </tr>
          ) : rows.length === 0 ? (
            <tr>
              <td colSpan={5} className='attEmpty'>
                لا يوجد حضور مسجّل اليوم
              </td>
            </tr>
          ) : (
            rows.map((r) => (
              <tr key={r.id}>
                <td className='attName'>{r.traineeName}</td>
                <td>{formatTime(r.checkInTime)}</td>
                <td>{methodLabel(r.method)}</td>
                <td>{r.staffName || '—'}</td>
                <td>
                  {r.canCancel ? (
                    <button
                      type='button'
                      className='cancelBtn'
                      disabled={cancellingId === r.id}
                      onClick={() => cancel(r.id)}
                    >
                      إلغاء
                    </button>
                  ) : (
                    '—'
                  )}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}

export default AttendanceTable