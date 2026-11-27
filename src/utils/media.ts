import { API_ORIGIN } from "../config";

// عنوان السيرفر للصور المرفوعة (اللوجو، صور الأعضاء ...)
export { API_ORIGIN };

export const assetUrl = (path: string | null | undefined): string => {
  const clean = (path || "").replace(/^\/+/, "");
  return clean ? `${API_ORIGIN}/${clean}` : "";
};
