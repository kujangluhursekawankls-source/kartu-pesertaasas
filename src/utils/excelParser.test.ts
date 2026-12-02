import test from 'node:test';
import assert from 'node:assert/strict';
import * as XLSX from 'xlsx';
import {
  autoDetectColumns,
  createEmptyExcelTemplate,
  mapRowsToStudents,
  parseExcelWorkbook,
  summarizeValidation,
} from './excelParser';

test('autoDetectColumns detects standard Indonesian ASAS column names', () => {
  const mapping = autoDetectColumns(['No', 'Nama Siswa', 'Nomor Tempat Duduk', 'Ruangan']);
  assert.equal(mapping.nama, 'Nama Siswa');
  assert.equal(mapping.nomorTempatDuduk, 'Nomor Tempat Duduk');
  assert.equal(mapping.ruangan, 'Ruangan');
});

test('autoDetectColumns detects common variations case-insensitively', () => {
  const mapping = autoDetectColumns(['NAMA LENGKAP', 'No. Kursi', 'Ruang Ujian']);
  assert.equal(mapping.nama, 'NAMA LENGKAP');
  assert.equal(mapping.nomorTempatDuduk, 'No. Kursi');
  assert.equal(mapping.ruangan, 'Ruang Ujian');
});

test('createEmptyExcelTemplate contains only the 3 required headers and zero student rows', () => {
  const buffer = createEmptyExcelTemplate();
  const parsed = parseExcelWorkbook(buffer);
  assert.equal(parsed.sheetNames.length, 1);
  const sheet = parsed.sheets[parsed.sheetNames[0]];
  assert.deepEqual(sheet.headers, ['Nama Siswa', 'Nomor Tempat Duduk', 'Ruangan']);
  assert.equal(sheet.rows.length, 0);
});

test('parseExcelWorkbook and mapRowsToStudents validate complete and incomplete rows accurately', () => {
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet([
    ['Nama Siswa', 'Nomor Tempat Duduk', 'Ruangan'],
    ['Peserta Satu', '001', 'Ruang 1'],
    ['Peserta Dua', '', 'Ruang 2'],
    ['', '003', 'Ruang 1'],
  ]);
  XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
  const buf = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;

  const parsed = parseExcelWorkbook(buf);
  const sheet = parsed.sheets.Sheet1;
  const mapping = autoDetectColumns(sheet.headers);
  const students = mapRowsToStudents(sheet.rows, mapping);

  assert.equal(students.length, 3);
  assert.equal(students[0].isValid, true);
  assert.equal(students[0].errors.length, 0);

  assert.equal(students[1].isValid, false);
  assert.deepEqual(students[1].errors, ['Nomor Tempat Duduk kosong']);

  assert.equal(students[2].isValid, false);
  assert.deepEqual(students[2].errors, ['Nama Siswa kosong']);

  const summary = summarizeValidation(students);
  assert.equal(summary.total, 3);
  assert.equal(summary.valid, 1);
  assert.equal(summary.invalid, 2);
  assert.deepEqual(summary.rooms, ['Ruang 1', 'Ruang 2']);
});
