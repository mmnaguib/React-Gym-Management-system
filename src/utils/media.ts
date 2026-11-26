// عنوان السيرفر للصور المرفوعة (اللوجو ...)
export const API_ORIGIN = "https://localhost:7217";

export const assetUrl = (path: string | null | undefined): string => {
  const clean = (path || "").replace(/^\/+/, "");
  return clean ? `${API_ORIGIN}/${clean}` : "";
};
