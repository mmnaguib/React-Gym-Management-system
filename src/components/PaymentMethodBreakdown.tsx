import { MethodBreakdown, num } from "../utils/reportUtils";

interface Props {
  items: MethodBreakdown[];
  title?: string;
  unit?: string;
}

const PaymentMethodBreakdown = ({ items, title = "حسب طريقة الدفع", unit = " ج.م" }: Props) => {
  return (
    <div className="repCard">
      <h3>{title}</h3>
      {items.length === 0 && <p className="repHint">لا توجد بيانات</p>}
      <div className="methodList">
        {items.map((m) => (
          <div key={m.method} className="methodRow">
            <div className="methodHead">
              <span>{m.method}</span>
              <span>
                {num(m.percent)}% — {num(m.amount)}{unit}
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
