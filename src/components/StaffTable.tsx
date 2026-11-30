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

  const editSalary = async (s: StaffRow) => {
    const input = window.prompt(
      `الراتب الأساسي لـ ${s.firstName} ${s.lastName}`,
      String(s.basicSalary ?? 0),
    );
    if (input === null) return;
    const value = Number(input.trim());
    if (!Number.isFinite(value) || value < 0) {
      setError("اكتب رقم صحيح للراتب");
      return;
    }
    setError("");
    setBusyId(s.id);
    try {
      const res = await StaffServices.updateStaff(s.id, { basicSalary: value });
      toast.success(res?.message ?? "تم حفظ الراتب");
      onChanged();
    } catch (err: any) {
      console.error(err);
      setError(err?.response?.data?.message ?? "تعذر تعديل الراتب");
    } finally {
      setBusyId(null);
    }
  };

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

  return (
    <div className="stfCard stfTableCard">
      <h3>الموظفون</h3>

      {error && (
        <div className="stfMsg danger" role="alert">
          {error}
        </div>
      )}

      <div className="stfTableWrap">
        <table className="stfTable">
          <thead>
            <tr>
              <th>الاسم</th>
              <th>اسم المستخدم</th>
              <th>الراتب</th>
              <th>النوع الوظيفي</th>
              <th>الحالة</th>
              <th>إجراءات</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="stfEmpty">
                  جاري التحميل...
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="stfEmpty">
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
                  <td className={`stfUserName ${!s.basicSalary ? "danger" : ""}`}>
                    {s.basicSalary
                      ? `${Number(s.basicSalary).toLocaleString("ar-EG")} ج.م`
                      : "غير محدد"}
                  </td>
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
                        className="stfLinkBtn"
                        disabled={busyId === s.id}
                        onClick={() => editSalary(s)}
                      >
                        تعديل الراتب
                      </button>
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
