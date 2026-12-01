import { Moon, Sun } from "lucide-react";
import { useTheme } from "../utils/theme";

// زرار التبديل بين الوضع الليلي والنهاري
const ThemeToggle = ({ className = "" }: { className?: string }) => {
  const { theme, toggle } = useTheme();
  const label = theme === "dark" ? "الوضع النهاري" : "الوضع الليلي";
  return (
    <button
      type="button"
      className={`themeToggle ${className}`}
      onClick={toggle}
      title={label}
      aria-label={label}
    >
      {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
};

export default ThemeToggle;
