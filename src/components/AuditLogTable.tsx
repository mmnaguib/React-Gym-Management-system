import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import StaffServices from "../services/StaffServices";
import { AuditLogRow, formatTime } from "../utils/staffUtils";

const AuditLogTable = () => {
  const [rows, setRows] = useState<AuditLogRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    StaffServices.getAuditLogs(20)
      .then(setRows)
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="stfCard">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h3>آخر العمليات</h3>
        <Link to="/audit-log">عرض السجل كامل ←</Link>
      </div>
      <div className="stfTableWrap">
        <table className="stfTable">
          <thead>
            <tr>
              <th>الوقت</th>
              <th>الموظف</th>
              <th>العملية</th>
              <th>التفاصيل</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={4} className="stfEmpty">
                  جاري التحميل...
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={4} className="stfEmpty">
                  لا توجد عمليات مسجّلة
                </td>
              </tr>
            ) : (
              rows.map((r) => (
                <tr key={r.id}>
                  <td>{formatTime(r.time)}</td>
                  <td className="stfName">{r.staffName}</td>
                  <td>{r.action}</td>
                  <td>{r.details || "—"}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AuditLogTable;
