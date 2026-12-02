import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Download,
  FileDown,
  Maximize2,
  Printer,
  Search,
  X,
} from 'lucide-react';
import type { A4LayoutConfig, StudentRecord, TemplateState } from '../types/card';
import { calculateCardSlotGeometry, paginateItems } from '../utils/a4Layout';
import {
  exportAllCardsToPdf,
  exportSingleStudentPdf,
} from '../utils/cardRenderer';
import { CardPreviewCanvas } from './CardPreviewCanvas';

interface ResultsViewProps {
  template: TemplateState;
  students: StudentRecord[];
  layout: A4LayoutConfig;
  setLayout: React.Dispatch<React.SetStateAction<A4LayoutConfig>>;
  onGoToTemplate: () => void;
  onGoToStudents: () => void;
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function sanitizeFilePart(text: string): string {
  return text
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'Siswa';
}

export const ResultsView: React.FC<ResultsViewProps> = ({
  template,
  students,
  layout,
  setLayout,
  onGoToTemplate,
  onGoToStudents,
}) => {
  const [viewMode, setViewMode] = useState<'cards' | 'a4'>('cards');
  const [roomFilter, setRoomFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [zoomedStudent, setZoomedStudent] = useState<StudentRecord | null>(null);
  const [exportProgress, setExportProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);
  const [downloadingStudentId, setDownloadingStudentId] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const rooms = useMemo(() => {
    const set = new Set<string>();
    students.forEach((s) => {
      if (s.ruangan.trim()) set.add(s.ruangan.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'id'));
  }, [students]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (roomFilter !== 'ALL' && s.ruangan.trim() !== roomFilter) return false;
      if (!q) return true;
      return (
        s.nama.toLowerCase().includes(q) ||
        s.nomorTempatDuduk.toLowerCase().includes(q) ||
        s.ruangan.toLowerCase().includes(q)
      );
    });
  }, [students, roomFilter, search]);

  const aspectRatio =
    template.width > 0 && template.height > 0 ? template.width / template.height : 16 / 9;

  const a4Geometry = useMemo(
    () => calculateCardSlotGeometry(layout, aspectRatio),
    [layout, aspectRatio],
  );

  const a4Pages = useMemo(
    () => paginateItems(filteredStudents, layout.cardsPerPage),
    [filteredStudents, layout.cardsPerPage],
  );

  const handleDownloadAllPdf = async () => {
    if (filteredStudents.length === 0) return;
    setExportError(null);
    setExportProgress({ done: 0, total: filteredStudents.length });
    try {
      const blob = await exportAllCardsToPdf(
        template,
        filteredStudents,
        layout,
        (done, total) => setExportProgress({ done, total }),
      );
      const roomSuffix =
        roomFilter !== 'ALL' ? `_${sanitizeFilePart(roomFilter)}` : '';
      triggerBlobDownload(blob, `Kartu_Ujian_ASAS${roomSuffix}.pdf`);
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : 'Gagal membuat file PDF massal.',
      );
    } finally {
      setExportProgress(null);
    }
  };

  const handleDownloadSinglePdf = async (student: StudentRecord) => {
    setExportError(null);
    setDownloadingStudentId(student.id);
    try {
      const blob = await exportSingleStudentPdf(template, student);
      triggerBlobDownload(
        blob,
        `Kartu_ASAS_${sanitizeFilePart(student.nama)}_${sanitizeFilePart(student.nomorTempatDuduk)}.pdf`,
      );
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : 'Gagal mengunduh PDF siswa.',
      );
    } finally {
      setDownloadingStudentId(null);
    }
  };

  const handlePrintMassal = () => {
    window.print();
  };

  if (students.length === 0) {
    return (
      <section className="rounded-xl border border-slate-200 bg-white p-8 sm:p-10 text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
          <AlertCircle className="h-6 w-6" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-base font-semibold text-slate-900">
            Kartu Ujian Belum Siap Dibuat
          </h2>
          <p className="mx-auto max-w-md text-xs leading-relaxed text-slate-500">
            Belum ada data siswa valid yang diimpor. Silakan impor file Excel (.xlsx) di menu
            Import Data Siswa terlebih dahulu.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={onGoToStudents}
            className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 transition-colors"
          >
            Ke Import Data Siswa
          </button>
          <button
            type="button"
            onClick={onGoToTemplate}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors"
          >
            Atur Identitas & Logo
          </button>
        </div>
      </section>
    );
  }

  return (
    <>
      <div className="no-print space-y-6">
        {/* Toolbar & A4 Print Layout Controls */}
        <section
          aria-label="Pengaturan Hasil dan Cetak Kartu"
          className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
        >
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Hasil Kartu Peserta ASAS
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                {filteredStudents.length} dari {students.length} kartu ·{' '}
                {(a4Geometry.cardWidthMm / 10).toFixed(1).replace('.', ',')} ×{' '}
                {(a4Geometry.cardHeightMm / 10).toFixed(1).replace('.', ',')} cm ·{' '}
                {a4Pages.length} lembar A4 ({layout.cardsPerPage} kartu/lembar)
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleDownloadAllPdf}
                disabled={Boolean(exportProgress) || filteredStudents.length === 0}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:bg-slate-300 transition-colors whitespace-nowrap shrink-0"
              >
                <FileDown className="h-4 w-4" />
                {exportProgress
                  ? `Membuat PDF (${exportProgress.done}/${exportProgress.total})...`
                  : 'Download Semua Kartu (PDF)'}
              </button>

              <button
                type="button"
                onClick={handlePrintMassal}
                disabled={filteredStudents.length === 0}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
              >
                <Printer className="h-4 w-4" />
                Cetak Massal (A4)
              </button>
            </div>
          </div>

          {exportError && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{exportError}</span>
            </div>
          )}

          {/* Filter, View Mode & A4 Layout Settings */}
          <div className="grid grid-cols-1 gap-3 border-t border-slate-200 pt-4 md:grid-cols-2 xl:grid-cols-[1fr_auto_auto]">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative flex-1 min-w-[200px] max-w-xs">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari nama / no. duduk..."
                  aria-label="Cari kartu siswa"
                  className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <select
                value={roomFilter}
                onChange={(e) => setRoomFilter(e.target.value)}
                aria-label="Filter berdasarkan ruangan"
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-600 focus:outline-none"
              >
                <option value="ALL">Semua Ruangan ({rooms.length})</option>
                {rooms.map((room) => (
                  <option key={room} value={room}>
                    {room}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs">
              <label className="inline-flex items-center gap-1.5 text-slate-600">
                <span className="whitespace-nowrap">Isi A4:</span>
                <select
                  value={layout.cardsPerPage}
                  onChange={(e) =>
                    setLayout((prev) => ({
                      ...prev,
                      cardsPerPage: Number(e.target.value) as A4LayoutConfig['cardsPerPage'],
                    }))
                  }
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800"
                >
                  {layout.orientation === 'portrait' ? (
                    <>
                      <option value={10}>10 kartu / A4 (2×5 · 8,5×5,5 cm)</option>
                      <option value={12}>12 kartu / A4 (3×4 · Hemat Kertas)</option>
                      <option value={15}>15 kartu / A4 (3×5 · Hemat Kertas)</option>
                      <option value={18}>18 kartu / A4 (3×6 · Sangat Hemat)</option>
                      <option value={24}>24 kartu / A4 (4×6 · Ekstra Padat)</option>
                      <option value={8}>8 kartu / A4 (2×4 · 8,5×5,5 cm)</option>
                      <option value={6}>6 kartu / A4 (2×3 · 8,5×5,5 cm)</option>
                    </>
                  ) : (
                    <>
                      <option value={9}>9 kartu / A4 (3×3 · 8,5×5,5 cm)</option>
                      <option value={12}>12 kartu / A4 (4×3 · Hemat Kertas)</option>
                      <option value={16}>16 kartu / A4 (4×4 · Sangat Hemat)</option>
                      <option value={20}>20 kartu / A4 (5×4 · Ekstra Padat)</option>
                      <option value={6}>6 kartu / A4 (3×2 · 8,5×5,5 cm)</option>
                    </>
                  )}
                </select>
              </label>

              <label className="inline-flex items-center gap-1.5 text-slate-600">
                <span className="whitespace-nowrap">Kertas:</span>
                <select
                  value={layout.orientation}
                  onChange={(e) => {
                    const nextOrientation = e.target.value as A4LayoutConfig['orientation'];
                    setLayout((prev) => {
                      let nextCards = prev.cardsPerPage;
                      if (nextOrientation === 'landscape') {
                        if (prev.cardsPerPage === 10 || prev.cardsPerPage === 8) nextCards = 9;
                        else if (prev.cardsPerPage === 15) nextCards = 12;
                        else if (prev.cardsPerPage === 18) nextCards = 16;
                        else if (prev.cardsPerPage === 24) nextCards = 20;
                      } else {
                        if (prev.cardsPerPage === 9) nextCards = 10;
                        else if (prev.cardsPerPage === 16) nextCards = 18;
                        else if (prev.cardsPerPage === 20) nextCards = 24;
                      }
                      return {
                        ...prev,
                        orientation: nextOrientation,
                        cardsPerPage: nextCards,
                      };
                    });
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800"
                >
                  <option value="portrait">A4 Potret</option>
                  <option value="landscape">A4 Lanskap</option>
                </select>
              </label>

              <label className="inline-flex items-center gap-1.5 text-slate-700 cursor-pointer whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={layout.showCutLines}
                  onChange={(e) =>
                    setLayout((prev) => ({ ...prev, showCutLines: e.target.checked }))
                  }
                  className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                />
                <span>Garis potong</span>
              </label>
            </div>

            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 self-start">
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  viewMode === 'cards'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Per Kartu
              </button>
              <button
                type="button"
                onClick={() => setViewMode('a4')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  viewMode === 'a4'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Pratinjau Lembar A4
              </button>
            </div>
          </div>
        </section>

        {/* Filtered Empty */}
        {filteredStudents.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-xs text-slate-500">
            Tidak ada kartu siswa yang sesuai dengan kata kunci atau filter ruangan.
          </div>
        ) : viewMode === 'cards' ? (
          /* Individual Card Grid */
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filteredStudents.map((student) => (
              <article
                key={student.id}
                className="rounded-xl border border-slate-200 bg-white overflow-hidden"
              >
                <div className="border-b border-slate-100 bg-slate-50 p-3">
                  <CardPreviewCanvas
                    template={template}
                    values={{
                      nama: student.nama,
                      nomorTempatDuduk: student.nomorTempatDuduk,
                      ruangan: student.ruangan,
                    }}
                    className="border border-slate-200 shadow-xs"
                  />
                </div>
                <div className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-semibold text-slate-900">
                      {student.nama}
                    </h3>
                    <p className="mt-0.5 truncate text-xs text-slate-500 font-mono tabular-nums">
                      No. {student.nomorTempatDuduk} · {student.ruangan}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setZoomedStudent(student)}
                      aria-label={`Perbesar kartu ${student.nama}`}
                      className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white p-2 text-slate-700 hover:bg-slate-50 transition-colors"
                    >
                      <Maximize2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadSinglePdf(student)}
                      disabled={downloadingStudentId === student.id}
                      aria-label={`Download PDF kartu ${student.nama}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 transition-colors whitespace-nowrap"
                    >
                      <Download className="h-3.5 w-3.5" />
                      {downloadingStudentId === student.id ? 'Proses...' : 'PDF'}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          /* A4 Sheet Preview Mode */
          <div className="space-y-6">
            {a4Pages.map((pageStudents, pageIdx) => (
              <div
                key={`a4-preview-${pageIdx}`}
                className="mx-auto w-full max-w-[820px] space-y-2"
              >
                <div className="flex items-center justify-between text-xs text-slate-500 font-mono tabular-nums">
                  <span>
                    Lembar A4 — Halaman {pageIdx + 1} dari {a4Pages.length}
                  </span>
                  <span>
                    {layout.orientation === 'portrait' ? '210 × 297 mm' : '297 × 210 mm'}
                  </span>
                </div>
                <div
                  style={{
                    aspectRatio: `${a4Geometry.pageWidthMm} / ${a4Geometry.pageHeightMm}`,
                  }}
                  className="relative w-full border border-slate-300 bg-white shadow-sm overflow-hidden"
                >
                  {pageStudents.map((student, slotIdx) => {
                    const col = slotIdx % a4Geometry.cols;
                    const row = Math.floor(slotIdx / a4Geometry.cols);
                    const leftPct =
                      ((a4Geometry.startXMm + col * a4Geometry.stepXMm) /
                        a4Geometry.pageWidthMm) *
                      100;
                    const topPct =
                      ((a4Geometry.startYMm + row * a4Geometry.stepYMm) /
                        a4Geometry.pageHeightMm) *
                      100;
                    const widthPct =
                      (a4Geometry.cardWidthMm / a4Geometry.pageWidthMm) * 100;
                    const heightPct =
                      (a4Geometry.cardHeightMm / a4Geometry.pageHeightMm) * 100;

                    return (
                      <div
                        key={student.id}
                        style={{
                          left: `${leftPct}%`,
                          top: `${topPct}%`,
                          width: `${widthPct}%`,
                          height: `${heightPct}%`,
                        }}
                        className={`absolute overflow-hidden ${
                          layout.showCutLines
                            ? 'outline-1 outline-dashed outline-slate-400'
                            : ''
                        }`}
                      >
                        <CardPreviewCanvas
                          template={template}
                          values={{
                            nama: student.nama,
                            nomorTempatDuduk: student.nomorTempatDuduk,
                            ruangan: student.ruangan,
                          }}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Single Card Enlarged Modal */}
      {zoomedStudent && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Pratinjau Kartu ${zoomedStudent.nama}`}
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
          onClick={() => setZoomedStudent(null)}
        >
          <div
            className="w-full max-w-3xl rounded-xl border border-slate-200 bg-white p-5 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  {zoomedStudent.nama}
                </h3>
                <p className="text-xs text-slate-500 font-mono tabular-nums">
                  No. Tempat Duduk: {zoomedStudent.nomorTempatDuduk} · Ruangan:{' '}
                  {zoomedStudent.ruangan}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setZoomedStudent(null)}
                aria-label="Tutup pratinjau kartu"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="rounded-lg bg-slate-100 p-4">
              <CardPreviewCanvas
                template={template}
                values={{
                  nama: zoomedStudent.nama,
                  nomorTempatDuduk: zoomedStudent.nomorTempatDuduk,
                  ruangan: zoomedStudent.ruangan,
                }}
                className="border border-slate-200"
              />
            </div>

            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setZoomedStudent(null)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => handleDownloadSinglePdf(zoomedStudent)}
                disabled={downloadingStudentId === zoomedStudent.id}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
              >
                <Download className="h-4 w-4" />
                {downloadingStudentId === zoomedStudent.id
                  ? 'Membuat PDF...'
                  : 'Download PDF Siswa Ini'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Print-Only A4 Sheets (Visible strictly in @media print) */}
      <div className="print-only-root" aria-hidden="true">
        <style>{`@media print { @page { size: A4 ${layout.orientation}; margin: 0; } }`}</style>
        {a4Pages.map((pageStudents, pageIdx) => (
          <div
            key={`print-sheet-${pageIdx}`}
            style={{
              width: `${a4Geometry.pageWidthMm}mm`,
              height: `${a4Geometry.pageHeightMm - 0.5}mm`,
            }}
            className="print-a4-sheet"
          >
            {pageStudents.map((student, slotIdx) => {
              const col = slotIdx % a4Geometry.cols;
              const row = Math.floor(slotIdx / a4Geometry.cols);
              const leftMm = a4Geometry.startXMm + col * a4Geometry.stepXMm;
              const topMm = a4Geometry.startYMm + row * a4Geometry.stepYMm;

              return (
                <div
                  key={`print-card-${student.id}`}
                  style={{
                    position: 'absolute',
                    boxSizing: 'border-box',
                    left: `${leftMm}mm`,
                    top: `${topMm}mm`,
                    width: `${a4Geometry.cardWidthMm}mm`,
                    height: `${a4Geometry.cardHeightMm}mm`,
                    outline: layout.showCutLines ? '0.2mm dashed #94a3b8' : 'none',
                    overflow: 'hidden',
                  }}
                >
                  <CardPreviewCanvas
                    template={template}
                    values={{
                      nama: student.nama,
                      nomorTempatDuduk: student.nomorTempatDuduk,
                      ruangan: student.ruangan,
                    }}
                  />
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </>
  );
};
