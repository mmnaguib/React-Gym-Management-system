import { useSettings } from '../context/SettingsContext'
import { ArrearDto, daysSince, num, sinceText, toWhatsappNumber } from '../utils/Paymentutils'

interface Props {
  arrears: ArrearDto[]
}

const ArrearsList = ({ arrears }: Props) => {
  const { settings } = useSettings()

  const reminderLink = (a: ArrearDto) => {
    const phone = toWhatsappNumber(a.phone)
    if (!phone) return ''
    const gym = settings.gymName || 'الجيم'
    const text = `أهلًا، معكم ${gym}. نذكّركم بمتبقي ${num(a.remaining)} جنيه على اشتراك ${a.traineeName}. شكرًا لكم.`
    return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`
  }

  return (
    <div className='payCard arrearsCard'>
      <h3>المتأخرات</h3>

      {arrears.length === 0 ? (
        <p className='payEmpty'>لا توجد متأخرات</p>
      ) : (
        <ul>
          {arrears.map((a) => {
            const link = reminderLink(a)
            return (
              <li key={a.subscriptionId}>
                <div className='arrearInfo'>
                  <div className='payName'>{a.traineeName}</div>
                  <div className='paySub'>
                    اشتراك {a.planName} — متبقي {sinceText(daysSince(a.startDate))}
                  </div>
                </div>
                <div className='arrearSide'>
                  <span className='arrearAmount'>{num(a.remaining)} ج.م</span>
                  {link ? (
                    <a className='remindBtn' href={link} target='_blank' rel='noreferrer'>
                      تذكير واتساب
                    </a>
                  ) : (
                    <span className='remindBtn disabled' title='لا يوجد رقم تليفون'>
                      تذكير واتساب
                    </span>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

export default ArrearsList