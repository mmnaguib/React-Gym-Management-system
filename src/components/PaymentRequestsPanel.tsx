import { useEffect, useState } from "react";
import PaymentServices, {
  PaymentRequestItem,
} from "../services/PaymentServices";
import { methodLabel, num } from "../utils/Paymentutils";

interface Props {
  onApproved: () => void; // لتحديث جدول المدفوعات بعد الموافقة
}

const formatTime = (iso: string) =>
  new Date(iso).toLocaleString("ar-EG", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });

const PaymentRequestsPanel = ({ onApproved }: Props) => {
  const [requests, setRequests] = useState<PaymentRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState("");

  const load = () => {
    setLoading(true);
    PaymentServices.getPendingRequests()
      .then(setRequests)
      .catch(() => setError("تعذر تحميل طلبات السداد"))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const approve = async (r: PaymentRequestItem) => {
    if (
      !window.confirm(`تأكيد استلام ${num(r.amount)} ج.م من ${r.traineeName}؟`)
    )
      return;
    setError("");
    setBusyId(r.id);
    try {
      await PaymentServices.approveRequest(r.id);
      setRequests((rows) => rows.filter((x) => x.id !== r.id));
      onApproved();
    } catch (err: any) {
      const data = err?.response?.data;
      setError(
        typeof data?.message === "string" && data.message
          ? data.message
          : "تعذر تأكيد الطلب",
      );
    } finally {
      setBusyId(null);
    }
  };

  const reject = async (r: PaymentRequestItem) => {
    if (!window.confirm(`رفض طلب ${r.traineeName}؟`)) return;
    setError("");
    setBusyId(r.id);
    try {
      await PaymentServices.rejectRequest(r.id);
      setRequests((rows) => rows.filter((x) => x.id !== r.id));
    } catch (err) {
      console.error(err);
      setError("تعذر رفض الطلب");
    } finally {
      setBusyId(null);
    }
  };

  if (!loading && requests.length === 0) return null; // مفيش طلبات معلّقة، مفيش داعي نعرض الكارت

  return (
    <div className="payCard requestsCard">
      <h3>طلبات سداد من أولياء الأمور</h3>

      {error && <div className="payMsg danger">{error}</div>}

      {loading ? (
        <p className="payEmpty">جاري التحميل...</p>
      ) : (
        <ul className="requestsList">
          {requests.map((r) => (
            <li key={r.id}>
              <div>
                <div className="payName">{r.traineeName}</div>
                <div className="paySub">
                  {r.planName} — {methodLabel(r.paymentMethod)} —{" "}
                  {formatTime(r.createdAt)}
                  {r.notes && ` — ${r.notes}`}
                </div>
              </div>
              <div className="requestSide">
                <span className="requestAmount">{num(r.amount)} ج.م</span>
                <button
                  type="button"
                  className="approveBtn"
                  disabled={busyId === r.id}
                  onClick={() => approve(r)}
                >
                  تأكيد
                </button>
                <button
                  type="button"
                  className="rejectBtn"
                  disabled={busyId === r.id}
                  onClick={() => reject(r)}
                >
                  رفض
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default PaymentRequestsPanel;
