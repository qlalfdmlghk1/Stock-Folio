/** ECharts option에 넣을 디자인 시스템 색상 */
export interface ChartTheme {
  surface: string;
  line: string;
  ink: string;
  inkMuted: string;
  brand: string;
  up: string;
  down: string;
  fontFamily: string;
}

/**
 * 종목 구분용 색상 (파이차트)
 * [의사결정] 수익 빨강·손실 파랑과 혼동되는 색은 제외 — 비중 색을 등락으로 오해하지 않도록
 * 앞 5색은 색각 이상(CVD) 구분 검증 통과, 6번째부터는 같은 색상의 밝은 단계
 */
export const CATEGORY_COLORS = [
  '#34568f', '#0d9488', '#d97706', '#db2777', '#65a30d',
  '#93a9d1', '#6fc7bd', '#eeb566', '#ee93bd', '#aecf72',
];

/**
 * 현재 테마의 CSS 토큰을 읽어 차트 색상으로 반환
 * [의사결정] ECharts는 canvas에 그려 CSS 변수를 해석하지 못하므로 계산된 값을 전달
 */
export function getChartTheme(): ChartTheme {
  const styles = getComputedStyle(document.documentElement);
  const token = (name: string) => styles.getPropertyValue(name).trim();

  return {
    surface: token('--surface'),
    line: token('--line'),
    ink: token('--ink'),
    inkMuted: token('--ink-muted'),
    brand: token('--brand'),
    up: token('--up'),
    down: token('--down'),
    fontFamily: token('--font-sans'),
  };
}

/** #rrggbb 색상에 투명도를 적용 */
export function withAlpha(hex: string, alpha: number): string {
  const value = Math.round(alpha * 255).toString(16).padStart(2, '0');
  return `${hex}${value}`;
}

/** 차트 공통 툴팁 스타일 */
export function getTooltipStyle(theme: ChartTheme) {
  return {
    backgroundColor: theme.surface,
    borderColor: theme.line,
    textStyle: { color: theme.ink, fontSize: 12, fontFamily: theme.fontFamily },
  };
}
