import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
import PageTitle from "../components/PageTitle";
import MembersTable from "../components/MemberTables";
import TraineeServices from "../services/TraineeServices";
import PlanServices, { IPlan } from "../services/Plan";
import { useSettings } from "../context/SettingsContext";
import { getStatus, PAGE_SIZE, TraineeRow } from "../utils/TraineeUtils";
import "../assets/css/trainee.css";
import ImportTraineesModal from "../components/ExportDataFromExcel";

const Members = () => {
  const { settings } = useSettings();
  const reminderDays = settings.subscriptionReminderDays || 7;

  const [plans, setPlans] = useState<IPlan[]>([]);
  const [search, setSearch] = useState("");
  const [planId, setPlanId] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  const [rows, setRows] = useState<TraineeRow[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const searchBox = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [debouncedSearch, setDebouncedSearch] = useState("");

  useEffect(() => {
    if (searchBox.current) clearTimeout(searchBox.current);
    searchBox.current = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 350);
    return () => {
      if (searchBox.current) clearTimeout(searchBox.current);
    };
  }, [search]);

  useEffect(() => {
    PlanServices.getPlans(true)
      .then(setPlans)
      .catch(() => setPlans([]));
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    TraineeServices.getTrainees({
      search: debouncedSearch || undefined,
      planId: planId || undefined,
      status: status || undefined,
      page,
      pageSize: PAGE_SIZE,
    })
      .then((res) => {
        if (!active) return;
        setRows(res);
        setTotal(res.total);
      })
      .catch((err) => {
        if (!active) return;
        console.error(err);
        setError("تعذر تحميل العملاء");
      })
      .finally(() => active && setLoading(false));

    return () => {
      active = false;
    };
  }, [debouncedSearch, planId, status, page, reloadKey]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const pageNumbers = () => {
    const pages: number[] = [];
    const start = Math.max(1, Math.min(page - 1, totalPages - 2));
    const end = Math.min(totalPages, start + 2);
    for (let i = start; i <= end; i++) pages.push(i);
    return pages;
  };

  return (
    <div className="membersPage">
      <div className="memHeader">
        <PageTitle title="العملاء" desc="" />
        <div style={{ display: "flex", gap: "4px" }}>
          <Link className="memPrimaryBtn" to="/trainees/new">
            <Plus size={16} />
            عميل جديد
          </Link>
          <ImportTraineesModal
            onSuccess={() => {
              // نحدّث القايمة والباقات (الاستيراد ممكن يعمل باقات جديدة)
              setReloadKey((k) => k + 1);
              PlanServices.getPlans(true)
                .then(setPlans)
                .catch(() => undefined);
            }}
          />
        </div>
      </div>

      <div className="memCard">
        <div className="memFilters">
          <div className="memField memSearch">
            <label htmlFor="memSearch">بحث</label>
            <input
              id="memSearch"
              type="text"
              placeholder="الاسم أو التليفون أو رقم الكارت"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="memField">
            <label htmlFor="memStatus">حالة الاشتراك</label>
            <select
              id="memStatus"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
            >
              <option value="">الكل</option>
              <option value="active">ساري</option>
              <option value="soon">ينتهي قريبًا</option>
              <option value="expired">منتهي</option>
              <option value="suspended">موقوف</option>
            </select>
          </div>
          <div className="memField">
            <label htmlFor="memPlan">الباقة</label>
            <select
              id="memPlan"
              value={planId}
              onChange={(e) => {
                setPlanId(e.target.value);
                setPage(1);
              }}
            >
              <option value="">كل الباقات</option>
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error && <div className="memAlert">{error}</div>}

        <MembersTable
          rows={rows}
          loading={loading}
          getStatus={(t) => getStatus(t, reminderDays)}
          plans={plans}
        />

        <div className="memFooter">
          <div className="memPagination">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              السابق
            </button>
            {pageNumbers().map((p) => (
              <button
                key={p}
                type="button"
                className={p === page ? "active" : ""}
                onClick={() => setPage(p)}
              >
                {p.toLocaleString("ar-EG")}
              </button>
            ))}
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              التالي
            </button>
          </div>
          {/* <span className='memCount'>
            عرض {from.toLocaleString('ar-EG')}–{to.toLocaleString('ar-EG')} من{' '}
            {countText(total, MEMBERS)}
          </span> */}
        </div>
      </div>
    </div>
  );
};

export default Members;
