import { useState } from "react";
import { assetUrl } from "../utils/media";
import "../assets/css/memberPhoto.css";

interface Props {
  name: string;
  photoUrl?: string | null;
  size?: number;
  className?: string;
}

/** صورة العضو، ولو مفيش صورة (أو فشلت) أول حرف من اسمه */
const MemberAvatar = ({ name, photoUrl, size = 44, className = "" }: Props) => {
  const [failed, setFailed] = useState(false);
  const src = photoUrl && !failed ? assetUrl(photoUrl) : "";

  return (
    <span
      className={`memberAvatar ${className}`}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.4) }}
      aria-hidden={!src}
    >
      {src ? (
        <img src={src} alt={name} onError={() => setFailed(true)} />
      ) : (
        (name || "؟").trim().charAt(0)
      )}
    </span>
  );
};

export default MemberAvatar;
