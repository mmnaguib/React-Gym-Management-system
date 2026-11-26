import {
  formatDate,
  num,
  paidOf,
  remainingOf,
  statusMeta,
  SubscriptionRow,
} from "../utils/TraineeDetailUtils";

interface Props {
  subscriptions: SubscriptionRow[];
}

const rowStatus = (s: SubscriptionRow) => {
  const today = new Date();
  const end = new Date(s.endDate);
  const left = Math.round(
    (new Date(end.getFullYear(), end.getMonth(), end.getDate()).getTime() -
      new Date(
        today.getFullYear(),
        today.getMonth(),
        today.getDate(),
      ).getTime()) /
      86400000,
  );
  if (left < 0) return statusMeta.expired;
  if (left <= 7) return statusMeta.soon;
  return statusMeta.active;
};

const SubscriptionsTab = ({ subscriptions }: Props) => {
  if (subscriptions.length === 0) {
    return (
      <div className="mdCard">
        <p className="mdEmpty">لا توجد اشتراكات</p>
      </div>
    );
  }

  return (
    <div className="mdCard">
      <h3>الاشتراكات</h3>
      <div className="mdTableWrap">
        <table className="mdTable">
          <thead>
            <tr>
              <th>الباقة</th>
              <th>من</th>
              <th>إلى</th>
              <th>السعر</th>
              <th>المدفوع</th>
              <th>المتبقي</th>
              <th>الحالة</th>
            </tr>
          </thead>
          <tbody>
            {subscriptions.map((s) => {
              const remaining = remainingOf(s);
              const status = rowStatus(s);
              return (
                <tr key={s.id}>
                  <td className="mdName">{s.planName}</td>
                  <td>{formatDate(s.startDate)}</td>
                  <td>{formatDate(s.endDate)}</td>
                  <td>{num(s.price)} ج.م</td>
                  <td>{num(paidOf(s))} ج.م</td>
                  <td className={remaining > 0 ? "mdDanger" : ""}>
                    {remaining > 0 ? `${num(remaining)} ج.م` : "—"}
                  </td>
                  <td>
                    <span className={`badge ${status.cls}`}>
                      {status.label}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default SubscriptionsTab;
