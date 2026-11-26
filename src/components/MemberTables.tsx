import { Link } from "react-router-dom";
import {
  formatDate,
  MemberStatus,
  num,
  statusMeta,
  TraineeRow,
} from "../utils/TraineeUtils";
import { IPlan } from "../services/Plan";

interface Props {
  rows: TraineeRow[];
  loading: boolean;
  getStatus: (t: TraineeRow) => MemberStatus;
  plans: IPlan[];
}

const MembersTable = ({ rows, loading, getStatus, plans }: Props) => {
  const planName = (id: number) => {
    const plan = plans.find((p) => p.id === id);
    return plan ? plan.name : "—";
  };
  return (
    <div className="memTableWrap">
      <table className="memTable">
        <thead>
          <tr>
            <th>العميل</th>
            <th>التليفون</th>
            <th>الباقة</th>
            <th>ينتهي في</th>
            <th>المتبقي للدفع</th>
            <th>الحالة</th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr>
              <td colSpan={6} className="memEmpty">
                جاري التحميل...
              </td>
            </tr>
          ) : rows?.length === 0 ? (
            <tr>
              <td colSpan={6} className="memEmpty">
                لا يوجد عملاء مطابقين
              </td>
            </tr>
          ) : (
            rows?.map((t) => {
              const status = getStatus(t);
              const remaining =
                t.subscriptions[0].payments[
                  t.subscriptions[0].payments.length - 1
                ].remainingBalance;
              return (
                <tr key={t.id}>
                  <td>
                    <Link className="memCustomer" to={`/trainees/${t.id}`}>
                      <span className="memAvatar">{t.firstName.charAt(0)}</span>
                      <span className="memName">
                        {t.firstName} {t.lastName}
                        {t.isMinor && (
                          <span className="badge info memMinor">قاصر</span>
                        )}
                      </span>
                    </Link>
                  </td>
                  <td className="memPhone">{t.phone || "—"}</td>
                  <td>{planName(t.subscriptions[0].planId)}</td>
                  <td>
                    {t.subscriptions[0].endDate
                      ? formatDate(t.subscriptions[0].endDate)
                      : "—"}
                  </td>
                  <td className={remaining > 0 ? "memDanger" : ""}>
                    {remaining > 0 ? `${num(remaining)} ج.م` : "—"}
                  </td>
                  <td>
                    <span className={`badge ${statusMeta[status].cls}`}>
                      {statusMeta[status].label}
                    </span>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
};

export default MembersTable;
