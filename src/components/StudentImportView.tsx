import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Search,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import type { ColumnMapping, ParsedWorkbook, StudentRecord } from '../types/card';
import {
  autoDetectColumns,
  createEmptyExcelTemplate,
  mapRowsToStudents,
  parseExcelWorkbook,
  summarizeValidation,
  validateStudentValues,
} from '../utils/excelParser';

interface StudentImportViewProps {
  workbook: ParsedWorkbook | null;
  activeSheet: string;
  mapping: ColumnMapping;
  students: StudentRecord[];
  hasTemplate: boolean;
  onWorkbookLoaded: (
    wb: ParsedWorkbook,
    sheetName: string,
    mapping: ColumnMapping,
    students: StudentRecord[],
  ) => void;
  onChangeSheet: (sheetName: string) => void;
  onChangeMapping: (mapping: ColumnMapping) => void;
  onUpdateStudents: React.Dispatch<React.SetStateAction<StudentRecord[]>>;
  onClearStudents: () => void;
  onGenerateCards: () => void;
}

export const StudentImportView: React.FC<StudentImportViewProps> = ({
  workbook,
  activeSheet,
  mapping,
  students,
  hasTemplate,
  onWorkbookLoaded,
  onChangeSheet,
  onChangeMapping,
  onUpdateStudents,
  onClearStudents,
  onGenerateCards,
}) => {
  const excelInputRef = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'valid' | 'invalid'>('all');
  const [parseError, setParseError] = useState<string | null>(null);
  const [isParsing, setIsParsing] = useState(false);

  const summary = summarizeValidation(students);
  const currentSheet = workbook && activeSheet ? workbook.sheets[activeSheet] : null;
  const headers = currentSheet?.headers ?? [];

  const handleExcelFile = async (file: File | undefined) => {
    if (!file) return;
    setParseError(null);
    setIsParsing(true);
    try {
      const buffer = await file.arrayBuffer();
      const parsed = parseExcelWorkbook(buffer);
      if (parsed.sheetNames.length === 0) {
        throw new Error('File Excel tidak memiliki sheet yang dapat dibaca.');
      }

      // Pick first non-empty sheet
      const firstNonEmpty =
        parsed.sheetNames.find((name) => parsed.sheets[name].rows.length > 0) ??
        parsed.sheetNames[0];
      const sheetData = parsed.sheets[firstNonEmpty];

      const detected = autoDetectColumns(sheetData.headers);
      const mappedStudents = mapRowsToStudents(sheetData.rows, detected);

      onWorkbookLoaded(
        { fileName: file.name, ...parsed },
        firstNonEmpty,
        detected,
        mappedStudents,
      );
    } catch (err) {
      setParseError(
        err instanceof Error
          ? err.message
          : 'Gagal membaca file Excel (.xlsx). Pastikan file tidak rusak.',
      );
    } finally {
      setIsParsing(false);
    }
  };

  const handleDownloadEmptyTemplate = () => {
    const buffer = createEmptyExcelTemplate();
    const blob = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Format_Data_Siswa_ASAS.xlsx';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleEditCell = (
    id: string,
    field: 'nama' | 'nomorTempatDuduk' | 'ruangan',
    value: string,
  ) => {
    onUpdateStudents((prev) =>
      prev.map((row) => {
        if (row.id !== id) return row;
        const next = {
          ...row,
          [field]: value,
        };
        const errors = validateStudentValues({
          nama: next.nama,
          nomorTempatDuduk: next.nomorTempatDuduk,
          ruangan: next.ruangan,
        });
        return {
          ...next,
          isValid: errors.length === 0,
          errors,
        };
      }),
    );
  };

  const handleDeleteRow = (id: string) => {
    onUpdateStudents((prev) => prev.filter((row) => row.id !== id));
  };

  const filteredStudents = students.filter((row) => {
    if (statusFilter === 'valid' && !row.isValid) return false;
    if (statusFilter === 'invalid' && row.isValid) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      row.nama.toLowerCase().includes(q) ||
      row.nomorTempatDuduk.toLowerCase().includes(q) ||
      row.ruangan.toLowerCase().includes(q)
    );
  });

  const missingMappingColumns =
    Boolean(workbook) &&
    (!mapping.nama || !mapping.nomorTempatDuduk || !mapping.ruangan);

  return (
    <div className="space-y-6">
      {/* Top Upload & Format Bar */}
      <section
        aria-label="Unggah File Excel Data Siswa"
        className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
      >
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Import Data Siswa (.xlsx)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Kolom wajib: Nama Siswa, Nomor Tempat Duduk, dan Ruangan. Tidak ada data contoh bawaan.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleDownloadEmptyTemplate}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="h-4 w-4" />
              Download Format Excel (.xlsx)
            </button>

            <input
              ref={excelInputRef}
              type="file"
              accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
              aria-label="Pilih file Excel data siswa (.xlsx)"
              className="sr-only"
              onChange={(e) => {
                handleExcelFile(e.target.files?.[0]);
                e.target.value = '';
              }}
            />

            <button
              type="button"
              onClick={() => excelInputRef.current?.click()}
              disabled={isParsing}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Upload className="h-4 w-4" />
              {isParsing
                ? 'Membaca Excel...'
                : workbook
                  ? 'Ganti File Excel'
                  : 'Upload Excel (.xlsx)'}
            </button>

            {workbook && (
              <button
                type="button"
                onClick={onClearStudents}
                aria-label="Hapus data Excel yang diimpor"
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 transition-colors whitespace-nowrap shrink-0"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Bersihkan
              </button>
            )}
          </div>
        </div>

        {parseError && (
          <div
            role="alert"
            className="mt-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{parseError}</span>
          </div>
        )}

        {/* Column Mapping & Sheet Selector when file is uploaded */}
        {workbook && (
          <div className="mt-5 border-t border-slate-200 pt-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-slate-700">
                <FileSpreadsheet className="h-4 w-4 text-emerald-600 shrink-0" />
                <span className="font-semibold">{workbook.fileName}</span>
                {workbook.sheetNames.length > 1 && (
                  <label className="ml-2 inline-flex items-center gap-1.5">
                    <span className="text-slate-500">Sheet:</span>
                    <select
                      value={activeSheet}
                      onChange={(e) => onChangeSheet(e.target.value)}
                      className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-800"
                    >
                      {workbook.sheetNames.map((name) => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </div>

              {missingMappingColumns && (
                <div className="flex items-center gap-1.5 text-xs font-medium text-amber-700">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>Pastikan ketiga kolom Excel sudah dipilih di bawah.</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className="space-y-1">
                <span className="block text-xs font-medium text-slate-600">
                  Kolom Nama Siswa
                </span>
                <select
                  value={mapping.nama}
                  onChange={(e) =>
                    onChangeMapping({ ...mapping, nama: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-blue-600 focus:outline-none"
                >
                  <option value="">-- Pilih Kolom --</option>
                  {headers.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="block text-xs font-medium text-slate-600">
                  Kolom Nomor Tempat Duduk
                </span>
                <select
                  value={mapping.nomorTempatDuduk}
                  onChange={(e) =>
                    onChangeMapping({ ...mapping, nomorTempatDuduk: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-blue-600 focus:outline-none"
                >
                  <option value="">-- Pilih Kolom --</option>
                  {headers.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="block text-xs font-medium text-slate-600">
                  Kolom Ruangan
                </span>
                <select
                  value={mapping.ruangan}
                  onChange={(e) =>
                    onChangeMapping({ ...mapping, ruangan: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-blue-600 focus:outline-none"
                >
                  <option value="">-- Pilih Kolom --</option>
                  {headers.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>
        )}
      </section>

      {/* Empty State or Review Table */}
      {!workbook ? (
        <section
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            handleExcelFile(e.dataTransfer.files?.[0]);
          }}
          className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center"
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
            <FileSpreadsheet className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-sm font-semibold text-slate-900">
            Belum Ada Data Siswa yang Diimpor
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-500">
            Seret & lepas file Excel (.xlsx) daftar peserta ASAS di sini, atau klik tombol{' '}
            <span className="font-semibold text-slate-700">Upload Excel (.xlsx)</span> di atas.
            Jika belum memiliki format tabel, silakan unduh format kosong terlebih dahulu.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => excelInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 transition-colors"
            >
              <Upload className="h-4 w-4" />
              Pilih File Excel (.xlsx)
            </button>
            <button
              type="button"
              onClick={handleDownloadEmptyTemplate}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <Download className="h-4 w-4" />
              Unduh Format Kosong
            </button>
          </div>
        </section>
      ) : (
        <section
          aria-label="Pemeriksaan Data Siswa Sebelum Pembuatan Kartu"
          className="rounded-xl border border-slate-200 bg-white overflow-hidden"
        >
          {/* Validation Summary Strip & Action CTA */}
          <div className="flex flex-col gap-4 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
              <div>
                <span className="text-slate-500">Total Siswa: </span>
                <span className="font-semibold font-mono tabular-nums text-slate-900">
                  {summary.total}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-emerald-700">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>Siap Cetak: </span>
                <span className="font-semibold font-mono tabular-nums">
                  {summary.valid}
                </span>
              </div>
              {summary.invalid > 0 && (
                <div className="flex items-center gap-1.5 text-amber-700">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>Belum Lengkap: </span>
                  <span className="font-semibold font-mono tabular-nums">
                    {summary.invalid}
                  </span>
                </div>
              )}
              <div>
                <span className="text-slate-500">Ruangan: </span>
                <span className="font-semibold font-mono tabular-nums text-slate-900">
                  {summary.rooms.length}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onGenerateCards}
              disabled={summary.valid === 0}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300 transition-colors whitespace-nowrap shrink-0"
            >
              <Sparkles className="h-4 w-4" />
              Buat Kartu Otomatis ({summary.valid} Siswa)
            </button>
          </div>

          {!hasTemplate && summary.valid > 0 && (
            <div className="border-b border-amber-200 bg-amber-50 px-5 py-2.5 text-xs text-amber-800">
              Catatan: Anda belum mengunggah template kartu di menu Pengaturan Template. Klik
              &ldquo;Buat Kartu Otomatis&rdquo; atau buka Pengaturan Template untuk memilih desain kartu.
            </div>
          )}

          {/* Filter & Search Bar */}
          <div className="flex flex-col gap-3 border-b border-slate-200 bg-slate-50/60 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama, no. duduk, atau ruangan..."
                aria-label="Cari data siswa"
                className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-1 self-start">
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  statusFilter === 'all'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Semua ({students.length})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('valid')}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  statusFilter === 'valid'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Valid ({summary.valid})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('invalid')}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  statusFilter === 'invalid'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Perlu Cek ({summary.invalid})
              </button>
            </div>
          </div>

          {/* Data Table */}
          {filteredStudents.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              {students.length === 0
                ? 'Tidak ada baris data siswa pada sheet ini.'
                : 'Tidak ada data siswa yang cocok dengan filter pencarian.'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                    <th className="px-4 py-2.5 font-semibold w-12">No</th>
                    <th className="px-4 py-2.5 font-semibold min-w-[200px]">Nama Siswa</th>
                    <th className="px-4 py-2.5 font-semibold min-w-[140px]">
                      Nomor Tempat Duduk
                    </th>
                    <th className="px-4 py-2.5 font-semibold min-w-[160px]">Ruangan</th>
                    <th className="px-4 py-2.5 font-semibold min-w-[160px]">Pemeriksaan</th>
                    <th className="px-4 py-2.5 font-semibold text-right w-16">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredStudents.map((student, idx) => (
                    <tr
                      key={student.id}
                      className={
                        student.isValid
                          ? 'hover:bg-slate-50/80'
                          : 'bg-amber-50/40 hover:bg-amber-50/70'
                      }
                    >
                      <td className="px-4 py-2 font-mono tabular-nums text-slate-500">
                        {idx + 1}
                      </td>
                      <td className="px-4 py-1.5">
                        <input
                          type="text"
                          value={student.nama}
                          aria-label={`Nama siswa baris ${idx + 1}`}
                          onChange={(e) =>
                            handleEditCell(student.id, 'nama', e.target.value)
                          }
                          placeholder="Wajib diisi"
                          className={`w-full rounded border px-2 py-1 text-xs font-medium text-slate-900 focus:outline-none ${
                            student.nama.trim()
                              ? 'border-transparent bg-transparent hover:border-slate-300 focus:border-blue-600 focus:bg-white'
                              : 'border-amber-300 bg-white'
                          }`}
                        />
                      </td>
                      <td className="px-4 py-1.5">
                        <input
                          type="text"
                          value={student.nomorTempatDuduk}
                          aria-label={`Nomor tempat duduk baris ${idx + 1}`}
                          onChange={(e) =>
                            handleEditCell(
                              student.id,
                              'nomorTempatDuduk',
                              e.target.value,
                            )
                          }
                          placeholder="Wajib diisi"
                          className={`w-full rounded border px-2 py-1 text-xs font-mono tabular-nums text-slate-900 focus:outline-none ${
                            student.nomorTempatDuduk.trim()
                              ? 'border-transparent bg-transparent hover:border-slate-300 focus:border-blue-600 focus:bg-white'
                              : 'border-amber-300 bg-white'
                          }`}
                        />
                      </td>
                      <td className="px-4 py-1.5">
                        <input
                          type="text"
                          value={student.ruangan}
                          aria-label={`Ruangan baris ${idx + 1}`}
                          onChange={(e) =>
                            handleEditCell(student.id, 'ruangan', e.target.value)
                          }
                          placeholder="Wajib diisi"
                          className={`w-full rounded border px-2 py-1 text-xs text-slate-900 focus:outline-none ${
                            student.ruangan.trim()
                              ? 'border-transparent bg-transparent hover:border-slate-300 focus:border-blue-600 focus:bg-white'
                              : 'border-amber-300 bg-white'
                          }`}
                        />
                      </td>
                      <td className="px-4 py-2">
                        {student.isValid ? (
                          <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                            Lengkap
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 font-medium text-amber-700">
                            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                            {student.errors.join(', ')}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-2 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteRow(student.id)}
                          aria-label={`Hapus baris ${student.nama || idx + 1}`}
                          className="inline-flex items-center justify-center rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
