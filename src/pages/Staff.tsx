import { useCallback, useEffect, useState } from "react";
import PageTitle from "../components/PageTitle";
import StaffForm from "../components/StaffForm";
import StaffTable from "../components/StaffTable";
import PermissionsMatrix from "../components/PermissionsMatrix";
import AuditLogTable from "../components/AuditLogTable";
import StaffServices from "../services/StaffServices";
import { StaffRow } from "../utils/staffUtils";
import { hasAccess } from "../utils/Auth";
import "../assets/css/staff.css";

const Staff = () => {
  const [rows, setRows] = useState<StaffRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    StaffServices.getStaff()
      .then(setRows)
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="staffPage">
      <PageTitle
        title="الموظفون والصلاحيات"
        desc="كل العاملين في الجيم حسابهم من نوع Staff، ولكل نوع وظيفي صلاحياته"
      />

      <div className="stfGrid">
        <StaffForm onAdded={load} />
        <StaffTable rows={rows} loading={loading} onChanged={load} />
      </div>

      <PermissionsMatrix />
      {hasAccess("AuditLog") && <AuditLogTable />}
    </div>
  );
};

export default Staff;
