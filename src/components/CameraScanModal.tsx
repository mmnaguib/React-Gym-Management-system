import { useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import { X } from "lucide-react";
import "../assets/css/captain.css";
import "../assets/css/membershipCard.css";

interface Props {
  onClose: () => void;
  // بيرجّع النتيجة اللي تتعرض تحت الكاميرا (تم تسجيل الحضور / سبب الرفض)
  onDetected: (code: string) => Promise<{ ok: boolean; text: string }>;
}

const SCAN_EVERY_MS = 200;
const SAME_CODE_COOLDOWN_MS = 4000; // نفس الكود مايتقريش تاني قبل كده
const PAUSE_AFTER_HIT_MS = 1800;

/**
 * مسح QR بكاميرا اللابتوب/التابلت/الموبايل.
 * الكاميرا بتفضل شغالة عشان الريسبشن يمسح أكتر من عضو ورا بعض.
 * ملاحظة: المتصفح بيسمح بالكاميرا على https أو localhost بس.
 */
const CameraScanModal = ({ onClose, onDetected }: Props) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lastRef = useRef<{ code: string; at: number }>({ code: "", at: 0 });
  const busyRef = useRef(false);
  const onDetectedRef = useRef(onDetected);
  onDetectedRef.current = onDetected;

  const [error, setError] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [hit, setHit] = useState(false);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let timer: ReturnType<typeof setInterval> | null = null;
    let cancelled = false;

    const start = async () => {
      if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
        setError("الكاميرا محتاجة إن الموقع يفتح على https أو localhost.");
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment", width: { ideal: 1280 } },
          audio: false,
        });
        if (cancelled) return stream.getTracks().forEach((t) => t.stop());
        const video = videoRef.current!;
        video.srcObject = stream;
        await video.play();
        timer = setInterval(tick, SCAN_EVERY_MS);
      } catch (e: any) {
        setError(
          e?.name === "NotAllowedError"
            ? "اسمح للمتصفح يستخدم الكاميرا (من علامة القفل جنب العنوان) وجرّب تاني."
            : e?.name === "NotFoundError"
              ? "مفيش كاميرا متوصلة بالجهاز ده."
              : "تعذر تشغيل الكاميرا.",
        );
      }
    };

    const tick = async () => {
      const video = videoRef.current;
      if (!video || video.readyState < 2 || busyRef.current) return;

      // نصغّر الصورة للسرعة
      const scale = Math.min(1, 640 / Math.max(video.videoWidth, video.videoHeight));
      const w = Math.round(video.videoWidth * scale);
      const h = Math.round(video.videoHeight * scale);
      if (!w || !h) return;
      if (!canvasRef.current) canvasRef.current = document.createElement("canvas");
      const canvas = canvasRef.current;
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) return;
      ctx.drawImage(video, 0, 0, w, h);
      const img = ctx.getImageData(0, 0, w, h);
      const code = jsQR(img.data, w, h, { inversionAttempts: "dontInvert" })?.data?.trim();
      if (!code) return;

      const now = Date.now();
      if (code === lastRef.current.code && now - lastRef.current.at < SAME_CODE_COOLDOWN_MS) return;
      lastRef.current = { code, at: now };

      busyRef.current = true;
      setHit(true);
      try {
        setMsg(await onDetectedRef.current(code));
      } finally {
        setTimeout(() => {
          busyRef.current = false;
          setHit(false);
        }, PAUSE_AFTER_HIT_MS);
      }
    };

    start();
    return () => {
      cancelled = true;
      if (timer) clearInterval(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  return (
    <div className="capModalOverlay" onClick={onClose}>
      <div
        className="capModal camModal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="مسح QR بالكاميرا"
      >
        <div className="capModalHeader">
          <h3>مسح كارت العضوية بالكاميرا</h3>
          <button type="button" onClick={onClose} aria-label="إغلاق">
            <X size={18} />
          </button>
        </div>

        {error ? (
          <p className="camMsg err">{error}</p>
        ) : (
          <div className="camView">
            <video ref={videoRef} muted playsInline />
            <div className={`camFrame ${hit ? "hit" : ""}`} />
          </div>
        )}

        {msg ? (
          <div className={`scanResult ${msg.ok ? "ok" : "bad"}`}>{msg.text}</div>
        ) : (
          !error && <p className="camMsg">وجّه الـ QR جوه المربع</p>
        )}
      </div>
    </div>
  );
};

export default CameraScanModal;
