import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCardSlotGeometry,
  clampPercentage,
  getGridDimensions,
  paginateItems,
} from './a4Layout';

test('getGridDimensions returns expected rows and columns for high-density A4 portrait and landscape', () => {
  assert.deepEqual(getGridDimensions(10, 'portrait'), {
    cols: 2,
    rows: 5,
    pageWidthMm: 210,
    pageHeightMm: 297,
  });
  assert.deepEqual(getGridDimensions(15, 'portrait'), {
    cols: 3,
    rows: 5,
    pageWidthMm: 210,
    pageHeightMm: 297,
  });
  assert.deepEqual(getGridDimensions(18, 'portrait'), {
    cols: 3,
    rows: 6,
    pageWidthMm: 210,
    pageHeightMm: 297,
  });
  assert.deepEqual(getGridDimensions(24, 'portrait'), {
    cols: 4,
    rows: 6,
    pageWidthMm: 210,
    pageHeightMm: 297,
  });
  assert.deepEqual(getGridDimensions(16, 'landscape'), {
    cols: 4,
    rows: 4,
    pageWidthMm: 297,
    pageHeightMm: 210,
  });
  assert.deepEqual(getGridDimensions(20, 'landscape'), {
    cols: 5,
    rows: 4,
    pageWidthMm: 297,
    pageHeightMm: 210,
  });
});

test('calculateCardSlotGeometry fits 10 exact 85 x 55 mm (8.5 x 5.5 cm) cards on 1 A4 portrait sheet top-aligned', () => {
  const aspectRatio = 1700 / 1100; // 85 / 55
  const geo = calculateCardSlotGeometry(
    {
      cardsPerPage: 10,
      orientation: 'portrait',
      marginMm: 4,
      gapMm: 2.5,
      showCutLines: true,
    },
    aspectRatio,
  );

  assert.ok(Math.abs(geo.cardWidthMm - 85) < 0.01);
  assert.ok(Math.abs(geo.cardHeightMm - 55) < 0.01);
  assert.equal(geo.startYMm, 4);

  const rightEdge = geo.startXMm + geo.cols * geo.cardWidthMm + (geo.cols - 1) * 2.5;
  const bottomEdge = geo.startYMm + geo.rows * geo.cardHeightMm + (geo.rows - 1) * 2.5;

  assert.ok(geo.startXMm >= 3.99);
  assert.ok(rightEdge <= 210 - 3.99);
  assert.ok(bottomEdge <= 297 - 3.99);
});

test('calculateCardSlotGeometry packs 12, 15, 18, and 24 cards top-aligned without clipping or top gap', () => {
  const aspectRatio = 85 / 55;
  for (const count of [12, 15, 18, 24] as const) {
    const geo = calculateCardSlotGeometry(
      {
        cardsPerPage: count,
        orientation: 'portrait',
        marginMm: 4,
        gapMm: 2.5,
        showCutLines: true,
      },
      aspectRatio,
    );
    assert.equal(geo.startYMm, 4);
    const rightEdge = geo.startXMm + geo.cols * geo.cardWidthMm + (geo.cols - 1) * 2.5;
    const bottomEdge = geo.startYMm + geo.rows * geo.cardHeightMm + (geo.rows - 1) * 2.5;
    assert.ok(rightEdge <= 210 - 3.99);
    assert.ok(bottomEdge <= 297 - 3.99);
    assert.ok(Math.abs(geo.cardWidthMm / geo.cardHeightMm - aspectRatio) < 0.01);
  }
});

test('paginateItems chunks 25 students into 3 A4 pages at 10 cards per page', () => {
  const items = Array.from({ length: 25 }, (_, i) => i + 1);
  const pages = paginateItems(items, 10);
  assert.equal(pages.length, 3);
  assert.equal(pages[0].length, 10);
  assert.equal(pages[1].length, 10);
  assert.equal(pages[2].length, 5);
});

test('clampPercentage clamps coordinates safely', () => {
  assert.equal(clampPercentage(-5), 0);
  assert.equal(clampPercentage(120), 100);
  assert.equal(clampPercentage(42.5), 42.5);
});
