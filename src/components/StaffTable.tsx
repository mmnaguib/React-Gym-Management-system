import { useState } from "react";
import StaffServices from "../services/StaffServices";
import { staffTypeMeta, StaffRow } from "../utils/staffUtils";
import { toast } from "react-toastify";

interface Props {
  rows: StaffRow[];
  loading: boolean;
  onChanged: () => void;
}

const StaffTable = ({ rows, loading, onChanged }: Props) => {
  const [busyId, setBusyId] = useState<number | null>(null);
  const [newPassword, setNewPassword] = useState<{
    id: number;
    value: string;
  } | null>(null);
  const [error, setError] = useState("");

  const toggleActive = async (s: StaffRow) => {
    setError("");
    setBusyId(s.id);
    try {
      const res = await StaffServices.setActive(s.id);
      toast.success(res.message);
      onChanged();
    } catch (err) {
      console.error(err);
      setError("تعذر تغيير حالة الموظف");
    } finally {
      setBusyId(null);
    }
  };

  const resetPassword = async (s: StaffRow) => {
    setError("");
    setBusyId(s.id);
    try {
      const res = await StaffServices.resetPassword(s.id);
      setNewPassword({ id: s.id, value: res.newPassword });
    } catch (err) {
      console.error(err);
      setError("تعذر إنشاء كلمة سر جديدة");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="stfCard stfTableCard">
      <h3>الموظفون</h3>

      {error && (
        <div className="stfMsg danger" role="alert">
          {error}
        </div>
      )}

      {newPassword && (
        <div className="stfMsg success" role="status">
          كلمة السر الجديدة: <code>{newPassword.value}</code> — سلّمها للموظف
          الآن
          <button
            type="button"
            className="stfCloseMsg"
            onClick={() => setNewPassword(null)}
          >
            إغلاق
          </button>
        </div>
      )}

      <div className="stfTableWrap">
        <table className="stfTable">
          <thead>
            <tr>
              <th>الاسم</th>
              <th>اسم المستخدم</th>
              <th>النوع الوظيفي</th>
              <th>الحالة</th>
              <th>إجراءات</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="stfEmpty">
                  جاري التحميل...
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="stfEmpty">
                  لا يوجد موظفون
                </td>
              </tr>
            ) : (
              rows.map((s) => (
                <tr key={s.id}>
                  <td className="stfName">
                    {s.firstName} {s.lastName}
                  </td>
                  <td className="stfUserName">{s.phone}</td>
                  <td>
                    <span className={`badge ${staffTypeMeta[s.type]?.cls}`}>
                      {staffTypeMeta[s.type]?.label}
                    </span>
                  </td>
                  <td>
                    <span
                      className={`badge ${s.isActive ? "success" : "muted"}`}
                    >
                      {s.isActive ? "نشط" : "موقوف"}
                    </span>
                  </td>
                  <td>
                    <div className="stfRowActions">
                      <button
                        type="button"
                        className={`stfLinkBtn ${s.isActive ? "danger" : ""}`}
                        disabled={busyId === s.id}
                        onClick={() => toggleActive(s)}
                      >
                        {s.isActive ? "إيقاف" : "تفعيل"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default StaffTable;
