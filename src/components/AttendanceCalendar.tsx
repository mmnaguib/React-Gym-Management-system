import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  buildMonthGrid,
  dayStatusMeta,
  getDayStatus,
  SubscriptionRow,
  weekDays,
} from "../utils/TraineeDetailUtils";

interface Props {
  year: number;
  month: number; // 0-11
  onChangeMonth: (year: number, month: number) => void;
  attendanceDates: Set<string>;
  subscriptions: SubscriptionRow[];
  weeklyOffDay: number;
  loading: boolean;
}

const monthLabel = (year: number, month: number) =>
  new Date(year, month, 1).toLocaleDateString("ar-EG", {
    month: "long",
    year: "numeric",
  });

const AttendanceCalendar = ({
  year,
  month,
  onChangeMonth,
  attendanceDates,
  subscriptions,
  weeklyOffDay,
  loading,
}: Props) => {
  const weeks = buildMonthGrid(year, month);

  const prevMonth = () =>
    month === 0 ? onChangeMonth(year - 1, 11) : onChangeMonth(year, month - 1);
  const nextMonth = () =>
    month === 11 ? onChangeMonth(year + 1, 0) : onChangeMonth(year, month + 1);

  return (
    <div className="mdCard calendarCard">
      <div className="calendarHeader">
        <button
          type="button"
          className="calendarNav"
          onClick={prevMonth}
          aria-label="الشهر السابق"
        >
          <ChevronRight size={18} />
        </button>
        <h3>{monthLabel(year, month)}</h3>
        <button
          type="button"
          className="calendarNav"
          onClick={nextMonth}
          aria-label="الشهر التالي"
        >
          <ChevronLeft size={18} />
        </button>
      </div>

      <div className="calendarWeekHeader">
        {weekDays.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>

      <div className={`calendarGrid ${loading ? "loadingDim" : ""}`}>
        {weeks.flatMap((week, wi) =>
          week.map((cell, ci) => {
            if (!cell)
              return <div key={`${wi}-${ci}`} className="calendarCell empty" />;
            const status = getDayStatus(
              cell.dateIso,
              attendanceDates,
              subscriptions,
              weeklyOffDay,
            );
            return (
              <div
                key={cell.dateIso}
                className={`calendarCell ${status ? dayStatusMeta[status].cls : ""}`}
              >
                <span className="cellDay">
                  {cell.day.toLocaleString("ar-EG")}
                </span>
                {status && (
                  <span className="cellLabel">
                    {dayStatusMeta[status].label}
                  </span>
                )}
              </div>
            );
          }),
        )}
      </div>

      <div className="calendarLegend">
        <span className="legendItem present">حضر</span>
        <span className="legendItem absent">غاب</span>
        <span className="legendItem holiday">إجازة الجيم</span>
      </div>
    </div>
  );
};

export default AttendanceCalendar;
