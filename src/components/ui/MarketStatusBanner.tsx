import React from 'react';
import { AppAlert } from '@choi/ds';
import type { Market } from '@/types/stock';
import type { MarketStatus } from '@/hooks/useMarketStatus';
import type { WsConnectionStatus } from '@/hooks/useWebSocket';

interface MarketStatusBannerProps {
  market: Market;
  marketStatus: MarketStatus;
  /** WebSocket 연결 상태 — US 탭에서만 사용 */
  wsStatus?: WsConnectionStatus;
}

const WS_STATUS_TEXT: Record<Exclude<WsConnectionStatus, 'connected'>, string> = {
  connecting: '실시간 시세에 연결하고 있어요.',
  reconnecting: '실시간 연결을 다시 시도하고 있어요. 그동안 5초마다 시세를 갱신해요.',
  disconnected: '실시간 연결이 끊겼어요. 5초마다 시세를 갱신해요.',
};

/**
 * 장 마감 / WebSocket 상태 배너
 * [의사결정] 장외 시간에는 "장 마감" 배너 표시 — 사용자에게 표시 가격이 실시간이 아님을 명확히 전달
 * [의사결정] WebSocket 단절 시 "폴링 전환" 안내 — 데이터는 계속 갱신됨을 알림
 */
function MarketStatusBanner({ market, marketStatus, wsStatus }: MarketStatusBannerProps) {
  // 장 마감 배너
  if (!marketStatus.isOpen) {
    return (
      <AppAlert
        tone="neutral"
        title={`${market === 'US' ? 'NYSE/NASDAQ' : 'KRX'} ${marketStatus.label}`}
      >
        표시된 가격은 마지막 거래 종가예요.
      </AppAlert>
    );
  }

  // 장중인데 WebSocket 단절 → 폴링 전환 안내 (US 탭만)
  if (market === 'US' && wsStatus && wsStatus !== 'connected') {
    return <AppAlert tone="info">{WS_STATUS_TEXT[wsStatus]}</AppAlert>;
  }

  // 장중 + WebSocket 정상 → 배너 없음
  return null;
}

export default React.memo(MarketStatusBanner);
