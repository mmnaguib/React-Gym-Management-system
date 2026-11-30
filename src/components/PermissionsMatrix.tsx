import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import StaffServices from "../services/StaffServices";
import {
  defaultValueFor,
  PermissionEntry,
  permissionCatalog,
  StaffType,
} from "../utils/staffUtils";

const editableTypes: Exclude<StaffType, "Manager">[] = ["Captain", "Reception"];

// key = "StaffType:PermissionKey"
type ValueMap = Record<string, string>;

const makeKey = (staffType: string, permissionKey: string) =>
  `${staffType}:${permissionKey}`;

const PermissionsMatrix = () => {
  const [values, setValues] = useState<ValueMap>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    StaffServices.getPermissions()
      .then((entries) => {
        const map: ValueMap = {};
        editableTypes.forEach((t) => {
          permissionCatalog.forEach((def) => {
            map[makeKey(t, def.key)] = defaultValueFor(def);
          });
        });
        entries.forEach((e) => {
          map[makeKey(e.staffType, e.permissionKey)] = e.value;
        });
        setValues(map);
      })
      .catch((err) => {
        console.error(err);
        setError("تعذر تحميل الصلاحيات");
      })
      .finally(() => setLoading(false));
  }, []);

  const setValue = (staffType: StaffType, key: string, value: string) => {
    setValues((m) => ({ ...m, [makeKey(staffType, key)]: value }));
    setDirty(true);
    setSaved(false);
  };

  const handleSave = async () => {
    setError("");
    const items: PermissionEntry[] = [];
    editableTypes.forEach((t) => {
      permissionCatalog.forEach((def) => {
        items.push({
          staffType: t,
          permissionKey: def.key,
          value: values[makeKey(t, def.key)],
        });
      });
    });

    try {
      setSaving(true);
      const res = await StaffServices.updatePermissions(items);
      if (res?.message) toast.info(res.message);
      setDirty(false);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err: any) {
      const data = err?.response?.data;
      setError(typeof data === "string" && data ? data : data?.message ?? "تعذر حفظ الصلاحيات");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="stfCard">جاري التحميل...</div>;

  return (
    <div className="stfCard">
      <div className="stfSectionHead">
        <div>
          <h3>صلاحيات الأنواع الوظيفية</h3>
          <p className="stfHint">
            المدير يعدّل الصلاحيات، وصلاحيات المدير نفسه ثابتة. التعديل بيتطبق على
            الموظف من أول ما يسجّل دخول تاني.
          </p>
        </div>
        <div className="stfSaveRow">
          <button
            type="button"
            className="stfPrimaryBtn"
            disabled={!dirty || saving}
            onClick={handleSave}
          >
            {saving ? "جاري الحفظ..." : "حفظ الصلاحيات"}
          </button>
          {saved && <span className="stfSavedTag">تم الحفظ</span>}
        </div>
      </div>

      {error && (
        <div className="stfMsg danger" role="alert">
          {error}
        </div>
      )}

      <div className="stfTableWrap">
        <table className="stfTable permTable">
          <thead>
            <tr>
              <th>الصفحة / الصلاحية</th>
              <th>مدير</th>
              <th>كابتن</th>
              <th>استقبال</th>
            </tr>
          </thead>
          <tbody>
            {permissionCatalog.map((def) => (
              <tr key={def.key}>
                <td className="stfName">{def.label}</td>
                <td>
                  <span className="badge success">نعم</span>
                </td>
                {editableTypes.map((t) => {
                  const current = values[makeKey(t, def.key)];
                  return (
                    <td key={t}>
                      {def.kind === "boolean" ? (
                        <input
                          type="checkbox"
                          className="permCheckbox"
                          checked={current === "Allowed"}
                          onChange={(e) =>
                            setValue(
                              t,
                              def.key,
                              e.target.checked ? "Allowed" : "Denied",
                            )
                          }
                        />
                      ) : (
                        <select
                          className="permSelect"
                          value={current}
                          onChange={(e) => setValue(t, def.key, e.target.value)}
                        >
                          {def.options!.map((o) => (
                            <option key={o.value} value={o.value}>
                              {o.label}
                            </option>
                          ))}
                        </select>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default PermissionsMatrix;
