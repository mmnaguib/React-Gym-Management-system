import { num, RevenuePoint } from "../utils/reportUtils";

interface Props {
  points: RevenuePoint[];
}

const RevenueBarChart = ({ points }: Props) => {
  const max = Math.max(1, ...points.map((p) => p.amount));
  const hasZeroFriday = points.some(
    (p) => p.amount === 0 && p.label.includes("جمعة"),
  );

  return (
    <div className="repCard">
      <h3>الإيراد اليومي (ج.م)</h3>
      <div className="barChart">
        {points.map((p, i) => (
          <div key={i} className="barCol">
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
      {hasZeroFriday && (
        <p className="repHint">الجمعة إجازة، لذلك إيرادها صفر</p>
      )}
    </div>
  );
};

export default RevenueBarChart;
