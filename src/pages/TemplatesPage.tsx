import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { Trash2 } from "lucide-react";
import CaptainServices from "../services/CaptainServices";
import { PlanTemplate, dayNamesAr } from "../utils/CaptainUnit";
import "../assets/css/captain.css";

const TemplatesPage = () => {
  const [templates, setTemplates] = useState<PlanTemplate[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    CaptainServices.getTemplates()
      .then(setTemplates)
      .catch(() => toast.error("تعذر تحميل القوالب"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleDelete = async (id: number) => {
    try {
      await CaptainServices.deleteTemplate(id);
      setTemplates((prev) => prev.filter((t) => t.id !== id));
      toast("تم حذف القالب");
    } catch {
      toast.error("تعذر حذف القالب");
    }
  };

  return (
    <div className="capPage">
      <div className="capHeader">
        <div>
          <h1 className="capTitle">قوالب الخطط</h1>
          <p className="capSub">
            قوالب خطط التدريب اللي حفظتها قبل كده - استخدمها كبداية سريعة لأي
            متدرب جديد من صفحة خطة التدريب ("تحميل من قالب")
          </p>
        </div>
      </div>

      {loading ? (
        <p className="capEmpty">جاري التحميل...</p>
      ) : templates.length === 0 ? (
        <div className="capEmptyCard">
          <p>
            مفيش قوالب محفوظة لسه. من صفحة خطة التدريب لأي متدرب، اعمل "حفظ
            كقالب".
          </p>
        </div>
      ) : (
        <div className="capGrid">
          {templates.map((t) => (
            <div key={t.id} className="capCard">
              <div className="capName" style={{ marginBottom: 10 }}>
                {t.name}
              </div>
              <ul className="capKeyValue">
                {t.days.map((d, i) => (
                  <li key={i}>
                    <span>{dayNamesAr[d.dayOfWeek]}</span>
                    <strong>
                      {d.title || "—"} ({d.exercises.length} تمارين)
                    </strong>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className="capIconBtn danger"
                style={{
                  width: "100%",
                  border: "1px solid var(--border)",
                  marginTop: 10,
                }}
                onClick={() => handleDelete(t.id)}
              >
                <Trash2 size={14} /> حذف القالب
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default TemplatesPage;
