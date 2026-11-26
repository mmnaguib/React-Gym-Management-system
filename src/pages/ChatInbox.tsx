import { useCallback, useEffect, useMemo, useState } from "react";
import { MessagesSquare } from "lucide-react";
import ChatServices from "../services/ChatServices";
import ChatBox from "./ChatBox";
import {
  ConversationSummary,
  ConversationType,
  badgeCount,
  initials,
  shortStamp,
} from "../utils/ChatUtils";
import "../assets/css/chatBox.css";

type Filter = "all" | ConversationType;

const ChatInbox = () => {
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const load = useCallback(async () => {
    try {
      const data = await ChatServices.getConversations();
      setConversations(data);
      setSelectedId((cur) => cur ?? data[0]?.id ?? null);
    } catch {
      // التحديث الدوري بيفشل بصمت
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") load();
    }, 8000);
    return () => clearInterval(interval);
  }, [load]);

  const hasBothTypes = useMemo(
    () => new Set(conversations.map((c) => c.type)).size > 1,
    [conversations],
  );

  const visible = useMemo(
    () =>
      conversations.filter(
        (c) =>
          (filter === "all" || c.type === filter) &&
          (c.otherName || "").toLowerCase().includes(search.toLowerCase()),
      ),
    [conversations, filter, search],
  );

  const selected = conversations.find((c) => c.id === selectedId);

  const openConversation = (c: ConversationSummary) => {
    setSelectedId(c.id);
    // نصفّر البادج محليًا لحد التحديث الجاي
    setConversations((prev) =>
      prev.map((x) => (x.id === c.id ? { ...x, unreadCount: 0 } : x)),
    );
  };

  return (
    <div className="chatInboxPage">
      <aside className="chatInboxSide">
        <div className="chatInboxHead">
          <h2>
            <MessagesSquare size={20} /> الرسائل
          </h2>
          <input
            type="search"
            className="chatInboxSearch"
            placeholder="بحث بالاسم"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {hasBothTypes && (
            <div className="chatInboxTabs">
              <button
                type="button"
                className={filter === "all" ? "active" : ""}
                onClick={() => setFilter("all")}
              >
                الكل
              </button>
              <button
                type="button"
                className={filter === "CaptainTrainee" ? "active" : ""}
                onClick={() => setFilter("CaptainTrainee")}
              >
                متدربين
              </button>
              <button
                type="button"
                className={filter === "ParentGym" ? "active" : ""}
                onClick={() => setFilter("ParentGym")}
              >
                أولياء أمور
              </button>
            </div>
          )}
        </div>

        <div className="chatInboxList">
          {loading ? (
            <p className="chatEmpty" style={{ padding: 24 }}>
              جاري التحميل...
            </p>
          ) : visible.length === 0 ? (
            <p className="chatEmpty" style={{ padding: 24 }}>
              {conversations.length === 0 ? "مفيش محادثات لسه" : "مفيش نتايج"}
            </p>
          ) : (
            visible.map((c) => {
              const name =
                c.otherName ||
                (c.type === "ParentGym" ? "ولي أمر" : "متدرب");
              const preview = c.lastMessage
                ? `${c.lastMessage.isMine ? "أنت: " : ""}${c.lastMessage.body}`
                : "لا توجد رسائل بعد";
              return (
                <button
                  type="button"
                  key={c.id}
                  className={`chatInboxRow ${c.id === selectedId ? "active" : ""} ${
                    c.unreadCount > 0 ? "unread" : ""
                  }`}
                  onClick={() => openConversation(c)}
                >
                  <div className="chatAvatar">{initials(name)}</div>
                  <div className="chatInboxBody">
                    <div className="chatInboxTop">
                      <span className="chatInboxName">
                        {name}
                        {hasBothTypes && (
                          <span
                            className={`chatTypeTag ${
                              c.type === "ParentGym" ? "parent" : "trainee"
                            }`}
                          >
                            {c.type === "ParentGym" ? "ولي أمر" : "متدرب"}
                          </span>
                        )}
                      </span>
                      <span className="chatInboxTime">
                        {shortStamp(c.lastMessageAt)}
                      </span>
                    </div>
                    <div className="chatInboxBottom">
                      <span className="chatInboxPreview">{preview}</span>
                      {c.unreadCount > 0 && (
                        <span className="chatUnreadBadge">
                          {badgeCount(c.unreadCount)}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      <section className="chatInboxMain">
        <ChatBox
          conversationId={selected?.id ?? null}
          title={selected?.otherName}
          subtitle={
            selected
              ? selected.type === "ParentGym"
                ? "ولي أمر"
                : "متدرب"
              : undefined
          }
        />
      </section>
    </div>
  );
};

export default ChatInbox;
