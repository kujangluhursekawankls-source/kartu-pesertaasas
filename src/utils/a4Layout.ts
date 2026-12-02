import {
  CARD_PHYSICAL_HEIGHT_MM,
  CARD_PHYSICAL_WIDTH_MM,
  type A4LayoutConfig,
} from '../types/card';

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
  let rows = 5;

  switch (cardsPerPage) {
    case 6:
      cols = isPortrait ? 2 : 3;
      rows = isPortrait ? 3 : 2;
      break;
    case 8:
      cols = isPortrait ? 2 : 4;
      rows = isPortrait ? 4 : 2;
      break;
    case 9:
      cols = 3;
      rows = 3;
      break;
    case 10:
      cols = isPortrait ? 2 : 5;
      rows = isPortrait ? 5 : 2;
      break;
    case 12:
      cols = isPortrait ? 3 : 4;
      rows = isPortrait ? 4 : 3;
      break;
    case 15:
      cols = isPortrait ? 3 : 5;
      rows = isPortrait ? 5 : 3;
      break;
    case 16:
      cols = 4;
      rows = 4;
      break;
    case 18:
      cols = isPortrait ? 3 : 6;
      rows = isPortrait ? 6 : 3;
      break;
    case 20:
      cols = isPortrait ? 4 : 5;
      rows = isPortrait ? 5 : 4;
      break;
    case 24:
      cols = isPortrait ? 4 : 6;
      rows = isPortrait ? 6 : 4;
      break;
  }

  return { cols, rows, pageWidthMm, pageHeightMm };
}

/**
 * Computes card slots on A4 paper:
 * - For layouts up to 10 (Portrait 2x5) or 9 (Landscape 3x3), keeps exact 8.5 x 5.5 cm (85 x 55 mm).
 * - For high-density paper-saving grids (12, 15, 16, 18, 20, 24 per A4), scales cards proportionally to fit cleanly inside A4 bounds.
 * - Always top-aligns rows at marginMm to avoid large empty top gaps on A4 sheets.
 */
export function calculateCardSlotGeometry(
  layout: A4LayoutConfig,
  cardAspectRatio: number,
): CardSlotGeometry {
  const safeRatio =
    cardAspectRatio > 0.1 && Number.isFinite(cardAspectRatio)
      ? cardAspectRatio
      : CARD_PHYSICAL_WIDTH_MM / CARD_PHYSICAL_HEIGHT_MM;

  const { cols, rows, pageWidthMm, pageHeightMm } = getGridDimensions(
    layout.cardsPerPage,
    layout.orientation,
  );

  const usableWidth = Math.max(20, pageWidthMm - layout.marginMm * 2 - layout.gapMm * (cols - 1));
  const usableHeight = Math.max(20, pageHeightMm - layout.marginMm * 2 - layout.gapMm * (rows - 1));

  const maxSlotW = usableWidth / cols;
  const maxSlotH = usableHeight / rows;

  let cardWidthMm = Math.min(CARD_PHYSICAL_WIDTH_MM, maxSlotW);
  let cardHeightMm = cardWidthMm / safeRatio;

  if (cardHeightMm > maxSlotH) {
    cardHeightMm = maxSlotH;
    cardWidthMm = cardHeightMm * safeRatio;
  }

  const totalGridW = cardWidthMm * cols + layout.gapMm * (cols - 1);
  const startXMm = Math.max(layout.marginMm, (pageWidthMm - totalGridW) / 2);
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
