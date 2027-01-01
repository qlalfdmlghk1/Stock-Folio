import { memo, useMemo } from 'react';
import { AppButton, AppCard, AppCardHeader, AppStatCard, AppTable } from '@choi/ds';
import type { TableColumn } from '@choi/ds';
import type { PortfolioStock, Market } from '@/types/stock';
import { formatCurrency } from '@/utils/formatter';
import {
  calcReturnRate,
  calcProfitLoss,
  calcMarketValue,
  calcTotalCost,
  calcPortfolioReturnRate,
} from '@/utils/calculator';
import ProfitBadge from './ProfitBadge';

/** 테이블 한 행 — 보유 종목 + 현재가 기준 계산값 */
interface PortfolioRow {
  id: string;
  stock: PortfolioStock;
  currentPrice: number;
  profitLoss: number;
  returnRate: number;
}

interface PortfolioTableProps {
  stocks: PortfolioStock[];
  market: Market;
  /** 종목별 현재가 맵 — key: symbol */
  priceMap: Record<string, number>;
  onEdit: (stock: PortfolioStock) => void;
  onDelete: (id: string) => void;
}

/**
 * 포트폴리오 종목 테이블
 * [성능] React.memo 적용 — stocks, priceMap이 변경될 때만 리렌더링
 * [의사결정] 한국식 색상 적용 (수익 빨강, 손실 파랑)
 */
const PortfolioTable = memo(function PortfolioTable({
  stocks,
  market,
  priceMap,
  onEdit,
  onDelete,
}: PortfolioTableProps) {
  // [성능] useMemo — 가격 변경 시에만 요약 데이터 재계산
  const summary = useMemo(() => {
    let totalCost = 0;
    let totalMarketValue = 0;
    let totalProfitLoss = 0;

    stocks.forEach((stock) => {
      const currentPrice = priceMap[stock.symbol] ?? stock.avgPrice;
      totalCost += calcTotalCost(stock.avgPrice, stock.quantity);
      totalMarketValue += calcMarketValue(currentPrice, stock.quantity);
      totalProfitLoss += calcProfitLoss(currentPrice, stock.avgPrice, stock.quantity);
    });

    return {
      totalCost,
      totalMarketValue,
      totalProfitLoss,
      totalReturnRate: calcPortfolioReturnRate(totalProfitLoss, totalCost),
    };
  }, [stocks, priceMap]);

  // [성능] useMemo — 개별 행의 수익률/손익 계산을 가격 변경 시에만 수행
  const rowData = useMemo<PortfolioRow[]>(() => {
    return stocks.map((stock) => {
      const currentPrice = priceMap[stock.symbol] ?? stock.avgPrice;
      const profitLoss = calcProfitLoss(currentPrice, stock.avgPrice, stock.quantity);
      const returnRate = calcReturnRate(currentPrice, stock.avgPrice);
      return { id: stock.id, stock, currentPrice, profitLoss, returnRate };
    });
  }, [stocks, priceMap]);

  const columns = useMemo<TableColumn<PortfolioRow>[]>(
    () => [
      {
        key: 'symbol',
        header: '종목',
        render: ({ stock }) => (
          <div className="py-2">
            <div className="font-semibold">{stock.symbol}</div>
            <div className="cds-text-caption text-ink-muted">{stock.name}</div>
          </div>
        ),
      },
      {
        key: 'currentPrice',
        header: '현재가',
        align: 'right',
        numeric: true,
        render: ({ currentPrice }) => formatCurrency(currentPrice, market),
      },
      {
        key: 'avgPrice',
        header: '매입가',
        align: 'right',
        numeric: true,
        render: ({ stock }) => (
          <span className="text-ink-muted">{formatCurrency(stock.avgPrice, market)}</span>
        ),
      },
      {
        key: 'quantity',
        header: '수량',
        align: 'right',
        numeric: true,
        render: ({ stock }) => `${stock.quantity.toLocaleString()}주`,
      },
      {
        key: 'profitLoss',
        header: '평가손익',
        align: 'right',
        numeric: true,
        render: ({ profitLoss }) => (
          <span className={`font-semibold ${getProfitColor(profitLoss)}`}>
            {formatCurrency(profitLoss, market)}
          </span>
        ),
      },
      {
        key: 'returnRate',
        header: '수익률',
        align: 'right',
        numeric: true,
        render: ({ returnRate }) => <ProfitBadge value={returnRate} />,
      },
      {
        key: 'actions',
        header: '관리',
        align: 'center',
        render: ({ stock }) => (
          <div className="flex justify-center gap-1">
            <AppButton size="sm" variant="ghost" aria-label={`${stock.name} 수정`} onClick={() => onEdit(stock)}>
              수정
            </AppButton>
            <AppButton size="sm" variant="ghost" aria-label={`${stock.name} 삭제`} onClick={() => onDelete(stock.id)}>
              삭제
            </AppButton>
          </div>
        ),
      },
    ],
    [market, onEdit, onDelete],
  );

  if (stocks.length === 0) {
    return (
      <AppCard padding="lg">
        <AppCardHeader
          title="아직 등록한 종목이 없어요"
          description="종목을 등록하면 수익률과 비중을 볼 수 있어요."
        />
      </AppCard>
    );
  }

  return (
    <div className="space-y-4">
      {/* 요약 카드 */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <AppStatCard label="총 매입금액" value={formatCurrency(summary.totalCost, market)} />
        <AppStatCard label="총 평가금액" value={formatCurrency(summary.totalMarketValue, market)} />
        <AppStatCard
          label="총 평가손익"
          value={
            <span className={getProfitColor(summary.totalProfitLoss)}>
              {formatCurrency(summary.totalProfitLoss, market)}
            </span>
          }
          caption={<ProfitBadge value={summary.totalReturnRate} />}
        />
      </div>

      {/* 종목 리스트 — [성능] useMemo로 미리 계산된 행 데이터 사용 */}
      <AppTable columns={columns} rows={rowData} caption="보유 종목" />
    </div>
  );
});

/** 손익 부호에 따른 글자색 — 수익 빨강, 손실 파랑 */
function getProfitColor(profitLoss: number): string {
  return profitLoss >= 0 ? 'text-up' : 'text-down';
}

export default PortfolioTable;
