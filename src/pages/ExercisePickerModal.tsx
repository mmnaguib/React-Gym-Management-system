import { useEffect, useState } from "react";
import { X } from "lucide-react";
import ExerciseServices from "../services/ExerciseServices";
import { Exercise, muscleGroups } from "../utils/exerciseLibraryUtils";
import "../assets/css/exerciseLibrary.css";

interface Props {
  onPick: (exercise: Exercise) => void;
  onClose: () => void;
}

const ExercisePickerModal = ({ onPick, onClose }: Props) => {
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [group, setGroup] = useState("الكل");
  const [search, setSearch] = useState("");

  useEffect(() => {
    setLoading(true);
    ExerciseServices.getExercises(group, search)
      .then(setExercises)
      .finally(() => setLoading(false));
  }, [group, search]);

  return (
    <div className="capModalOverlay" onClick={onClose}>
      <div
        className="capModal"
        style={{ width: 480 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="capModalHeader">
          <h3>اختر تمرين من المكتبة</h3>
          <button type="button" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <input
          type="text"
          className="capSearchInput"
          placeholder="بحث بالاسم"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          autoFocus
        />

        <div className="exlTags" style={{ marginBottom: 12 }}>
          {muscleGroups.map((g) => (
            <button
              key={g}
              type="button"
              className={`exlTag ${group === g ? "active" : ""}`}
              onClick={() => setGroup(g)}
            >
              {g}
            </button>
          ))}
        </div>

        <div className="capModalList">
          {loading ? (
            <p className="capEmpty">جاري التحميل...</p>
          ) : exercises.length === 0 ? (
            <p className="capEmpty">
              مفيش تمارين مطابقة — ضيف تمارين في مكتبة التمارين الأول
            </p>
          ) : (
            exercises.map((ex) => (
              <div key={ex.id} className="capModalRow">
                <div>
                  <div className="capName">{ex.name}</div>
                  <div className="capPhone">
                    {ex.muscleGroup} · {ex.level}
                  </div>
                </div>
                <button
                  type="button"
                  className="capAssignBtn"
                  onClick={() => onPick(ex)}
                >
                  اختيار
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default ExercisePickerModal;
