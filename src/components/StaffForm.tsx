import { FormEvent, useState } from "react";
import { toast } from "react-toastify";
import StaffServices from "../services/StaffServices";
import { staffTypeOptions, StaffType } from "../utils/staffUtils";

interface Props {
  onAdded: () => void;
}

const StaffForm = ({ onAdded }: Props) => {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setphone] = useState("");
  const [basicSalary, setBasicSalary] = useState("");
  const [created, setCreated] = useState<{ userName: string; tempPassword: string } | null>(null);
  const [staffType, setStaffType] = useState<StaffType>("Reception");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");

    if (!firstName.trim() || !lastName.trim())
      return setError("اكتب الاسم كامل");
    if (!phone.trim()) return setError("اكتب رقم الهاتف");
    const salary = Number(basicSalary);
    if (basicSalary.trim() === "" || !Number.isFinite(salary) || salary <= 0)
      return setError("اكتب الراتب الأساسي (رقم أكبر من صفر)");

    try {
      setSaving(true);
      const res = await StaffServices.addStaff({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phone.trim(),
        type: staffType,
        basicSalary: salary,
      });
      toast.success(res?.message ?? "تم تسجيل الموظف");
      if (res?.tempPassword)
        setCreated({ userName: res.userName, tempPassword: res.tempPassword });
      setFirstName("");
      setLastName("");
      setphone("");
      setBasicSalary("");
      setStaffType("Reception");
      onAdded();
    } catch (err: any) {
      const data = err?.response?.data;
      setError(
        typeof data === "string" && data
          ? data
          : data?.message ?? "تعذر إضافة الموظف",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="stfCard stfFormCard" onSubmit={handleSubmit} noValidate>
      <h3>موظف جديد</h3>

      <div className="stfField">
        <label htmlFor="stfFirst">الاسم</label>
        <div className="stfTwoCols">
          <input
            id="stfFirst"
            type="text"
            placeholder="الاسم الأول"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
          />
          <input
            type="text"
            placeholder="الاسم الأخير"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
          />
        </div>
      </div>

      <div className="stfField">
        <label htmlFor="stfUser">رقم الهاتف</label>
        <input
          id="stfUser"
          type="text"
          value={phone}
          onChange={(e) => setphone(e.target.value)}
        />
      </div>
      <div className="stfField">
        <label htmlFor="stfSalary">الراتب الأساسي</label>
        <input
          id="stfSalary"
          type="number"
          inputMode="decimal"
          placeholder="مثلاً 5000"
          value={basicSalary}
          min={1}
          onChange={(e) => setBasicSalary(e.target.value)}
        />
      </div>

      <div className="stfField">
        <label htmlFor="stfType">النوع الوظيفي</label>
        <select
          id="stfType"
          value={staffType}
          onChange={(e) => setStaffType(e.target.value as StaffType)}
        >
          {staffTypeOptions.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>

      {created && (
        <div className="stfMsg success" role="status">
          بيانات الدخول: اسم المستخدم <strong dir="ltr">{created.userName}</strong>{" "}
          — كلمة السر المؤقتة <strong dir="ltr">{created.tempPassword}</strong>
          <br />
          (هيُطلب منه يغيّرها أول ما يدخل — احفظها دلوقتي)
        </div>
      )}

      {error && (
        <div className="stfMsg danger" role="alert">
          {error}
        </div>
      )}

      <button type="submit" className="stfPrimaryBtn" disabled={saving}>
        {saving ? "جاري الإضافة..." : "إضافة الموظف"}
      </button>
    </form>
  );
};

export default StaffForm;
