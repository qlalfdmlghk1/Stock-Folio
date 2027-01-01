import { useState, useCallback } from 'react';
import { AppButton, AppConfirmModal, AppTabs } from '@choi/ds';
import type { PortfolioStock, StockFormData, Market } from '@/types/stock';
import { usePortfolio } from '@/hooks/usePortfolio';
import StockForm from '@/components/portfolio/StockForm';
import USPortfolioSection from '@/components/portfolio/USPortfolioSection';
import KRPortfolioSection from '@/components/portfolio/KRPortfolioSection';
import MarketStatusIndicator from '@/components/ui/MarketStatusIndicator';
import ErrorBoundary from '@/components/ui/ErrorBoundary';
import OfflineBanner from '@/components/ui/OfflineBanner';

const MARKET_TABS = [
  { value: 'US', label: '미국 주식' },
  { value: 'KR', label: '한국 주식' },
];

function App() {
  const [activeMarket, setActiveMarket] = useState<Market>('US');
  const [showForm, setShowForm] = useState(false);
  const [editingStock, setEditingStock] = useState<PortfolioStock | undefined>();
  const [deletingStock, setDeletingStock] = useState<PortfolioStock | undefined>();

  const { stocks, add, update, remove } = usePortfolio(activeMarket);

  /** 종목 등록 */
  const handleAdd = useCallback(
    (data: StockFormData) => {
      add(data);
      setShowForm(false);
    },
    [add],
  );

  /** 종목 수정 */
  const handleEdit = useCallback((stock: PortfolioStock) => {
    setEditingStock(stock);
    setShowForm(true);
  }, []);

  /** 종목 수정 제출 */
  const handleUpdate = useCallback(
    (data: StockFormData) => {
      if (editingStock) {
        update(editingStock.id, data);
        setEditingStock(undefined);
        setShowForm(false);
      }
    },
    [editingStock, update],
  );

  /** 종목 삭제 요청 — 확인 모달을 연다 */
  const handleDelete = useCallback(
    (id: string) => setDeletingStock(stocks.find((stock) => stock.id === id)),
    [stocks],
  );

  /** 종목 삭제 확정 */
  const handleDeleteConfirm = useCallback(() => {
    if (deletingStock) {
      remove(deletingStock.id);
      setDeletingStock(undefined);
    }
  }, [deletingStock, remove]);

  /** 폼 닫기 */
  const handleCancel = useCallback(() => {
    setShowForm(false);
    setEditingStock(undefined);
  }, []);

  /** 탭 전환 시 폼 닫기 */
  const handleTabChange = useCallback((market: Market) => {
    setActiveMarket(market);
    setShowForm(false);
    setEditingStock(undefined);
  }, []);

  return (
    <div className="min-h-screen">
      {/* 네트워크 오프라인 배너 */}
      <OfflineBanner />

      {/* 헤더 */}
      <header className="border-b border-line px-4 py-4 sm:px-6">
        <div className="mx-auto flex max-w-4xl items-center justify-between">
          <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight">
            <img src="/favicon.svg" alt="" width={28} height={28} />
            StockFolio
          </h1>
          <MarketStatusIndicator market={activeMarket} />
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
        {/* 미국/한국 탭 */}
        <AppTabs
          className="mb-6"
          label="시장 선택"
          items={MARKET_TABS}
          value={activeMarket}
          onChange={(value) => handleTabChange(value as Market)}
          actions={
            !showForm && (
              <AppButton size="sm" onClick={() => setShowForm(true)}>
                종목 등록
              </AppButton>
            )
          }
        />

        {/* 등록/수정 폼 */}
        {showForm && (
          <div className="mb-6">
            <StockForm
              market={activeMarket}
              editingStock={editingStock}
              onSubmit={editingStock ? handleUpdate : handleAdd}
              onCancel={handleCancel}
            />
          </div>
        )}

        {/* [의사결정] 포트폴리오 섹션을 ErrorBoundary로 격리 — 차트/데이터 에러가 앱 전체를 중단시키지 않도록 */}
        <ErrorBoundary>
          {activeMarket === 'US' ? (
            <USPortfolioSection
              stocks={stocks}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          ) : (
            <KRPortfolioSection
              stocks={stocks}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          )}
        </ErrorBoundary>
      </main>

      <AppConfirmModal
        open={!!deletingStock}
        onClose={() => setDeletingStock(undefined)}
        onConfirm={handleDeleteConfirm}
        title={`${deletingStock?.name ?? ''} 종목을 삭제할까요?`}
        description="등록한 수량과 매입가도 함께 지워져요."
        confirmLabel="삭제하기"
        tone="danger"
      />
    </div>
  );
}

export default App;
