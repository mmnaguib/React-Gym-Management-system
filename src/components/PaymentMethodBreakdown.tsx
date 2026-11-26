import { MethodBreakdown, num } from "../utils/reportUtils";

interface Props {
  items: MethodBreakdown[];
}

const PaymentMethodBreakdown = ({ items }: Props) => {
  return (
    <div className="repCard">
      <h3>حسب طريقة الدفع</h3>
      <div className="methodList">
        {items.map((m) => (
          <div key={m.method} className="methodRow">
            <div className="methodHead">
              <span>{m.method}</span>
              <span>
                {num(m.percent)}% — {num(m.amount)}
              </span>
            </div>
            <div className="methodTrack">
              <div className="methodFill" style={{ width: `${m.percent}%` }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default PaymentMethodBreakdown;
