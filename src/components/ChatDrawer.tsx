import { useEffect } from "react";
import ChatBox from "../pages/ChatBox";
import "../assets/css/chatBox.css";

interface Props {
  open: boolean;
  onClose: () => void;
  conversationId: number | null;
  title?: string;
  subtitle?: string;
  emptyHint?: string;
}

/**
 * لوحة شات بتطلع من الجنب (ديسكتوب) أو من تحت (موبايل).
 * بتتقفل بـ Esc أو بالضغط برّه.
 */
const ChatDrawer = ({
  open,
  onClose,
  conversationId,
  title,
  subtitle,
  emptyHint,
}: Props) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="chatDrawerOverlay" onClick={onClose}>
      <div
        className="chatDrawer"
        role="dialog"
        aria-modal="true"
        aria-label={title ?? "الشات"}
        onClick={(e) => e.stopPropagation()}
      >
        <ChatBox
          conversationId={conversationId}
          title={title}
          subtitle={subtitle}
          emptyHint={emptyHint}
          onClose={onClose}
          className="inDrawer"
        />
      </div>
    </div>
  );
};

export default ChatDrawer;
