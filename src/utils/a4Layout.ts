import type { A4LayoutConfig } from '../types/card';

export interface GridDimensions {
  cols: number;
  rows: number;
  pageWidthMm: number;
  pageHeightMm: number;
}

export interface CardSlotGeometry extends GridDimensions {
  cardWidthMm: number;
  cardHeightMm: number;
  startXMm: number;
  startYMm: number;
  stepXMm: number;
  stepYMm: number;
}

export function clampPercentage(value: number, min = 0, max = 100): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function getGridDimensions(
  cardsPerPage: A4LayoutConfig['cardsPerPage'],
  orientation: A4LayoutConfig['orientation'],
): GridDimensions {
  const isPortrait = orientation === 'portrait';
  const pageWidthMm = isPortrait ? 210 : 297;
  const pageHeightMm = isPortrait ? 297 : 210;

  let cols = 2;
  let rows = 3;

  switch (cardsPerPage) {
    case 2:
      cols = isPortrait ? 1 : 2;
      rows = isPortrait ? 2 : 1;
      break;
    case 4:
      cols = 2;
      rows = 2;
      break;
    case 6:
      cols = isPortrait ? 2 : 3;
      rows = isPortrait ? 3 : 2;
      break;
    case 8:
      cols = isPortrait ? 2 : 4;
      rows = isPortrait ? 4 : 2;
      break;
  }

  return { cols, rows, pageWidthMm, pageHeightMm };
}

export function calculateCardSlotGeometry(
  layout: A4LayoutConfig,
  cardAspectRatio: number,
): CardSlotGeometry {
  const safeRatio = cardAspectRatio > 0.1 && Number.isFinite(cardAspectRatio) ? cardAspectRatio : 1.75;
  const { cols, rows, pageWidthMm, pageHeightMm } = getGridDimensions(
    layout.cardsPerPage,
    layout.orientation,
  );

  const usableWidth = Math.max(20, pageWidthMm - layout.marginMm * 2 - layout.gapMm * (cols - 1));
  const usableHeight = Math.max(20, pageHeightMm - layout.marginMm * 2 - layout.gapMm * (rows - 1));

  const maxSlotW = usableWidth / cols;
  const maxSlotH = usableHeight / rows;

  let cardWidthMm = maxSlotW;
  let cardHeightMm = cardWidthMm / safeRatio;

  if (cardHeightMm > maxSlotH) {
    cardHeightMm = maxSlotH;
    cardWidthMm = cardHeightMm * safeRatio;
  }

  const totalGridW = cardWidthMm * cols + layout.gapMm * (cols - 1);

  const startXMm = (pageWidthMm - totalGridW) / 2;
  const startYMm = layout.marginMm;

  return {
    cols,
    rows,
    pageWidthMm,
    pageHeightMm,
    cardWidthMm,
    cardHeightMm,
    startXMm,
    startYMm,
    stepXMm: cardWidthMm + layout.gapMm,
    stepYMm: cardHeightMm + layout.gapMm,
  };
}

export function paginateItems<T>(items: T[], perPage: number): T[][] {
  if (perPage <= 0 || items.length === 0) return [];
  const pages: T[][] = [];
  for (let i = 0; i < items.length; i += perPage) {
    pages.push(items.slice(i, i + perPage));
  }
  return pages;
}
