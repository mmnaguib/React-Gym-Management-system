import { ChangeEvent, useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import { Camera, ImagePlus, RotateCcw, Trash2, X } from "lucide-react";
import "../assets/css/captain.css";
import "../assets/css/memberPhoto.css";

interface Props {
  title?: string;
  hasPhoto?: boolean;
  onSave: (photo: Blob) => Promise<void>;
  onDelete?: () => Promise<void>;
  onClose: () => void;
}

const OUT = 600; // الصورة النهائية 600×600 (خفيفة وكفاية للعرض)

/** يقص الصورة مربع من النص ويصغّرها → JPEG */
const toSquareJpeg = (source: CanvasImageSource, w: number, h: number): Promise<Blob> => {
  const side = Math.min(w, h);
  const canvas = document.createElement("canvas");
  canvas.width = OUT;
  canvas.height = OUT;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(source, (w - side) / 2, (h - side) / 2, side, side, 0, 0, OUT, OUT);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("blob"))), "image/jpeg", 0.85),
  );
};

/**
 * صورة العضو: من كاميرا الجهاز (ويب كام الريسبشن أو الموبايل) أو من ملف.
 * الصورة بتتقص مربع وتتصغر قبل الرفع.
 */
const PhotoCaptureModal = ({ title = "صورة العضو", hasPhoto, onSave, onDelete, onClose }: Props) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [mode, setMode] = useState<"camera" | "preview" | "idle">("idle");
  const [cameraError, setCameraError] = useState("");
  const [blob, setBlob] = useState<Blob | null>(null);
  const [preview, setPreview] = useState("");
  const [saving, setSaving] = useState(false);

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  };

  const startCamera = async () => {
    setCameraError("");
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setCameraError("الكاميرا محتاجة https أو localhost — ارفع صورة من الجهاز بدلها.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1280 } },
        audio: false,
      });
      streamRef.current = stream;
      setMode("camera");
      // الفيديو بيترسم بعد ما الـ mode يتغير
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      });
    } catch (e: any) {
      setCameraError(
        e?.name === "NotAllowedError"
          ? "اسمح للمتصفح يستخدم الكاميرا وجرّب تاني."
          : "مفيش كاميرا متاحة — ارفع صورة من الجهاز.",
      );
    }
  };

  useEffect(() => {
    startCamera();
    return stopCamera;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  const setResult = (b: Blob) => {
    setBlob(b);
    setPreview(URL.createObjectURL(b));
    setMode("preview");
  };

  const capture = async () => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    try {
      setResult(await toSquareJpeg(v, v.videoWidth, v.videoHeight));
      stopCamera();
    } catch {
      toast.error("تعذر التقاط الصورة");
    }
  };

  const onFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast.error("اختار صورة");
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = async () => {
      try {
        setResult(await toSquareJpeg(img, img.naturalWidth, img.naturalHeight));
        stopCamera();
      } catch {
        toast.error("تعذر قراءة الصورة");
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      toast.error("تعذر قراءة الصورة");
    };
    img.src = url;
  };

  const save = async () => {
    if (!blob) return;
    setSaving(true);
    try {
      await onSave(blob);
      onClose();
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? "تعذر حفظ الصورة");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!onDelete || !window.confirm("حذف صورة العضو؟")) return;
    setSaving(true);
    try {
      await onDelete();
      onClose();
    } catch {
      toast.error("تعذر حذف الصورة");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="capModalOverlay" onClick={onClose}>
      <div
        className="capModal phModal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="capModalHeader">
          <h3>{title}</h3>
          <button type="button" onClick={onClose} aria-label="إغلاق">
            <X size={18} />
          </button>
        </div>

        <div className="phStage">
          {mode === "camera" && (
            <>
              <video ref={videoRef} muted playsInline className="phVideo" />
              <div className="phGuide" />
            </>
          )}
          {mode === "preview" && preview && <img src={preview} alt="معاينة" className="phPreview" />}
          {mode === "idle" && (
            <div className="phEmpty">
              <Camera size={36} strokeWidth={1.5} />
              <p>{cameraError || "جاري تشغيل الكاميرا..."}</p>
            </div>
          )}
        </div>

        <p className="phHint">
          صورة واضحة للوش من قدام — بتظهر للموظف وقت تسجيل الحضور عشان يتأكد إن ده صاحب الكارت.
        </p>

        <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFile} />

        <div className="phActions">
          {mode === "camera" && (
            <button type="button" className="capPublishBtn" onClick={capture}>
              <Camera size={16} /> التقاط
            </button>
          )}
          {mode === "preview" && (
            <>
              <button type="button" className="capPublishBtn" disabled={saving} onClick={save}>
                {saving ? "جاري الحفظ..." : "حفظ الصورة"}
              </button>
              <button
                type="button"
                className="capSaveBtn"
                onClick={() => {
                  setBlob(null);
                  setMode("idle");
                  startCamera();
                }}
              >
                <RotateCcw size={16} /> إعادة
              </button>
            </>
          )}
          <button type="button" className="capSaveBtn" onClick={() => fileRef.current?.click()}>
            <ImagePlus size={16} /> من الجهاز
          </button>
          {hasPhoto && onDelete && (
            <button type="button" className="capSaveBtn phDanger" disabled={saving} onClick={remove}>
              <Trash2 size={16} /> حذف
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default PhotoCaptureModal;
