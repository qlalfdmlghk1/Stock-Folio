import { useState, useCallback, useEffect, useRef } from 'react';
import { AppButton, AppCard, AppCardHeader, AppTextInput } from '@choi/ds';
import type { PortfolioStock, StockFormData, Market } from '@/types/stock';
import { searchKrxStocks } from '@/services/krxApi';
import type { KrxSearchResult } from '@/services/krxApi';
import { useDebounce } from '@/hooks/useDebounce';

/** 필드별 인라인 에러 타입 */
interface FieldErrors {
  symbol?: string;
  name?: string;
  quantity?: string;
  avgPrice?: string;
}

interface StockFormProps {
  market: Market;
  /** 수정 모드일 때 기존 종목 데이터 */
  editingStock?: PortfolioStock;
  onSubmit: (data: StockFormData) => void;
  onCancel: () => void;
}

/**
 * 종목 등록/수정 폼
 * [의사결정] 한국 주식은 종목명 검색 → 자동완성 → 종목코드 자동 입력
 * [의사결정] 디바운스 300ms 적용 — API 호출 최소화
 */
export default function StockForm({
  market,
  editingStock,
  onSubmit,
  onCancel,
}: StockFormProps) {
  const [symbol, setSymbol] = useState(editingStock?.symbol ?? '');
  const [name, setName] = useState(editingStock?.name ?? '');
  const [quantity, setQuantity] = useState(editingStock?.quantity.toString() ?? '');
  const [avgPrice, setAvgPrice] = useState(editingStock?.avgPrice.toString() ?? '');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  // 한국 주식 종목명 검색 자동완성
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<KrxSearchResult[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [lastSearchedQuery, setLastSearchedQuery] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  const debouncedQuery = useDebounce(searchQuery, 300);
  const isEdit = !!editingStock;

  // 검색 중 여부: 디바운스 대기 중이거나 아직 결과가 도착하지 않은 상태
  const isSearching = market === 'KR' && searchQuery.length >= 1 && debouncedQuery !== lastSearchedQuery;

  // [의사결정] 디바운스된 검색어가 변경되면 API 호출
  useEffect(() => {
    if (market !== 'KR' || !debouncedQuery || debouncedQuery.length < 1) {
      return;
    }

    let cancelled = false;

    searchKrxStocks(debouncedQuery).then((results) => {
      if (!cancelled) {
        setSearchResults(results);
        setShowDropdown(results.length > 0);
        setLastSearchedQuery(debouncedQuery);
      }
    });

    return () => { cancelled = true; };
  }, [debouncedQuery, market]);

  // 드롭다운 외부 클릭 시 닫기
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  /** 검색 결과에서 종목 선택 시 종목코드 + 종목명 자동 입력 */
  function handleSelectStock(result: KrxSearchResult) {
    setSymbol(result.symbol);
    setName(result.name);
    setSearchQuery(result.name);
    setShowDropdown(false);
    setFieldErrors((prev) => ({ ...prev, symbol: undefined, name: undefined }));
  }

  /** [예외처리] 종목 코드 유효성 — 시장별 형식 검증 */
  const validateSymbol = useCallback((value: string): string | undefined => {
    if (!value.trim()) return '종목 코드를 입력해 주세요.';
    if (market === 'US' && !/^[A-Za-z]{1,5}$/.test(value.trim())) {
      return '미국 주식 코드는 영문 1~5자리예요. (예: AAPL, MSFT)';
    }
    if (market === 'KR' && !/^\d{6}$/.test(value.trim())) {
      return '한국 주식 코드는 숫자 6자리예요. (예: 005930, 000660)';
    }
    return undefined;
  }, [market]);

  /** 심볼 입력 변경 핸들러 — 입력 시 즉각 인라인 피드백 */
  function handleSymbolChange(value: string) {
    setSymbol(value);
    const err = validateSymbol(value);
    setFieldErrors((prev) => ({ ...prev, symbol: err }));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const errors: FieldErrors = {};

    const symbolErr = validateSymbol(symbol);
    if (symbolErr) errors.symbol = symbolErr;
    if (!name.trim()) errors.name = '종목명을 입력해 주세요.';

    const qty = Number(quantity);
    if (!quantity || qty <= 0 || !Number.isInteger(qty)) {
      errors.quantity = '1 이상의 정수를 입력해 주세요.';
    }
    const price = Number(avgPrice);
    if (!avgPrice || price <= 0) {
      errors.avgPrice = '0보다 큰 값을 입력해 주세요.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    onSubmit({
      symbol: market === 'US' ? symbol.trim().toUpperCase() : symbol.trim(),
      name: name.trim(),
      quantity: qty,
      avgPrice: price,
      market,
    });
  }

  return (
    <AppCard as="section">
      <AppCardHeader title={isEdit ? '종목 수정' : '종목 등록'} />
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {/* 한국 주식: 종목명 검색 자동완성 */}
        {market === 'KR' && !isEdit && (
          <div ref={dropdownRef} className="relative">
            <AppTextInput
              label="종목 검색"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                // 검색어를 지우면 선택한 종목도 초기화
                if (!e.target.value) {
                  setSymbol('');
                  setName('');
                }
              }}
              onFocus={() => {
                if (searchResults.length > 0) setShowDropdown(true);
              }}
              placeholder="예: 삼성"
              helperText={isSearching ? '검색하고 있어요.' : undefined}
              autoComplete="off"
              fullWidth
            />

            {/* 자동완성 드롭다운 */}
            {showDropdown && searchResults.length > 0 && (
              <ul className="absolute z-(--z-popover) mt-1 max-h-48 w-full overflow-y-auto rounded-md border border-line bg-surface p-1 shadow-md">
                {searchResults.map((result) => (
                  <li key={result.symbol}>
                    <button
                      type="button"
                      onClick={() => handleSelectStock(result)}
                      className="cds-text-label flex w-full cursor-pointer items-center justify-between rounded-sm px-3 py-2 text-left hover:bg-surface-hover focus-visible:bg-surface-hover"
                    >
                      <span>{result.name}</span>
                      <span className="cds-text-caption text-ink-muted">{result.symbol} · {result.market}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <AppTextInput
            label="종목 코드"
            value={symbol}
            onChange={(e) => handleSymbolChange(e.target.value)}
            placeholder={market === 'KR' ? '예: 005930' : '예: AAPL'}
            disabled={isEdit}
            readOnly={market === 'KR' && !isEdit && !!symbol}
            autoCapitalize={market === 'US' ? 'characters' : undefined}
            error={fieldErrors.symbol}
            fullWidth
          />

          <AppTextInput
            label="종목명"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setFieldErrors((prev) => ({ ...prev, name: undefined }));
            }}
            placeholder={market === 'KR' ? '예: 삼성전자' : '예: Apple'}
            readOnly={market === 'KR' && !isEdit && !!name}
            error={fieldErrors.name}
            fullWidth
          />

          <AppTextInput
            label="수량"
            type="number"
            inputMode="numeric"
            value={quantity}
            onChange={(e) => {
              setQuantity(e.target.value);
              setFieldErrors((prev) => ({ ...prev, quantity: undefined }));
            }}
            placeholder="0"
            min="1"
            step="1"
            suffix="주"
            error={fieldErrors.quantity}
            fullWidth
          />

          <AppTextInput
            label="매입가"
            type="number"
            inputMode="decimal"
            value={avgPrice}
            onChange={(e) => {
              setAvgPrice(e.target.value);
              setFieldErrors((prev) => ({ ...prev, avgPrice: undefined }));
            }}
            placeholder="0"
            min="0"
            step={market === 'US' ? '0.01' : '1'}
            suffix={market === 'US' ? '달러' : '원'}
            error={fieldErrors.avgPrice}
            fullWidth
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <AppButton variant="secondary" type="button" onClick={onCancel}>
            취소
          </AppButton>
          <AppButton type="submit">{isEdit ? '저장' : '등록'}</AppButton>
        </div>
      </form>
    </AppCard>
  );
}
