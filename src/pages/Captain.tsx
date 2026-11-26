import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { MessageCircle, Plus, X } from "lucide-react";
import CaptainServices from "../services/CaptainServices";
import {
  AssignedTrainee,
  UnassignedTrainee,
  formatRelativeDate,
  isExpiringSoon,
  planStatusLabel,
} from "../utils/CaptainUnit";
import "../assets/css/captain.css";
import ChatServices from "../services/ChatServices";
import ChatDrawer from "../components/ChatDrawer";
import { badgeCount } from "../utils/ChatUtils";

type PlanFilter = "all" | "none" | "expiring" | "active";

const Captain = () => {
  const navigate = useNavigate();
  const [trainees, setTrainees] = useState<AssignedTrainee[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<PlanFilter>("all");

  const [showAddModal, setShowAddModal] = useState(false);
  const [unassigned, setUnassigned] = useState<UnassignedTrainee[]>([]);
  const [modalSearch, setModalSearch] = useState("");
  const [adding, setAdding] = useState<number | null>(null);

  // ===== الشات =====
  // عدد الرسائل الجديدة لكل متدرب (traineeId → count)
  const [unreadByTrainee, setUnreadByTrainee] = useState<Record<number, number>>({});
  const [chat, setChat] = useState<{ id: number; name: string } | null>(null);
  const [openingChatFor, setOpeningChatFor] = useState<number | null>(null);

  const loadUnread = useCallback(() => {
    ChatServices.getConversations("CaptainTrainee")
      .then((list) => {
        const map: Record<number, number> = {};
        list.forEach((c) => {
          if (c.traineeId) map[c.traineeId] = (map[c.traineeId] ?? 0) + c.unreadCount;
        });
        setUnreadByTrainee(map);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadUnread();
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") loadUnread();
    }, 15000);
    return () => clearInterval(interval);
  }, [loadUnread]);

  const openChat = async (t: AssignedTrainee) => {
    setOpeningChatFor(t.id);
    try {
      const c = await ChatServices.getOrCreateWithTrainee(t.id);
      setChat({ id: c.id, name: c.otherName || `${t.firstName} ${t.lastName}` });
      setUnreadByTrainee((prev) => ({ ...prev, [t.id]: 0 }));
    } catch {
      toast.error("تعذر فتح الشات");
    } finally {
      setOpeningChatFor(null);
    }
  };

  const closeChat = useCallback(() => {
    setChat(null);
    loadUnread();
  }, [loadUnread]);

  const totalUnread = Object.values(unreadByTrainee).reduce((a, b) => a + b, 0);

  const loadTrainees = () => {
    setLoading(true);
    CaptainServices.getMyTrainees()
      .then(setTrainees)
      .catch(() => toast.error("تعذر تحميل المتدربين"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadTrainees();
  }, []);

  const openAddModal = () => {
    setShowAddModal(true);
    CaptainServices.getUnassignedTrainees()
      .then(setUnassigned)
      .catch(() => toast.error("تعذر تحميل المتدربين المتاحين"));
  };

  const handleAssign = async (traineeId: number) => {
    setAdding(traineeId);
    try {
      await CaptainServices.assignTrainee(traineeId);
      toast("تمت إضافة المتدرب");
      setUnassigned((prev) => prev.filter((t) => t.id !== traineeId));
      loadTrainees();
    } catch {
      toast.error("تعذر إضافة المتدرب");
    } finally {
      setAdding(null);
    }
  };

  const stats = useMemo(
    () => ({
      total: trainees.length,
      noPlan: trainees.filter((t) => !t.trainingPlan).length,
      expiring: trainees.filter((t) => isExpiringSoon(t.trainingPlan)).length,
    }),
    [trainees],
  );

  const filteredTrainees = useMemo(() => {
    return trainees.filter((t) => {
      const matchesSearch = `${t.firstName} ${t.lastName}`
        .toLowerCase()
        .includes(search.toLowerCase());
      if (!matchesSearch) return false;
      if (filter === "none") return !t.trainingPlan;
      if (filter === "expiring") return isExpiringSoon(t.trainingPlan);
      if (filter === "active")
        return (
          t.trainingPlan?.status === "Published" &&
          !isExpiringSoon(t.trainingPlan)
        );
      return true;
    });
  }, [trainees, search, filter]);

  const filteredUnassigned = unassigned.filter((t) =>
    `${t.firstName} ${t.lastName} ${t.phone}`
      .toLowerCase()
      .includes(modalSearch.toLowerCase()),
  );

  return (
    <div className="capPage">
      <div className="capHeader">
        <div>
          <h1 className="capTitle">متدربيني</h1>
          <p className="capSub">
            المتدربون المسندون إليك وحالة خططهم
            {totalUnread > 0 && (
              <span className="chatTypeTag trainee" style={{ marginInlineStart: 10 }}>
                {badgeCount(totalUnread)} رسالة جديدة
              </span>
            )}
          </p>
        </div>
        <button type="button" className="capAddBtn" onClick={openAddModal}>
          <Plus size={18} />
          إضافة متدرب
        </button>
      </div>

      <div className="capStatsRow">
        <div className="capStatCard">
          <span className="capStatLabel">عدد المتدربين</span>
          <span className="capStatNum">{stats.total}</span>
        </div>
        <div className="capStatCard">
          <span className="capStatLabel">خطط تنتهي خلال أسبوع</span>
          <span className="capStatNum warn">{stats.expiring}</span>
        </div>
        <div className="capStatCard">
          <span className="capStatLabel">متدربون بدون خطة</span>
          <span className="capStatNum danger">{stats.noPlan}</span>
        </div>
      </div>

      <div className="capFiltersRow">
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value as PlanFilter)}
        >
          <option value="all">الكل</option>
          <option value="active">خطة سارية</option>
          <option value="expiring">تنتهي قريبًا</option>
          <option value="none">بدون خطة</option>
        </select>
        <input
          type="text"
          placeholder="اسم المتدرب"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <p className="capEmpty">جاري التحميل...</p>
      ) : trainees.length === 0 ? (
        <div className="capEmptyCard">
          <p>مفيش متدربين عندك دلوقتي.</p>
          <button type="button" className="capAddBtn" onClick={openAddModal}>
            <Plus size={18} />
            إضافة متدرب
          </button>
        </div>
      ) : (
        <div className="capTableWrap">
          <table className="capTable">
            <thead>
              <tr>
                <th>المتدرب</th>
                <th>الهدف</th>
                <th>خطة التدريب</th>
                <th>خطة التغذية</th>
                <th>آخر حضور</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filteredTrainees.map((t) => {
                const trainingStatus = planStatusLabel(t.trainingPlan);
                const nutritionStatus = planStatusLabel(t.nutritionPlan);
                return (
                  <tr key={t.id}>
                    <td className="capTableName">
                      {t.firstName} {t.lastName}
                    </td>
                    <td className="capTableMuted">{t.goal ?? "—"}</td>
                    <td>
                      <span className={`capPill ${trainingStatus.tone}`}>
                        {trainingStatus.text}
                      </span>
                    </td>
                    <td>
                      <span className={`capPill ${nutritionStatus.tone}`}>
                        {nutritionStatus.text}
                      </span>
                    </td>
                    <td className="capTableMuted">
                      {formatRelativeDate(t.lastAttendance)}
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
                        <button
                          type="button"
                          className={`chatOpenBtn ${unreadByTrainee[t.id] ? "hasUnread" : ""}`}
                          disabled={openingChatFor === t.id}
                          onClick={() => openChat(t)}
                          aria-label={`شات مع ${t.firstName}`}
                        >
                          <MessageCircle size={16} />
                          شات
                          {!!unreadByTrainee[t.id] && (
                            <span className="chatUnreadBadge">
                              {badgeCount(unreadByTrainee[t.id])}
                            </span>
                          )}
                        </button>
                        <button
                          type="button"
                          className="capOpenBtn"
                          onClick={() => navigate(`/captain/trainees/${t.id}`)}
                        >
                          فتح الخطة
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ChatDrawer
        open={!!chat}
        onClose={closeChat}
        conversationId={chat?.id ?? null}
        title={chat?.name}
        subtitle="متدرب"
        emptyHint="ابعت للمتدرب ملاحظة أو تابع معاه."
      />

      {showAddModal && (
        <div className="capModalOverlay" onClick={() => setShowAddModal(false)}>
          <div className="capModal" onClick={(e) => e.stopPropagation()}>
            <div className="capModalHeader">
              <h3>إضافة متدرب</h3>
              <button type="button" onClick={() => setShowAddModal(false)}>
                <X size={20} />
              </button>
            </div>
            <input
              type="text"
              className="capSearchInput"
              placeholder="بحث بالاسم أو رقم الهاتف"
              value={modalSearch}
              onChange={(e) => setModalSearch(e.target.value)}
              autoFocus
            />
            <div className="capModalList">
              {filteredUnassigned.length === 0 ? (
                <p className="capEmpty">مفيش متدربين متاحين</p>
              ) : (
                filteredUnassigned.map((t) => (
                  <div key={t.id} className="capModalRow">
                    <div>
                      <div className="capName">
                        {t.firstName} {t.lastName}
                      </div>
                      <div className="capPhone">{t.phone}</div>
                    </div>
                    <button
                      type="button"
                      className="capAssignBtn"
                      disabled={adding === t.id}
                      onClick={() => handleAssign(t.id)}
                    >
                      {adding === t.id ? "جاري الإضافة..." : "إضافة"}
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Captain;
