import { useCallback, useEffect, useState } from 'react'
import PageTitle from '../components/PageTitle'
import CardScan from '../components/CardScan'
import ManualCheckin from '../components/ManualCheckIn'
import AttendanceTable from '../components/AttendanceTable'
import AttendanceServices from '../services/AttendanceServices'
import { AttendanceRow } from '../utils/AttendanceUtils'
import { canEdit } from '../utils/Auth'
import '../assets/css/attendance.css'

const Attendance = () => {
  const [rows, setRows] = useState<AttendanceRow[]>([])
  const [loading, setLoading] = useState(true)
  // ViewOnly: يشوف حضور اليوم بس، من غير تسجيل
  const canCheckIn = canEdit('Attendance')

  const load = useCallback(async () => {
    try {
      const res = await AttendanceServices.getToday()
      setRows(res)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  return (
    <div className='attendancePage'>
      <PageTitle title='تسجيل الحضور' desc='امسح الكارت أو ابحث عن العميل يدويًا' />

      {canCheckIn ? (
        <div className='attGrid'>
          <ManualCheckin onChecked={load} />
          <CardScan onChecked={load} />
        </div>
      ) : (
        <div className='attCard attReadOnly'>صلاحيتك على الحضور عرض فقط — لا يمكنك تسجيل حضور.</div>
      )}

      <div className='attCard attTableCard'>
        <div className='attTableHeader'>
          <h3>حضور اليوم</h3>
          <span className='attCount'>{rows.length.toLocaleString('ar-EG')} حاضر</span>
        </div>
        <AttendanceTable rows={rows} loading={loading} onCancelled={load} />
      </div>
    </div>
  )
}

export default Attendance