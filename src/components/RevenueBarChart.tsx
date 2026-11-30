import { num, RevenuePoint } from "../utils/reportUtils";

interface Props {
  points: (RevenuePoint & { isHoliday?: boolean })[];
  title?: string;
}

const RevenueBarChart = ({ points, title = "الإيراد اليومي (ج.م)" }: Props) => {
  const max = Math.max(1, ...points.map((p) => p.amount));
  const hasHoliday = points.some((p) => p.isHoliday);

  return (
    <div className="repCard">
      <h3>{title}</h3>
      {points.length === 0 && <p className="repHint">لا توجد بيانات في الفترة دي</p>}
      <div className="barChart">
        {points.map((p, i) => (
          <div key={i} className="barCol" title={p.isHoliday ? "يوم إجازة" : undefined}>
            <span className="barValue">
              {p.amount > 0 ? num(p.amount) : "٠"}
            </span>
            <div className="barTrack">
              <div
                className="barFill"
                style={{ height: `${Math.max(4, (p.amount / max) * 100)}%` }}
              />
            </div>
            <span className="barLabel">{p.label}</span>
          </div>
        ))}
      </div>
      {hasHoliday && (
        <p className="repHint">فيه أيام إجازة اتسجل فيها حضور — ظاهرة في الرسم.</p>
      )}
    </div>
  );
};

export default RevenueBarChart;
