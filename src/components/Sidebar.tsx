import { useEffect, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  Home,
  Check,
  Users,
  UserPlus,
  AlignJustify,
  CreditCard,
  BarChart3,
  Dumbbell,
  UserCog,
  Settings2,
  LogOut,
  LucideIcon,
  CalendarClock,
  Receipt,
  Globe,
  PoundSterling,
  Wallet,
  UserX,
  BadgePercent,
  History,
  Package,
  Contact,
} from "lucide-react";
import { useSettings } from "../context/SettingsContext";
import {
  useCurrentUser,
  hasAccess,
  getPermission,
  logout,
} from "../utils/Auth";

import { API_ORIGIN } from "../config";
import ThemeToggle from "./ThemeToggle";

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  // اسم الموديول زي PermissionModules في الباك إند
  module: string;
  // لو اللينك محتاج منطق خاص يحدد امتى يبقى active
  isActive?: (pathname: string) => boolean;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const groups: NavGroup[] = [
  {
    title: "الرئيسية",
    items: [
      {
        to: "/dashboard",
        label: "لوحة التحكم",
        icon: Home,
        module: "Dashboard",
      },
    ],
  },
  {
    title: "العملاء",
    items: [
      { to: "/attendance", label: "الحضور", icon: Check, module: "Attendance" },
      {
        to: "/trainees",
        label: "العملاء",
        icon: Users,
        module: "Trainees",
        isActive: (p) =>
          p === "/trainees" ||
          (p.startsWith("/trainees/") && p !== "/trainees/new"),
      },
      {
        to: "/trainees/new",
        label: "تسجيل عميل جديد",
        icon: UserPlus,
        module: "NewTrainee",
      },
      {
        to: "/leads",
        label: "العملاء المحتملين",
        icon: Contact,
        module: "Leads",
      },
      {
        to: "/renewals",
        label: "التجديدات",
        icon: CalendarClock,
        module: "Plans",
      },
      {
        to: "/follow-ups",
        label: "متابعة الغياب",
        icon: UserX,
        module: "FollowUps",
      },
    ],
  },
  {
    title: "المالية",
    items: [
      {
        to: "/plans",
        label: "الباقات والاشتراكات",
        icon: AlignJustify,
        module: "Plans",
      },
      {
        to: "/payments",
        label: "المدفوعات",
        icon: CreditCard,
        module: "Payments",
      },
      {
        to: "/shifts",
        label: "الورديات والخزنة",
        icon: Wallet,
        module: "Shifts",
      },
      {
        to: "/offers",
        label: "العروض",
        icon: BadgePercent,
        module: "Offers",
      },
      {
        to: "/expenses",
        label: "المصروفات",
        icon: Receipt,
        module: "Expenses",
      },
      { to: "/reports", label: "التقارير", icon: BarChart3, module: "Reports" },
    ],
  },
  {
    title: "التدريب",
    items: [
      {
        to: "/captain",
        label: "خطط التدريب والتغذية",
        icon: Dumbbell,
        module: "TrainingPlans",
        isActive: (p) =>
          p === "/captain" ||
          (p.startsWith("/captain/") &&
            p !== "/captain/templates" &&
            p !== "/captain/exercises"),
      },
      {
        to: "/captain/exercises",
        label: "مكتبة التمارين",
        icon: Dumbbell,
        module: "ExerciseLibrary",
      },
      {
        to: "/captain/templates",
        label: "قوالب جاهزة",
        icon: Dumbbell,
        module: "TrainingPlans",
      },
      {
        to: "/machines",
        label: "الأجهزة",
        icon: Dumbbell,
        module: "Machines",
      },
    ],
  },
  {
    title: "الإدارة",
    items: [
      {
        to: "/staff",
        label: "الموظفين والصلاحيات",
        icon: UserCog,
        module: "StaffPermissions",
      },
      {
        to: "/salaries",
        label: "الرواتب",
        icon: PoundSterling,
        module: "Salaries",
      },
      {
        to: "/products",
        label: "المنتجات",
        icon: Package,
        module: "Products",
      },
      {
        to: "/audit-log",
        label: "سجل العمليات",
        icon: History,
        module: "AuditLog",
      },
      {
        to: "/settings",
        label: "الإعدادات",
        icon: Settings2,
        module: "Settings",
      },
    ],
  },
];

// علامة صغيرة جنب اللينك لو الصلاحية مش كاملة
const limitedLabels: Record<string, string> = {
  ViewOnly: "عرض فقط",
  ViewRenew: "عرض وتجديد",
  OwnOnly: "الخاص بي",
};

const Sidebar = ({ open = false }: { open?: boolean }) => {
  const { settings, loading } = useSettings();
  const user = useCurrentUser();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const logoPath = (settings.logoUrl || "").replace(/^\/+/, "");
  const logoSrc = logoPath ? `${API_ORIGIN}/${logoPath}` : "";
  const gymName = loading ? "" : settings.gymName || "اسم الجيم";

  const [logoFailed, setLogoFailed] = useState(false);
  useEffect(() => setLogoFailed(false), [logoSrc]);

  // نفلتر الروابط حسب صلاحيات نوع الموظف الحالي (مخزنة جوه التوكن)
  // ونشيل أي مجموعة مفضيتش فيها روابط
  const visibleGroups = groups
    .map((g) => ({ ...g, items: g.items.filter((i) => hasAccess(i.module)) }))
    .filter((g) => g.items.length > 0);

  const handleLogout = () => {
    logout();
    navigate("/", { replace: true });
  };

  return (
    <aside className={`sidebar ${open ? "open" : ""}`}>
      <div className="sidebarName">
        {logoSrc && !logoFailed ? (
          <img
            className="sidebarLogo"
            src={logoSrc}
            alt={gymName}
            onError={() => setLogoFailed(true)}
          />
        ) : (
          <div className="sidebarLogo placeholder" aria-hidden="true">
            {gymName.trim().charAt(0) || "G"}
          </div>
        )}
        <h2>{gymName}</h2>
      </div>

      <nav className="sidebarLinks">
        {visibleGroups.length === 0 && (
          <p className="sidebarEmpty">لا توجد صفحات متاحة لحسابك</p>
        )}

        {visibleGroups.map((group) => (
          <div className="sidebarGroup" key={group.title}>
            <div className="sidebarGroupTitle">{group.title}</div>
            {group.items.map(({ to, label, icon: Icon, module, isActive }) => {
              const limited = limitedLabels[getPermission(module) ?? ""];
              return (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive: routerActive }) =>
                    (isActive ? isActive(pathname) : routerActive)
                      ? "active"
                      : ""
                  }
                >
                  <Icon size={20} />
                  <span>{label}</span>
                  {limited && <span className="navTag">{limited}</span>}
                </NavLink>
              );
            })}
          </div>
        ))}

        {/* لينك الصفحة العامة عشان الموظفين يفتحوها ويشاركوها */}
        <div className="sidebarGroup">
          <a href="/gym" target="_blank" rel="noreferrer">
            <Globe size={20} />
            <span>صفحة الجيم العامة</span>
          </a>
        </div>
      </nav>

      {user && (
        <div className="sidebarUser">
          <div className="avatar">{user.name.trim().charAt(0)}</div>
          <div className="userInfo">
            <div className="userName">{user.name}</div>
            {user.role && <div className="userRole">{user.role}</div>}
          </div>
          <ThemeToggle />
          <button
            type="button"
            className="logoutBtn"
            title="تسجيل الخروج"
            aria-label="تسجيل الخروج"
            onClick={handleLogout}
          >
            <LogOut size={18} />
          </button>
        </div>
      )}
    </aside>
  );
};

export default Sidebar;
