import React from 'react';
import { AppBadge } from '@choi/ds';
import type { Market } from '@/types/stock';
import { useMarketStatus } from '@/hooks/useMarketStatus';

/**
 * 헤더의 장 상태 인디케이터
 * [의사결정] useMarketStatus 훅으로 미국/한국 장 상태를 1분 주기로 감지
 */
function MarketStatusIndicator({ market }: { market: Market }) {
  const { isOpen, label } = useMarketStatus(market);
  const marketLabel = market === 'US' ? 'NYSE' : 'KRX';

  return (
    <AppBadge tone={isOpen ? 'success' : 'neutral'} dot>
      {marketLabel} {label}
    </AppBadge>
  );
}

export default React.memo(MarketStatusIndicator);
