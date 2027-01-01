import { useState, useCallback, useMemo } from 'react';
import type { PortfolioStock, StockFormData, Market } from '@/types/stock';
import {
  loadPortfolio,
  addStock,
  updateStock,
  removeStock,
} from '@/store/portfolioStore';

/**
 * 포트폴리오 CRUD를 React 상태와 동기화하는 훅
 * [의사결정] localStorage 직접 접근 대신 store 함수를 래핑하여 React 리렌더링 보장
 */
export function usePortfolio(market?: Market) {
  const [allStocks, setAllStocks] = useState<PortfolioStock[]>(loadPortfolio);

  // [트러블슈팅] 탭 전환 시 이전 시장 종목이 그대로 표시됨
  // → useState 초기값은 첫 렌더링에만 계산되어 market 변경이 반영되지 않음
  // → 전체 종목을 상태로 두고 market 필터링은 렌더링 시점에 파생
  const stocks = useMemo(
    () => (market ? allStocks.filter((stock) => stock.market === market) : allStocks),
    [allStocks, market],
  );

  /** localStorage에서 최신 상태를 다시 읽어와 React 상태에 반영 */
  const refresh = useCallback(() => {
    setAllStocks(loadPortfolio());
  }, []);

  /** 종목 추가 후 상태 갱신 */
  const add = useCallback(
    (data: StockFormData) => {
      addStock(data);
      refresh();
    },
    [refresh],
  );

  /** 종목 수정 후 상태 갱신 */
  const update = useCallback(
    (id: string, data: Partial<StockFormData>) => {
      updateStock(id, data);
      refresh();
    },
    [refresh],
  );

  /** 종목 삭제 후 상태 갱신 */
  const remove = useCallback(
    (id: string) => {
      removeStock(id);
      refresh();
    },
    [refresh],
  );

  return { stocks, add, update, remove, refresh } as const;
}
