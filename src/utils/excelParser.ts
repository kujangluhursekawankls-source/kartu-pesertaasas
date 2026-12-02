import * as XLSX from 'xlsx';
import type { ColumnMapping, ParsedSheet, StudentRecord } from '../types/card';

function normalizeHeader(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function autoDetectColumns(headers: string[]): ColumnMapping {
  const normalized = headers.map((h) => ({ raw: h, norm: normalizeHeader(h) }));

  const findMatch = (exactCandidates: string[], partialCandidates: string[]): string => {
    for (const candidate of exactCandidates) {
      const hit = normalized.find((h) => h.norm === candidate);
      if (hit) return hit.raw;
    }
    for (const candidate of partialCandidates) {
      const hit = normalized.find((h) => h.norm.includes(candidate));
      if (hit) return hit.raw;
    }
    return '';
  };

  const nama = findMatch(
    ['nama siswa', 'nama peserta', 'nama lengkap', 'nama'],
    ['nama siswa', 'nama peserta', 'nama'],
  );

  const nomorTempatDuduk = findMatch(
    ['nomor tempat duduk', 'no tempat duduk', 'tempat duduk', 'no kursi', 'nomor kursi'],
    ['tempat duduk', 'kursi', 'duduk'],
  );

  const ruangan = findMatch(
    ['ruangan', 'ruang ujian', 'ruang', 'nama ruangan', 'kelas ruang'],
    ['ruang'],
  );

  return { nama, nomorTempatDuduk, ruangan };
}

function cellToString(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number' || typeof value === 'boolean') return String(value).trim();
  return String(value).trim();
}

export function validateStudentValues(values: {
  nama: string;
  nomorTempatDuduk: string;
  ruangan: string;
}): string[] {
  const errors: string[] = [];
  if (!values.nama.trim()) {
    errors.push('Nama Siswa kosong');
  }
  if (!values.nomorTempatDuduk.trim()) {
    errors.push('Nomor Tempat Duduk kosong');
  }
  if (!values.ruangan.trim()) {
    errors.push('Ruangan kosong');
  }
  return errors;
}

export function mapRowsToStudents(
  rawRows: Record<string, unknown>[],
  mapping: ColumnMapping,
): StudentRecord[] {
  const students: StudentRecord[] = [];

  rawRows.forEach((row, index) => {
    const nama = mapping.nama ? cellToString(row[mapping.nama]) : '';
    const nomorTempatDuduk = mapping.nomorTempatDuduk
      ? cellToString(row[mapping.nomorTempatDuduk])
      : '';
    const ruangan = mapping.ruangan ? cellToString(row[mapping.ruangan]) : '';

    // Skip completely empty trailing Excel rows
    const hasAnyMappedValue = Boolean(nama || nomorTempatDuduk || ruangan);
    const hasAnyRowValue = Object.values(row).some((val) => cellToString(val) !== '');
    if (!hasAnyMappedValue && !hasAnyRowValue) {
      return;
    }

    const errors = validateStudentValues({ nama, nomorTempatDuduk, ruangan });

    students.push({
      id: `siswa-${index + 1}`,
      rowIndex: index + 2, // Excel row number assuming header at row 1
      nama,
      nomorTempatDuduk,
      ruangan,
      isValid: errors.length === 0,
      errors,
    });
  });

  return students;
}

export function summarizeValidation(students: StudentRecord[]): {
  total: number;
  valid: number;
  invalid: number;
  rooms: string[];
} {
  let valid = 0;
  let invalid = 0;
  const roomSet = new Set<string>();

  for (const s of students) {
    if (s.isValid) {
      valid += 1;
    } else {
      invalid += 1;
    }
    if (s.ruangan.trim()) {
      roomSet.add(s.ruangan.trim());
    }
  }

  return {
    total: students.length,
    valid,
    invalid,
    rooms: Array.from(roomSet).sort((a, b) => a.localeCompare(b, 'id')),
  };
}

export function parseExcelWorkbook(buffer: ArrayBuffer): {
  sheetNames: string[];
  sheets: Record<string, ParsedSheet>;
} {
  const workbook = XLSX.read(buffer, { type: 'array' });
  const sheets: Record<string, ParsedSheet> = {};

  for (const sheetName of workbook.SheetNames) {
    const worksheet = workbook.Sheets[sheetName];
    const matrix = XLSX.utils.sheet_to_json<unknown[]>(worksheet, {
      header: 1,
      defval: '',
      raw: false,
    });

    if (matrix.length === 0) {
      sheets[sheetName] = { headers: [], rows: [] };
      continue;
    }

    // Find first non-empty row as header row
    let headerRowIndex = 0;
    while (
      headerRowIndex < matrix.length &&
      matrix[headerRowIndex].every((cell) => cellToString(cell) === '')
    ) {
      headerRowIndex += 1;
    }

    if (headerRowIndex >= matrix.length) {
      sheets[sheetName] = { headers: [], rows: [] };
      continue;
    }

    const rawHeaderRow = matrix[headerRowIndex];
    const headers: string[] = [];
    const seenHeaders = new Map<string, number>();

    rawHeaderRow.forEach((cell, colIdx) => {
      const base = cellToString(cell) || `Kolom ${colIdx + 1}`;
      const count = seenHeaders.get(base) ?? 0;
      seenHeaders.set(base, count + 1);
      headers.push(count === 0 ? base : `${base} (${count + 1})`);
    });

    const rows: Record<string, unknown>[] = [];
    for (let r = headerRowIndex + 1; r < matrix.length; r += 1) {
      const rowValues = matrix[r];
      if (!rowValues || rowValues.every((cell) => cellToString(cell) === '')) {
        continue;
      }
      const rowObj: Record<string, unknown> = {};
      headers.forEach((header, colIdx) => {
        rowObj[header] = rowValues[colIdx] ?? '';
      });
      rows.push(rowObj);
    }

    sheets[sheetName] = { headers, rows };
  }

  return {
    sheetNames: workbook.SheetNames,
    sheets,
  };
}

/**
 * Creates a blank Excel template (.xlsx) containing ONLY the 3 required column headers
 * and ZERO dummy or example student rows.
 */
export function createEmptyExcelTemplate(): ArrayBuffer {
  const worksheet = XLSX.utils.aoa_to_sheet([
    ['Nama Siswa', 'Nomor Tempat Duduk', 'Ruangan'],
  ]);
  worksheet['!cols'] = [{ wch: 32 }, { wch: 22 }, { wch: 22 }];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Data Siswa ASAS');

  const out = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer;
  return new Uint8Array(out).slice().buffer;
}
