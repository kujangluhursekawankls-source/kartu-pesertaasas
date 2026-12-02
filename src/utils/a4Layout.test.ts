import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCardSlotGeometry,
  clampPercentage,
  getGridDimensions,
  paginateItems,
} from './a4Layout';

test('getGridDimensions returns expected rows and columns for A4 portrait and landscape', () => {
  assert.deepEqual(getGridDimensions(8, 'portrait'), {
    cols: 2,
    rows: 4,
    pageWidthMm: 210,
    pageHeightMm: 297,
  });
  assert.deepEqual(getGridDimensions(9, 'landscape'), {
    cols: 3,
    rows: 3,
    pageWidthMm: 297,
    pageHeightMm: 210,
  });
});

test('calculateCardSlotGeometry outputs exact 85 x 55 mm (8.5 x 5.5 cm) cards within A4 bounds', () => {
  const aspectRatio = 1700 / 1100; // 85 / 55
  const geo = calculateCardSlotGeometry(
    {
      cardsPerPage: 8,
      orientation: 'portrait',
      marginMm: 10,
      gapMm: 6,
      showCutLines: true,
    },
    aspectRatio,
  );

  assert.ok(Math.abs(geo.cardWidthMm - 85) < 0.01);
  assert.ok(Math.abs(geo.cardHeightMm - 55) < 0.01);

  const rightEdge = geo.startXMm + geo.cols * geo.cardWidthMm + (geo.cols - 1) * 6;
  const bottomEdge = geo.startYMm + geo.rows * geo.cardHeightMm + (geo.rows - 1) * 6;

  assert.ok(geo.startXMm >= 9.99);
  assert.ok(geo.startYMm >= 9.99);
  assert.ok(rightEdge <= 210 - 9.99);
  assert.ok(bottomEdge <= 297 - 9.99);
});

test('calculateCardSlotGeometry outputs exact 85 x 55 mm for 9 cards on A4 landscape', () => {
  const aspectRatio = 85 / 55;
  const geo = calculateCardSlotGeometry(
    {
      cardsPerPage: 9,
      orientation: 'landscape',
      marginMm: 10,
      gapMm: 6,
      showCutLines: true,
    },
    aspectRatio,
  );

  assert.ok(Math.abs(geo.cardWidthMm - 85) < 0.01);
  assert.ok(Math.abs(geo.cardHeightMm - 55) < 0.01);
});

test('paginateItems chunks students accurately into A4 pages', () => {
  const pages = paginateItems([1, 2, 3, 4, 5, 6, 7, 8, 9], 8);
  assert.equal(pages.length, 2);
  assert.deepEqual(pages[0], [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(pages[1], [9]);
});

test('clampPercentage clamps coordinates safely', () => {
  assert.equal(clampPercentage(-5), 0);
  assert.equal(clampPercentage(120), 100);
  assert.equal(clampPercentage(42.5), 42.5);
});
