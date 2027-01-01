import { memo } from 'react';
import { formatPercent } from '@/utils/formatter';

interface ProfitBadgeProps {
  value: number;
}

/**
 * 수익률을 색상 뱃지로 표시하는 컴포넌트
 * [의사결정] 한국식 색상 — 수익 빨강(up), 손실 파랑(down)
 * [성능] React.memo 적용 — value가 변경될 때만 리렌더링
 */
const ProfitBadge = memo(function ProfitBadge({ value }: ProfitBadgeProps) {
  return (
    <span
      className={`inline-block rounded-sm px-1.5 py-0.5 text-[13px] leading-5 font-semibold tabular-nums ${
        value >= 0 ? 'bg-up-soft text-up' : 'bg-down-soft text-down'
      }`}
    >
      {formatPercent(value)}
    </span>
  );
});

export default ProfitBadge;
