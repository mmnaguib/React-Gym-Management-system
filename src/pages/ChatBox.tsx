import {
  FormEvent,
  KeyboardEvent,
  Fragment,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import {
  Check,
  CheckCheck,
  Clock,
  MessageCircle,
  RotateCw,
  SendHorizontal,
  X,
} from "lucide-react";
import ChatServices from "../services/ChatServices";
import {
  ChatMessageItem,
  dayKey,
  dayLabel,
  initials,
  timeLabel,
} from "../utils/ChatUtils";
import "../assets/css/chatBox.css";

interface Props {
  conversationId: number | null; // null = لسه بيتحمل/مفيش محادثة
  title?: string;
  subtitle?: string;
  onClose?: () => void;
  pollIntervalMs?: number;
  emptyHint?: string;
  className?: string;
}

const MAX_LEN = 2000;

const ChatBox = ({
  conversationId,
  title,
  subtitle,
  onClose,
  pollIntervalMs = 4000,
  emptyHint = "ابدأ المحادثة واكتب أول رسالة.",
  className = "",
}: Props) => {
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [text, setText] = useState("");

  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const lastIdRef = useRef(0);
  const stickToBottomRef = useRef(true);
  const tempIdRef = useRef(-1);

  const lastServerId = (list: ChatMessageItem[]) =>
    list.reduce((max, m) => (m.id > 0 && m.id > max ? m.id : max), 0);

  // ===== تحميل أول مرة + تحديث دوري للرسائل الجديدة بس =====
  const fetchMessages = useCallback(
    async (initial: boolean) => {
      if (!conversationId) return;
      try {
        const res = await ChatServices.getMessages(
          conversationId,
          initial ? undefined : lastIdRef.current || undefined,
        );
        setLoadError(false);
        setMessages((prev) => {
          const base = initial ? [] : prev;
          const known = new Set(base.map((m) => m.id));
          const incoming = res.messages.filter((m) => !known.has(m.id));
          let next = [...base, ...incoming];
          // تحديث علامة "اتقرت" لرسايلي
          if (res.lastReadMineId) {
            next = next.map((m) =>
              m.isMine && m.id > 0 && m.id <= res.lastReadMineId! && !m.isRead
                ? { ...m, isRead: true }
                : m,
            );
          }
          lastIdRef.current = lastServerId(next);
          return next;
        });
      } catch {
        if (initial) setLoadError(true);
      } finally {
        if (initial) setLoading(false);
      }
    },
    [conversationId],
  );

  useEffect(() => {
    if (!conversationId) return;
    setMessages([]);
    setLoading(true);
    lastIdRef.current = 0;
    stickToBottomRef.current = true;
    fetchMessages(true);

    const interval = setInterval(() => {
      // مفيش داعي نعمل requests والتاب مش ظاهرة
      if (document.visibilityState === "visible") fetchMessages(false);
    }, pollIntervalMs);
    return () => clearInterval(interval);
  }, [conversationId, pollIntervalMs, fetchMessages]);

  // ===== سكرول: ننزل لتحت بس لو المستخدم كان تحت أصلًا =====
  const handleScroll = () => {
    const el = listRef.current;
    if (!el) return;
    stickToBottomRef.current =
      el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  };

  useLayoutEffect(() => {
    const el = listRef.current;
    if (el && stickToBottomRef.current) el.scrollTop = el.scrollHeight;
  }, [messages, loading]);

  // ===== textarea بتكبر مع الكلام =====
  useLayoutEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [text]);

  // ===== الإرسال (optimistic) =====
  const send = async (body: string, tempId: number) => {
    if (!conversationId) return;
    try {
      const sent = await ChatServices.sendMessage(conversationId, body);
      setMessages((prev) => {
        // لو التحديث الدوري جاب الرسالة قبل ما الرد يرجع
        const withoutDup = prev.filter((m) => m.id !== sent.id);
        const next = withoutDup.map((m) => (m.id === tempId ? sent : m));
        lastIdRef.current = lastServerId(next);
        return next;
      });
    } catch {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === tempId ? { ...m, pending: false, failed: true } : m,
        ),
      );
    }
  };

  const handleSubmit = (e?: FormEvent) => {
    e?.preventDefault();
    const body = text.trim();
    if (!conversationId || !body) return;

    const tempId = tempIdRef.current--;
    const optimistic: ChatMessageItem = {
      id: tempId,
      senderRole: "",
      senderName: "",
      body,
      sentAt: new Date().toISOString(),
      isMine: true,
      isRead: false,
      pending: true,
    };
    stickToBottomRef.current = true;
    setMessages((prev) => [...prev, optimistic]);
    setText("");
    inputRef.current?.focus();
    send(body, tempId);
  };

  const retry = (m: ChatMessageItem) => {
    setMessages((prev) =>
      prev.map((x) =>
        x.id === m.id ? { ...x, pending: true, failed: false } : x,
      ),
    );
    send(m.body, m.id);
  };

  // Enter = إرسال، Shift+Enter = سطر جديد
  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      handleSubmit();
    }
  };

  // ===== الرسم =====
  const header = (title || onClose) && (
    <div className="chatHeader">
      <div className="chatHeaderAvatar" aria-hidden="true">
        {initials(title)}
      </div>
      <div className="chatHeaderText">
        <div className="chatHeaderTitle">{title}</div>
        {subtitle && <div className="chatHeaderSub">{subtitle}</div>}
      </div>
      {onClose && (
        <button
          type="button"
          className="chatIconBtn"
          onClick={onClose}
          aria-label="إغلاق الشات"
        >
          <X size={20} />
        </button>
      )}
    </div>
  );

  if (!conversationId) {
    return (
      <div className={`chatBox ${className}`}>
        {header}
        <div className="chatState">
          <MessageCircle size={36} strokeWidth={1.5} />
          <p>اختار محادثة عشان تبدأ</p>
        </div>
      </div>
    );
  }

  const renderBody = () => {
    if (loading) {
      return (
        <div className="chatSkeleton" aria-label="جاري التحميل">
          <span className="other" />
          <span className="mine" />
          <span className="other short" />
          <span className="mine short" />
        </div>
      );
    }
    if (loadError) {
      return (
        <div className="chatState">
          <p>تعذر تحميل الرسائل</p>
          <button
            type="button"
            className="chatGhostBtn"
            onClick={() => {
              setLoading(true);
              fetchMessages(true);
            }}
          >
            <RotateCw size={15} /> حاول تاني
          </button>
        </div>
      );
    }
    if (messages.length === 0) {
      return (
        <div className="chatState">
          <MessageCircle size={36} strokeWidth={1.5} />
          <p>مفيش رسائل لسه</p>
          <span>{emptyHint}</span>
        </div>
      );
    }

    return messages.map((m, i) => {
      const prev = messages[i - 1];
      const next = messages[i + 1];
      const newDay = !prev || dayKey(prev.sentAt) !== dayKey(m.sentAt);
      // نجمّع الرسايل المتتالية من نفس الشخص
      const firstOfGroup = newDay || !prev || prev.isMine !== m.isMine;
      const lastOfGroup =
        !next ||
        next.isMine !== m.isMine ||
        dayKey(next.sentAt) !== dayKey(m.sentAt);

      return (
        <Fragment key={m.id}>
          {newDay && (
            <div className="chatDay">
              <span>{dayLabel(m.sentAt)}</span>
            </div>
          )}
          <div
            className={[
              "chatMsg",
              m.isMine ? "mine" : "other",
              firstOfGroup ? "first" : "",
              lastOfGroup ? "last" : "",
              m.failed ? "failed" : "",
            ].join(" ")}
          >
            {!m.isMine && firstOfGroup && m.senderName && (
              <div className="chatMsgSender">{m.senderName}</div>
            )}
            <div className="chatMsgBubble">
              <span className="chatMsgText">{m.body}</span>
              <span className="chatMsgMeta">
                {timeLabel(m.sentAt)}
                {m.isMine &&
                  (m.pending ? (
                    <Clock size={12} />
                  ) : m.failed ? null : m.isRead ? (
                    <CheckCheck size={14} className="chatRead" />
                  ) : (
                    <Check size={14} />
                  ))}
              </span>
            </div>
            {m.failed && (
              <button
                type="button"
                className="chatRetry"
                onClick={() => retry(m)}
              >
                <RotateCw size={12} /> لم تُرسل — إعادة المحاولة
              </button>
            )}
          </div>
        </Fragment>
      );
    });
  };

  return (
    <div className={`chatBox ${className}`}>
      {header}

      <div className="chatMessages" ref={listRef} onScroll={handleScroll}>
        {renderBody()}
      </div>

      <form className="chatInputRow" onSubmit={handleSubmit}>
        <textarea
          ref={inputRef}
          rows={1}
          placeholder="اكتب رسالتك..."
          value={text}
          maxLength={MAX_LEN}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
        />
        <button
          type="submit"
          className="chatSendBtn"
          disabled={!text.trim()}
          aria-label="إرسال"
        >
          {/* الأيقونة متقلوبة عشان الاتجاه RTL */}
          <SendHorizontal size={19} style={{ transform: "scaleX(-1)" }} />
        </button>
      </form>
    </div>
  );
};

export default ChatBox;
