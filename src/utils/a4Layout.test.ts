import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCardSlotGeometry,
  clampPercentage,
  getGridDimensions,
  paginateItems,
} from './a4Layout';

test('getGridDimensions returns expected rows and columns for A4 portrait and landscape', () => {
  assert.deepEqual(getGridDimensions(6, 'portrait'), {
    cols: 2,
    rows: 3,
    pageWidthMm: 210,
    pageHeightMm: 297,
  });
  assert.deepEqual(getGridDimensions(6, 'landscape'), {
    cols: 3,
    rows: 2,
    pageWidthMm: 297,
    pageHeightMm: 210,
  });
  assert.deepEqual(getGridDimensions(8, 'portrait'), {
    cols: 2,
    rows: 4,
    pageWidthMm: 210,
    pageHeightMm: 297,
  });
});

test('calculateCardSlotGeometry preserves aspect ratio and fits inside A4 bounds without clipping', () => {
  const aspectRatio = 1408 / 768;
  const geo = calculateCardSlotGeometry(
    {
      cardsPerPage: 6,
      orientation: 'portrait',
      marginMm: 8,
      gapMm: 5,
      showCutLines: true,
    },
    aspectRatio,
  );

  const actualRatio = geo.cardWidthMm / geo.cardHeightMm;
  assert.ok(Math.abs(actualRatio - aspectRatio) < 0.001);

  const rightEdge = geo.startXMm + geo.cols * geo.cardWidthMm + (geo.cols - 1) * 5;
  const bottomEdge = geo.startYMm + geo.rows * geo.cardHeightMm + (geo.rows - 1) * 5;

  assert.ok(geo.startXMm >= 7.99);
  assert.ok(geo.startYMm >= 7.99);
  assert.ok(rightEdge <= 210 - 7.99);
  assert.ok(bottomEdge <= 297 - 7.99);
});

test('paginateItems chunks students accurately into A4 pages', () => {
  const pages = paginateItems([1, 2, 3, 4, 5, 6, 7], 6);
  assert.equal(pages.length, 2);
  assert.deepEqual(pages[0], [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(pages[1], [7]);
});

test('clampPercentage clamps coordinates safely', () => {
  assert.equal(clampPercentage(-5), 0);
  assert.equal(clampPercentage(120), 100);
  assert.equal(clampPercentage(42.5), 42.5);
});
