import { methodLabel } from "../utils/Paymentutils";
import {
  formatDate,
  num,
  PaymentRow,
  SubscriptionRow,
} from "../utils/TraineeDetailUtils";

interface Props {
  subscriptions: SubscriptionRow[];
}

type Row = PaymentRow & { planName: string };

const PaymentsTab = ({ subscriptions }: Props) => {
  const rows: Row[] = subscriptions
    .flatMap((s) => s.payments.map((p) => ({ ...p, planName: s.planName })))
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  if (rows.length === 0) {
    return (
      <div className="mdCard">
        <p className="mdEmpty">لا توجد مدفوعات</p>
      </div>
    );
  }

  return (
    <div className="mdCard">
      <h3>المدفوعات</h3>
      <div className="mdTableWrap">
        <table className="mdTable">
          <thead>
            <tr>
              <th>التاريخ</th>
              <th>البند</th>
              <th>المبلغ</th>
              <th>الطريقة</th>
              <th>الموظف</th>
              <th>ملاحظة</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id}>
                <td>{formatDate(p.date)}</td>
                <td>{p.planName}</td>
                <td className="mdName">{num(p.amount)} ج.م</td>
                <td>{methodLabel(p.paymentMethod)}</td>
                <td>{p.staffName || "—"}</td>
                <td>{p.notes || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default PaymentsTab;
