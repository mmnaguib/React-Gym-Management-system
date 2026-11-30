import { GroupBy, groupByOptions } from "../utils/reportUtils";

interface Props {
  from: string;
  to: string;
  groupBy: GroupBy;
  showGroupBy?: boolean;
  onFromChange: (v: string) => void;
  onToChange: (v: string) => void;
  onGroupByChange: (v: GroupBy) => void;
  onApply: () => void;
  loading: boolean;
}

const ReportsFilters = ({
  from,
  to,
  groupBy,
  showGroupBy = true,
  onFromChange,
  onToChange,
  onGroupByChange,
  onApply,
  loading,
}: Props) => {
  return (
    <div className="repCard repFiltersCard">
      <div className="repFilters">
        <div className="repField">
          <label>من تاريخ</label>
          <input
            type="date"
            value={from}
            onChange={(e) => onFromChange(e.target.value)}
          />
        </div>
        <div className="repField">
          <label>إلى تاريخ</label>
          <input
            type="date"
            value={to}
            onChange={(e) => onToChange(e.target.value)}
          />
        </div>
        {showGroupBy && (
        <div className="repField">
          <label>التجميع</label>
          <select
            value={groupBy}
            onChange={(e) => onGroupByChange(e.target.value as GroupBy)}
          >
            {groupByOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        )}
        <button
          type="button"
          className="repApplyBtn"
          onClick={onApply}
          disabled={loading}
        >
          {loading ? "جاري التحميل..." : "عرض التقرير"}
        </button>
      </div>
    </div>
  );
};

export default ReportsFilters;
