import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useState,
} from "react";
import SettingServices from "../services/SettingServices";

export interface GymSettings {
  gymName: string;
  gymAddress: string;
  gymPhone: string;
  subscriptionReminderDays: number;
  primaryColor: string;
  logoUrl: string;
  // بيانات الصفحة العامة للجيم
  gymAbout: string;
  workingHours: string;
  whatsAppNumber: string;
  facebookUrl: string;
  instagramUrl: string;
}

export const defaultSettings: GymSettings = {
  gymName: "",
  gymAddress: "",
  gymPhone: "",
  subscriptionReminderDays: 7,
  primaryColor: "#5b4dff",
  logoUrl: "",
  gymAbout: "",
  workingHours: "",
  whatsAppNumber: "",
  facebookUrl: "",
  instagramUrl: "",
};

// الـ API بيرجّع الحقول PascalCase (GymName ...) فبنحوّلها هنا مرة واحدة
const mapSettings = (d: any): GymSettings => ({
  gymName: d.GymName || "",
  gymAddress: d.GymAddress || "",
  gymPhone: d.GymPhone || "",
  subscriptionReminderDays: Number(d.SubscriptionReminderDays || 7),
  // الأخضر القديم كان اللون الافتراضي للتصميم القديم — بنستبدله بلون التصميم الجديد
  primaryColor:
    !d.PrimaryColor || d.PrimaryColor.toLowerCase() === "#0b6b5a"
      ? defaultSettings.primaryColor
      : d.PrimaryColor,
  logoUrl: d.GymLogo || "",
  gymAbout: d.GymAbout || "",
  workingHours: d.WorkingHours || "",
  whatsAppNumber: d.WhatsAppNumber || "",
  facebookUrl: d.FacebookUrl || "",
  instagramUrl: d.InstagramUrl || "",
});

interface SettingsContextValue {
  settings: GymSettings;
  setSettings: (s: GymSettings) => void;
  loading: boolean;
}

const SettingsContext = createContext<SettingsContextValue>({
  settings: defaultSettings,
  setSettings: () => {},
  loading: true,
});

export const SettingsProvider = ({ children }: { children: ReactNode }) => {
  const [settings, setSettings] = useState<GymSettings>(defaultSettings);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await SettingServices.getSettings();
        setSettings(mapSettings(data));
      } catch (error) {
        console.error(error); // نكمل بالقيم الافتراضية
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  // اسم الجيم في عنوان التاب (الصفحة العامة بتحط عنوانها الخاص)
  useEffect(() => {
    if (settings.gymName && !window.location.pathname.startsWith("/gym"))
      document.title = settings.gymName;
  }, [settings.gymName]);

  // اللون الأساسي لكل جيم
  useEffect(() => {
    document.documentElement.style.setProperty(
      "--primary",
      settings.primaryColor,
    );
  }, [settings.primaryColor]);

  return (
    <SettingsContext.Provider value={{ settings, setSettings, loading }}>
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => useContext(SettingsContext);
