import { useState, useMemo } from 'react';
import { AppAlert, AppCard, AppCardHeader, AppSelect } from '@choi/ds';
import type { PortfolioStock, PieChartItem, LineChartPoint, CandlestickData } from '@/types/stock';
import { isKrxMarketOpen } from '@/services/mockKrx';
import { useKrxStockPrice } from '@/hooks/useKrxStockPrice';
import { useStockCandles } from '@/hooks/useStockCandles';
import { useMultipleCandles } from '@/hooks/useMultipleCandles';
import { calcMarketValue } from '@/utils/calculator';
import { buildPortfolioHistoryFromMap } from '@/utils/portfolioHistory';
import PortfolioTable from '@/components/portfolio/PortfolioTable';
import PieChart from '@/components/charts/PieChart';
import LineChart from '@/components/charts/LineChart';
import CandlestickChart from '@/components/charts/CandlestickChart';
import EmptyState from '@/components/ui/EmptyState';
import ErrorBoundary from '@/components/ui/ErrorBoundary';

/**
 * 한국 주식 포트폴리오 섹션
 * [의사결정] 공공데이터포털 API로 실제 시세 조회 — API 실패 시 Mock fallback
 * [의사결정] 차트 3종 통합 — 파이(비중) + 라인(손익 추이) + 캔들스틱(종목 클릭 시)
 */
export default function KRPortfolioSection({
  stocks,
  onEdit,
  onDelete,
}: {
  stocks: PortfolioStock[];
  onEdit: (stock: PortfolioStock) => void;
  onDelete: (id: string) => void;
}) {
  const [selectedSymbol, setSelectedSymbol] = useState<string>('');

  // [의사결정] 최대 10개 종목까지 개별 쿼리로 시세 조회 (TanStack Query 캐시 관리)
  const limited = stocks.slice(0, 10);
  const q0 = useKrxStockPrice(limited[0]?.symbol ?? '');
  const q1 = useKrxStockPrice(limited[1]?.symbol ?? '');
  const q2 = useKrxStockPrice(limited[2]?.symbol ?? '');
  const q3 = useKrxStockPrice(limited[3]?.symbol ?? '');
  const q4 = useKrxStockPrice(limited[4]?.symbol ?? '');
  const q5 = useKrxStockPrice(limited[5]?.symbol ?? '');
  const q6 = useKrxStockPrice(limited[6]?.symbol ?? '');
  const q7 = useKrxStockPrice(limited[7]?.symbol ?? '');
  const q8 = useKrxStockPrice(limited[8]?.symbol ?? '');
  const q9 = useKrxStockPrice(limited[9]?.symbol ?? '');
  const queries = [q0, q1, q2, q3, q4, q5, q6, q7, q8, q9];

  // 시세 데이터가 Mock인지 실제 API인지 판별
  const isMockData = useMemo(() => {
    const loadedQueries = limited.map((_, i) => queries[i]?.data).filter(Boolean);
    if (loadedQueries.length === 0) return false;
    return loadedQueries.some((result) => !result?.isRealData);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [limited.map((s) => s.symbol).join(','), ...queries.map((q) => q.data?.isRealData)]);

  const priceMap = useMemo(() => {
    const map: Record<string, number> = {};
    limited.forEach((stock, i) => {
      const quote = queries[i]?.data?.quote;
      if (quote) {
        map[stock.symbol] = quote.currentPrice;
      }
    });
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [limited.map((s) => s.symbol).join(','), ...queries.map((q) => q.data?.quote?.currentPrice)]);

  // 파이차트 데이터
  const pieData = useMemo<PieChartItem[]>(() => {
    return stocks
      .filter((s) => priceMap[s.symbol] !== undefined)
      .map((s) => ({
        name: s.name,
        symbol: s.symbol,
        value: calcMarketValue(priceMap[s.symbol], s.quantity),
      }));
  }, [stocks, priceMap]);

  // 캔들스틱 — 공공데이터포털 API (실패 시 Mock fallback)
  const { data: candleResult } = useStockCandles(selectedSymbol, 'KR');
  const candleData = useMemo<CandlestickData[]>(() => {
    return candleResult?.candles ?? [];
  }, [candleResult]);

  // 라인차트 — 전체 종목 캔들로 손익 역산
  const allCandleData = useMultipleCandles(
    stocks.map((s) => s.symbol),
    'KR',
  );

  const lineData = useMemo<LineChartPoint[]>(() => {
    return buildPortfolioHistoryFromMap(stocks, allCandleData);
  }, [stocks, allCandleData]);

  const selectedStock = stocks.find((s) => s.symbol === selectedSymbol);

  return (
    <div className="space-y-6">
      {!isKrxMarketOpen() && stocks.length > 0 && (
        <AppAlert tone="neutral">한국 장이 마감됐어요. 기준가를 보여드려요.</AppAlert>
      )}
      {isMockData && stocks.length > 0 && (
        <AppAlert tone="neutral">모의 데이터예요. 실제 값과 다를 수 있어요.</AppAlert>
      )}
      <PortfolioTable
        stocks={stocks}
        market="KR"
        priceMap={priceMap}
        onEdit={onEdit}
        onDelete={onDelete}
      />

      {/* 차트 섹션 */}
      {stocks.length > 0 && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <ErrorBoundary>
              <PieChart data={pieData} market="KR" />
            </ErrorBoundary>
            <ErrorBoundary>
              <LineChart data={lineData} market="KR" />
            </ErrorBoundary>
          </div>

          <AppCard as="section">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <AppCardHeader title="종목 일봉 차트" />
              <AppSelect
                aria-label="일봉 차트 종목"
                options={stocks.map((s) => ({
                  value: s.symbol,
                  label: `${s.name} (${s.symbol})`,
                }))}
                value={selectedSymbol || undefined}
                onChange={setSelectedSymbol}
                placeholder="종목 선택"
                size="sm"
              />
            </div>
            <ErrorBoundary>
              {selectedSymbol && candleData.length > 0 ? (
                <CandlestickChart
                  data={candleData}
                  symbol={selectedStock?.name ? `${selectedStock.name} (${selectedSymbol})` : selectedSymbol}
                  market="KR"
                />
              ) : (
                <EmptyState>종목을 선택하면 일봉 차트를 볼 수 있어요.</EmptyState>
              )}
            </ErrorBoundary>
          </AppCard>
        </div>
      )}
    </div>
  );
}
