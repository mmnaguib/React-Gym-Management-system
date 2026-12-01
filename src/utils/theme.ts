import { useEffect, useState } from "react";

// الوضع الليلي/النهاري — بيتحفظ في المتصفح، وأول مرة بياخد إعداد الجهاز
export type Theme = "light" | "dark";

const KEY = "gym-theme";
const EVENT = "gym-theme-change";

const systemTheme = (): Theme =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";

export const getTheme = (): Theme => {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === "dark" || saved === "light") return saved;
  } catch {
    /* المتصفح مانع التخزين */
  }
  return systemTheme();
};

export const applyTheme = (theme: Theme, animate = false) => {
  const root = document.documentElement;
  if (animate) {
    root.classList.add("themeSwitching");
    window.setTimeout(() => root.classList.remove("themeSwitching"), 250);
  }
  root.setAttribute("data-theme", theme);
};

export const setTheme = (theme: Theme) => {
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    /* مش مهم */
  }
  applyTheme(theme, true);
  window.dispatchEvent(new CustomEvent(EVENT, { detail: theme }));
};

export const useTheme = () => {
  const [theme, setState] = useState<Theme>(getTheme);

  useEffect(() => {
    const onChange = (e: Event) => setState((e as CustomEvent<Theme>).detail);
    window.addEventListener(EVENT, onChange);
    return () => window.removeEventListener(EVENT, onChange);
  }, []);

  const toggle = () => setTheme(theme === "dark" ? "light" : "dark");
  return { theme, toggle };
};

/**
 * صفحة لازم تفضل بوضع معيّن مهما كان اختيار المستخدم
 * (الصفحة العامة للجيم = دايمًا فاتحة، عشان هي واجهة دعاية للزوار)
 */
export const useForcedTheme = (forced: Theme) => {
  useEffect(() => {
    applyTheme(forced);
    return () => applyTheme(getTheme());
  }, [forced]);
};
