import type { ReactNode } from 'react';

interface EmptyStateProps {
  children: ReactNode;
}

/** 데이터가 없거나 선택 전일 때 영역을 채우는 안내 문구 */
export default function EmptyState({ children }: EmptyStateProps) {
  return (
    <div className="flex h-64 items-center justify-center text-center">
      <p className="cds-text-body-sm text-ink-muted">{children}</p>
    </div>
  );
}
