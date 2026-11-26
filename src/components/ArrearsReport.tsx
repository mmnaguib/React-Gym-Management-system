import { useEffect, useState } from "react";
import PaymentServices from "../services/PaymentServices";
import ArrearsList from "./ArrearsList";
import { ArrearDto, num } from "../utils/Paymentutils";

const ArrearsReport = () => {
  const [arrears, setArrears] = useState<ArrearDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    PaymentServices.getArrears()
      .then(setArrears)
      .catch(() => setError("تعذر تحميل المتأخرات"))
      .finally(() => setLoading(false));
  }, []);

  const total = arrears.reduce((sum, a) => sum + a.remaining, 0);

  if (loading) return <div className="repCard">جاري التحميل...</div>;

  return (
    <>
      <p className="repHint">
        هذا التقرير يعرض الوضع الحالي للمتأخرات، بغض النظر عن الفترة المختارة
        أعلاه.
      </p>
      <div className="repCard">
        <span className="repLabel">إجمالي المتأخرات</span>
        <div className="repValue danger">{num(total)} ج.م</div>
      </div>
      {error && <div className="repAlert">{error}</div>}
      <ArrearsList arrears={arrears} />
    </>
  );
};

export default ArrearsReport;
