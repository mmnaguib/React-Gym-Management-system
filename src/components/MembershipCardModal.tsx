import { CSSProperties, useRef, useState } from "react";
import { QRCodeCanvas, QRCodeSVG } from "qrcode.react";
import { Download, Printer, Share2, X } from "lucide-react";
import { toast } from "react-toastify";
import { useSettings } from "../context/SettingsContext";
import "../assets/css/captain.css";
import "../assets/css/membershipCard.css";

interface Props {
  memberName: string;
  cardNumber: string;
  subtitle?: string; // مثلًا اسم الباقة
  onClose: () => void;
}

// مقاس كارت البنك 85.6 × 54 مم — الصورة بنفس النسبة
const W = 1012;
const H = 638;

const roundRect = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
};

/** يرسم الكارت كصورة PNG (اسم الجيم + اسم العضو + الرقم + QR) */
const renderCardPng = (opts: {
  gymName: string;
  color: string;
  memberName: string;
  cardNumber: string;
  subtitle?: string;
  qr: HTMLCanvasElement;
}): string => {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const font = getComputedStyle(document.body).fontFamily || "sans-serif";

  // الخلفية
  roundRect(ctx, 0, 0, W, H, 36);
  ctx.save();
  ctx.clip();
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, opts.color);
  grad.addColorStop(1, "#14162b");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  // دواير زخرفة خفيفة
  ctx.globalAlpha = 0.08;
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(W - 60, -40, 260, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(120, H + 40, 220, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();

  // مربع أبيض للـ QR (شمال)
  const qrBox = 380;
  const qrX = 56;
  const qrY = (H - qrBox) / 2;
  ctx.fillStyle = "#fff";
  roundRect(ctx, qrX, qrY, qrBox, qrBox, 24);
  ctx.fill();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(opts.qr, qrX + 20, qrY + 20, qrBox - 40, qrBox - 40);

  // النصوص (يمين — RTL)
  ctx.direction = "rtl";
  ctx.textAlign = "right";
  ctx.fillStyle = "#fff";
  const right = W - 56;

  ctx.font = `700 40px ${font}`;
  ctx.fillText(opts.gymName || "كارت العضوية", right, 96);

  ctx.globalAlpha = 0.75;
  ctx.font = `500 26px ${font}`;
  ctx.fillText("كارت العضوية", right, 138);
  ctx.globalAlpha = 1;

  ctx.font = `800 46px ${font}`;
  const name =
    opts.memberName.length > 22 ? opts.memberName.slice(0, 21) + "…" : opts.memberName;
  ctx.fillText(name, right, 330);

  if (opts.subtitle) {
    ctx.globalAlpha = 0.8;
    ctx.font = `500 28px ${font}`;
    ctx.fillText(opts.subtitle, right, 378);
    ctx.globalAlpha = 1;
  }

  ctx.globalAlpha = 0.75;
  ctx.font = `500 24px ${font}`;
  ctx.fillText("رقم العضوية", right, 488);
  ctx.globalAlpha = 1;
  ctx.direction = "ltr";
  ctx.font = `800 56px ${font}`;
  ctx.fillText(opts.cardNumber, right, 552);

  return canvas.toDataURL("image/png");
};

const MembershipCardModal = ({
  memberName,
  cardNumber,
  subtitle,
  onClose,
}: Props) => {
  const { settings } = useSettings();
  const qrRef = useRef<HTMLCanvasElement>(null);
  const [busy, setBusy] = useState(false);
  const color = settings.primaryColor || "#5b4dff";
  const fileName = `membership_${cardNumber}.png`;

  const makePng = () => {
    if (!qrRef.current) throw new Error("qr not ready");
    return renderCardPng({
      gymName: settings.gymName,
      color,
      memberName,
      cardNumber,
      subtitle,
      qr: qrRef.current,
    });
  };

  const download = () => {
    try {
      const a = document.createElement("a");
      a.href = makePng();
      a.download = fileName;
      a.click();
    } catch {
      toast.error("تعذر تجهيز الصورة");
    }
  };

  // على الموبايل: قايمة المشاركة فيها "حفظ الصورة" وواتساب
  const canShareFiles =
    typeof navigator !== "undefined" &&
    !!navigator.canShare &&
    navigator.canShare({ files: [new File([""], "x.png", { type: "image/png" })] });

  const share = async () => {
    setBusy(true);
    try {
      const blob = await (await fetch(makePng())).blob();
      const file = new File([blob], fileName, { type: "image/png" });
      await navigator.share({ files: [file], title: "كارت العضوية" });
    } catch (e: any) {
      if (e?.name !== "AbortError") toast.error("تعذر المشاركة — جرّب تحميل الصورة");
    } finally {
      setBusy(false);
    }
  };

  // طباعة بمقاس الكارت الحقيقي من iframe مخفي (من غير popup)
  const print = () => {
    try {
      const src = makePng();
      const iframe = document.createElement("iframe");
      iframe.style.cssText = "position:fixed;width:0;height:0;border:0;opacity:0";
      document.body.appendChild(iframe);
      const doc = iframe.contentDocument!;
      doc.open();
      doc.write(`<!doctype html><html><head><title>${fileName}</title>
        <style>@page{size:auto;margin:12mm}body{margin:0}
        img{width:85.6mm;height:54mm;display:block;border:1px dashed #bbb;border-radius:3mm}</style>
        </head><body><img src="${src}" /></body></html>`);
      doc.close();
      const img = doc.querySelector("img")!;
      const go = () => {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
        setTimeout(() => iframe.remove(), 1000);
      };
      if (img.complete) go();
      else img.onload = go;
    } catch {
      toast.error("تعذر الطباعة");
    }
  };

  return (
    <div className="capModalOverlay" onClick={onClose}>
      <div
        className="capModal mcModal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="كارت العضوية"
      >
        <div className="capModalHeader">
          <h3>كارت العضوية</h3>
          <button type="button" onClick={onClose} aria-label="إغلاق">
            <X size={18} />
          </button>
        </div>

        <div className="mcCard" style={{ "--mc-color": color } as CSSProperties}>
          <div className="mcText">
            <div className="mcGym">{settings.gymName || "كارت العضوية"}</div>
            <div className="mcLabel">كارت العضوية</div>
            <div className="mcName">{memberName}</div>
            {subtitle && <div className="mcSub">{subtitle}</div>}
            <div className="mcLabel" style={{ marginTop: "auto" }}>
              رقم العضوية
            </div>
            <div className="mcNumber" dir="ltr">
              {cardNumber}
            </div>
          </div>
          <div className="mcQr">
            <QRCodeSVG value={cardNumber} size={150} level="M" marginSize={0} />
          </div>
        </div>

        {/* نسخة canvas مخفية بدقة عالية للصورة */}
        <QRCodeCanvas
          ref={qrRef}
          value={cardNumber}
          size={512}
          level="M"
          marginSize={0}
          style={{ display: "none" }}
        />

        <p className="mcHint">
          احفظ الصورة على الموبايل أو اطبعها، واعرض الـ QR على الريسبشن عشان
          يتسجل حضورك.
        </p>

        <div className="mcActions">
          {canShareFiles && (
            <button type="button" className="capPublishBtn" onClick={share} disabled={busy}>
              <Share2 size={16} /> حفظ / مشاركة
            </button>
          )}
          <button
            type="button"
            className={canShareFiles ? "capSaveBtn" : "capPublishBtn"}
            onClick={download}
          >
            <Download size={16} /> تحميل الصورة
          </button>
          <button type="button" className="capSaveBtn" onClick={print}>
            <Printer size={16} /> طباعة
          </button>
        </div>
      </div>
    </div>
  );
};

export default MembershipCardModal;
