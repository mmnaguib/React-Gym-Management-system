import { ShieldOff } from "lucide-react";

// بتظهر لموظف كل صلاحياته Denied (مفيش ولا صفحة مسموحة له)
const NoAccess = () => (
  <div className="noAccess">
    <ShieldOff size={40} />
    <h2>لا توجد صفحات متاحة لحسابك</h2>
    <p>تواصل مع مدير الجيم لتعديل صلاحيات نوعك الوظيفي.</p>
  </div>
);

export default NoAccess;
