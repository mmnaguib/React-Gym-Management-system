import React, { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import SubscrioptionServices from "../services/Subscrioption";
import PlanServices from "../services/Plan";
import TraineeServices from "../services/TraineeServices";
import FreezePanel from "./FreezePanel";
import ChangePlanModal from "./ChangePlanModal";
import { canEdit } from "../utils/Auth";
import { X } from "lucide-react";
import "../assets/css/captain.css";

interface ISubscriptionRow {
  id: number;
  traineeId: number;
  planId: number;
  startDate: string;
  endDate: string;
  totalSessions: number | null;
  usedSessions: number;
  frozen: boolean; // متجمد النهاردة
  freezeUpcoming?: boolean; // فيه تجميد هيبدأ قريب
  frozenUntil?: string | null;
  planName?: string; // أضفناهم هنا عشان التايستكريبت
  traineeName?: string;
  remainingSessions: number;
}

type Status = "active" | "soon" | "expired" | "frozen";

const n = (v: number) => v.toLocaleString("ar-EG");
const iso = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
};

const getStatus = (r: ISubscriptionRow): Status => {
  if (r.frozen) return "frozen";
  const today = iso(0);
  const exhausted =
    r.totalSessions !== null && r.usedSessions >= r.totalSessions;
  if (r.endDate < today || exhausted) return "expired";
  if (r.endDate <= iso(7)) return "soon";
  return "active";
};

const STATUS_TEXT: Record<Status, string> = {
  active: "ساري",
  soon: "ينتهي قريبًا",
  expired: "منتهي",
  frozen: "مجمّد",
};
const STATUS_CLASS: Record<Status, string> = {
  active: "badge badge-ok",
  soon: "badge badge-warn",
  expired: "badge badge-bad",
  frozen: "badge badge-info",
};
const FILTERS: { id: "all" | Status; label: string }[] = [
  { id: "all", label: "الكل" },
  { id: "active", label: "ساري" },
  { id: "soon", label: "ينتهي قريبًا" },
  { id: "expired", label: "منتهي" },
  { id: "frozen", label: "مجمّد" },
];

const SubscriptionsTable = () => {
  const [filter, setFilter] = useState<"all" | Status>("all");
  const [enrichedSubs, setEnrichedSubs] = useState<ISubscriptionRow[]>([]); // بنستخدم دي بس
  const fetchData = async () => {
    try {
      // 1. جلب كل البيانات مرة واحدة
      const [subsRes, plansRes, traineesRes] = await Promise.all([
        SubscrioptionServices.getSubscribtions(),
        PlanServices.getPlans(true),
        TraineeServices.getTrainees(),
      ]);

      // 2. ربط كل اشتراك باسم الخطة واسم المتدرب الخاص بيه
      const combinedData = subsRes.map((sub: any) => {
        const currentPlan = plansRes.find((p: any) => p.id === sub.planId);
        const currentTrainee = traineesRes.find(
          (t: any) => t.id === sub.traineeId,
        );

        return {
          ...sub,
          // الـ API بقى بيرجّع الأسماء، والدمج القديم احتياطي
          planName:
            sub.planName ?? (currentPlan ? currentPlan.name : "خطة غير معروفة"),
          traineeName:
            sub.traineeName ??
            (currentTrainee
              ? `${currentTrainee.firstName} ${currentTrainee.lastName}`
              : "متدرب غير معروف"),
        };
      });

      // 3. تخزين النتيجة النهائية
      setEnrichedSubs(combinedData);
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };
  useEffect(() => {
    fetchData();
  }, []);

  // فلترة وتجهيز الصفوف للعرض (تأكدنا من إضافة فلتر للـ status لو مش محتاج تظهره كله)
  const rows = useMemo(() => {
    const mapped = enrichedSubs.map((r) => ({ ...r, status: getStatus(r) }));
    if (filter === "all") return mapped;
    return mapped.filter((r) => r.status === filter);
  }, [enrichedSubs, filter]);

  // مودال التجميد (نفس اللوحة اللي في صفحة العضو)
  const [freezeFor, setFreezeFor] = useState<ISubscriptionRow | null>(null);
  const [changeFor, setChangeFor] = useState<ISubscriptionRow | null>(null);
  const canChangePlan = canEdit("Plans");
  const rewenPlan = async (id: number) => {
    const confirmRenew = window.confirm("هل أنت متأكد من تجديد الاشتراك؟");
    if (confirmRenew) {
      const res = await SubscrioptionServices.renew(id);
      toast.success(res.message);
      await fetchData();
    }
  };
  return (
    <section className="subs-card">
      <div className="subs-head">
        <h2>اشتراكات العملاء</h2>
        <div className="chips">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              className={filter === f.id ? "chip chip-on" : "chip"}
              onClick={() => setFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>العميل</th>
              <th>الباقة</th>
              <th>من</th>
              <th>إلى</th>
              <th>الحصص المتبقية</th>
              <th>الحالة</th>
              <th>إجراءات</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="strong">{r.traineeName}</td>
                <td>{r.planName}</td>
                <td>{r.startDate}</td>
                <td>{r.endDate}</td>
                <td>
                  {r.totalSessions === null
                    ? "غير محدودة"
                    : `${r.remainingSessions} من ${n(r.totalSessions)}`}
                </td>
                <td>
                  <span className={STATUS_CLASS[r.status]}>
                    {STATUS_TEXT[r.status]}
                  </span>
                  {r.frozenUntil && (
                    <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 4 }}>
                      {r.frozen ? "لحد" : "تجميد قادم لحد"}{" "}
                      {new Date(r.frozenUntil).toLocaleDateString("ar-EG", {
                        day: "numeric",
                        month: "short",
                      })}
                    </div>
                  )}
                </td>
                <td>
                  <div className="row-actions">
                    {new Date(r.endDate) < new Date() && (
                      <button
                        type="button"
                        className="btn-sm btn-sm-primary"
                        onClick={() => rewenPlan(r.id)}
                      >
                        تجديد
                      </button>
                    )}
                    {r.status !== "expired" && canChangePlan && (
                      <button
                        type="button"
                        className="btn-sm"
                        onClick={() => setChangeFor(r)}
                      >
                        تغيير الباقة
                      </button>
                    )}
                    {r.status !== "expired" && (
                      <button
                        type="button"
                        className="btn-sm"
                        onClick={() => setFreezeFor(r)}
                      >
                        {r.frozen || r.freezeUpcoming ? "إدارة التجميد" : "تجميد"}
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="plans-empty">
                  لا توجد اشتراكات في هذه الحالة.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {changeFor && (
        <ChangePlanModal
          subscriptionId={changeFor.id}
          currentPlanId={changeFor.planId}
          title={`${changeFor.traineeName} · الباقة الحالية: ${changeFor.planName}`}
          onClose={() => setChangeFor(null)}
          onDone={fetchData}
        />
      )}

      {freezeFor && (
        <div className="capModalOverlay" onClick={() => setFreezeFor(null)}>
          <div
            className="capModal"
            style={{ width: 620, maxWidth: "calc(100vw - 24px)" }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="capModalHeader">
              <h3>
                تجميد اشتراك {freezeFor.traineeName} — {freezeFor.planName}
              </h3>
              <button
                type="button"
                onClick={() => setFreezeFor(null)}
                aria-label="إغلاق"
              >
                <X size={18} />
              </button>
            </div>
            <FreezePanel subscriptionId={freezeFor.id} onChanged={fetchData} />
          </div>
        </div>
      )}
    </section>
  );
};

export default SubscriptionsTable;
