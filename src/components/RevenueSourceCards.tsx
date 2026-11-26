import { CSSProperties } from "react";
import {
  RevenueSource,
  SourceTotal,
  findSource,
  growthText,
  growthTone,
  pct,
  revenueSources,
  sourceMeta,
} from "../utils/revenueUtils";
import "../assets/css/revenue.css";

interface Props {
  total: number;
  bySource: SourceTotal[];
  totalLabel?: string;
  totalSub?: string;
  totalGrowth?: number | null;
  // لو موجودة: الكروت بتبقى فلتر (الضغط عليها يفلتر السجل)
  active?: RevenueSource | null;
  onSelect?: (s: RevenueSource | null) => void;
}

const RevenueSourceCards = ({
  total,
  bySource,
  totalLabel = "إجمالي الإيراد",
  totalSub,
  totalGrowth,
  active,
  onSelect,
}: Props) => {
  const clickable = !!onSelect;

  return (
    <div className="revSourceGrid">
      {clickable ? (
        <button
          type="button"
          className={`revCard total ${active == null ? "active" : ""}`}
          onClick={() => onSelect?.(null)}
        >
          <TotalBody
            total={total}
            label={totalLabel}
            sub={totalSub}
            growth={totalGrowth}
            bySource={bySource}
          />
        </button>
      ) : (
        <div className="revCard total">
          <TotalBody
            total={total}
            label={totalLabel}
            sub={totalSub}
            growth={totalGrowth}
            bySource={bySource}
          />
        </div>
      )}

      {revenueSources.map((src) => {
        const s = findSource(bySource, src);
        const meta = sourceMeta[src];
        const style = { "--rev-color": meta.color } as CSSProperties;
        const body = (
          <>
            <span className="revLabel">
              <span className="revDot" />
              {meta.label}
            </span>
            <span className="revValue">
              {Math.round(s?.amount ?? 0).toLocaleString("ar-EG")}
              <small>ج.م</small>
            </span>
            <div className="revShare" aria-hidden="true">
              <span style={{ width: `${s?.percent ?? 0}%` }} />
            </div>
            <span className="revSub">
              <span>{pct(s?.percent ?? 0)} من الإجمالي</span>
              <span>· {(s?.count ?? 0).toLocaleString("ar-EG")} عملية</span>
              {!!s?.refunds && (
                <span style={{ color: "var(--danger)" }}>
                  · مرتجع {Math.round(s.refunds).toLocaleString("ar-EG")}
                </span>
              )}
              {s?.growth !== undefined && (
                <span className={`revGrowth ${growthTone(s.growth)}`}>
                  {growthText(s.growth)}
                </span>
              )}
            </span>
          </>
        );
        return clickable ? (
          <button
            type="button"
            key={src}
            className={`revCard ${active === src ? "active" : ""}`}
            style={style}
            onClick={() => onSelect?.(active === src ? null : src)}
            aria-pressed={active === src}
          >
            {body}
          </button>
        ) : (
          <div key={src} className="revCard" style={style}>
            {body}
          </div>
        );
      })}
    </div>
  );
};

const TotalBody = ({
  total,
  label,
  sub,
  growth,
  bySource,
}: {
  total: number;
  label: string;
  sub?: string;
  growth?: number | null;
  bySource: SourceTotal[];
}) => (
  <>
    <span className="revLabel">{label}</span>
    <span className="revValue">
      {Math.round(total).toLocaleString("ar-EG")}
      <small>ج.م</small>
    </span>
    <div className="revSplitBar" aria-hidden="true">
      {revenueSources.map((src) => (
        <span
          key={src}
          style={{
            width: `${findSource(bySource, src)?.percent ?? 0}%`,
            backgroundColor: sourceMeta[src].color,
          }}
        />
      ))}
    </div>
    <span className="revSub">
      {sub}
      {growth != null && (
        <span className={`revGrowth ${growthTone(growth)}`}>
          {growthText(growth)}
        </span>
      )}
    </span>
  </>
);

export default RevenueSourceCards;
