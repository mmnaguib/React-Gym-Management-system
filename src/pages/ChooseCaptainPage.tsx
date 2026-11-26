import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { UserCheck } from "lucide-react";
import TraineeServices from "../services/TraineeServices";
import { AvailableCaptain } from "../utils/myProfileUtils";
import "../assets/css/ChooseCaptain.css";

const ChooseCaptainPage = () => {
  const navigate = useNavigate();
  const [captains, setCaptains] = useState<AvailableCaptain[]>([]);
  const [loading, setLoading] = useState(true);
  const [choosingId, setChoosingId] = useState<number | null>(null);

  useEffect(() => {
    TraineeServices.getAvailableCaptains()
      .then(setCaptains)
      .catch(() => toast.error("تعذر تحميل الكباتن"))
      .finally(() => setLoading(false));
  }, []);

  const handleChoose = async (id: number) => {
    setChoosingId(id);
    try {
      await TraineeServices.chooseCaptain(id);
      toast("تم اختيار الكابتن، أهلًا بيك في رحلتك الجديدة");
      navigate("/me", { replace: true });
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message ??
          err?.response?.data ??
          "تعذر اختيار الكابتن",
      );
    } finally {
      setChoosingId(null);
    }
  };

  return (
    <div className="ccPage">
      <h1 className="ccTitle">اختار الكابتن اللي يناسبك</h1>
      <p className="ccSub">هيبني لك خطة تدريب وتغذية خاصة بيك على حسب هدفك</p>

      {loading ? (
        <p className="ccEmpty">جاري التحميل...</p>
      ) : captains.length === 0 ? (
        <p className="ccEmpty">مفيش كباتن متاحين دلوقتي</p>
      ) : (
        <div className="ccGrid">
          {captains.map((c) => (
            <div key={c.id} className="ccCard">
              <div className="ccAvatar">
                {c.firstName.charAt(0)}
                {c.lastName.charAt(0)}
              </div>
              <div className="ccName">
                {c.firstName} {c.lastName}
              </div>
              <p className="ccBio">
                {c.bio || "كابتن متخصص في بناء خطط تدريب وتغذية مخصصة"}
              </p>
              <div className="ccCount">
                {c.traineeCount.toLocaleString("ar-EG")} متدرب حاليًا
              </div>
              <button
                type="button"
                className="ccChooseBtn"
                disabled={choosingId === c.id}
                onClick={() => handleChoose(c.id)}
              >
                <UserCheck size={16} />
                {choosingId === c.id ? "جاري الاختيار..." : "اختار الكابتن ده"}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ChooseCaptainPage;
