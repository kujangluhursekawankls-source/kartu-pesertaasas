import { useMemo, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { ResultsView } from './components/ResultsView';
import { StudentImportView } from './components/StudentImportView';
import { TemplateSettingsView } from './components/TemplateSettingsView';
import {
  DEFAULT_A4_LAYOUT,
  DEFAULT_TEMPLATE_STATE,
  type A4LayoutConfig,
  type ColumnMapping,
  type MenuTab,
  type ParsedWorkbook,
  type StudentRecord,
  type TemplateState,
} from './types/card';
import { autoDetectColumns, mapRowsToStudents } from './utils/excelParser';

export default function App() {
  const [activeTab, setActiveTab] = useState<MenuTab>('template');
  const [template, setTemplate] = useState<TemplateState>(DEFAULT_TEMPLATE_STATE);

  const [workbook, setWorkbook] = useState<ParsedWorkbook | null>(null);
  const [activeSheet, setActiveSheet] = useState<string>('');
  const [mapping, setMapping] = useState<ColumnMapping>({
    nama: '',
    nomorTempatDuduk: '',
    ruangan: '',
  });
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [a4Layout, setA4Layout] = useState<A4LayoutConfig>(DEFAULT_A4_LAYOUT);
  const [generatedAt, setGeneratedAt] = useState<number | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const validStudents = useMemo(
    () => students.filter((s) => s.isValid),
    [students],
  );

  const handleWorkbookLoaded = (
    wb: ParsedWorkbook,
    sheetName: string,
    detectedMapping: ColumnMapping,
    mappedStudents: StudentRecord[],
  ) => {
    setWorkbook(wb);
    setActiveSheet(sheetName);
    setMapping(detectedMapping);
    setStudents(mappedStudents);
    setGeneratedAt(null);
    setActionNotice(null);
  };

  const handleChangeSheet = (sheetName: string) => {
    if (!workbook || !workbook.sheets[sheetName]) return;
    const sheet = workbook.sheets[sheetName];
    const detected = autoDetectColumns(sheet.headers);
    setActiveSheet(sheetName);
    setMapping(detected);
    setStudents(mapRowsToStudents(sheet.rows, detected));
    setGeneratedAt(null);
  };

  const handleChangeMapping = (nextMapping: ColumnMapping) => {
    setMapping(nextMapping);
    if (!workbook || !activeSheet || !workbook.sheets[activeSheet]) return;
    const sheet = workbook.sheets[activeSheet];
    setStudents(mapRowsToStudents(sheet.rows, nextMapping));
    setGeneratedAt(null);
  };

  const handleClearStudents = () => {
    setWorkbook(null);
    setActiveSheet('');
    setMapping({ nama: '', nomorTempatDuduk: '', ruangan: '' });
    setStudents([]);
    setGeneratedAt(null);
  };

  const handleGenerateCards = () => {
    if (validStudents.length === 0) {
      setActionNotice(
        'Impor data siswa (.xlsx) yang memiliki Nama Siswa, Nomor Tempat Duduk, dan Ruangan terlebih dahulu.',
      );
      setActiveTab('students');
      return;
    }
    setActionNotice(null);
    setGeneratedAt(Date.now());
    setActiveTab('results');
  };

  const navItems: Array<{ id: MenuTab; label: string }> = [
    { id: 'template', label: 'Pengaturan Template' },
    { id: 'students', label: 'Import Data Siswa' },
    { id: 'results', label: 'Hasil Kartu Ujian' },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 print:block print:min-h-0 print:bg-white">
      {/* Top Bar Contract: Brand wordmark — 3 main menus — 1 primary action */}
      <header className="no-print border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('template');
            }}
            className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 sm:text-lg"
          >
            Kartu Ujian ASAS SD
          </a>

          <nav
            aria-label="Menu Utama"
            className="order-3 flex w-full items-center justify-between gap-2 border-t border-slate-100 pt-2.5 md:order-2 md:w-auto md:justify-start md:border-t-0 md:pt-0 md:gap-7"
          >
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActionNotice(null);
                    setActiveTab(item.id);
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative py-1 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-blue-700 font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-1 h-0.5 bg-blue-700"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="order-2 md:order-3 shrink-0">
            <button
              type="button"
              onClick={handleGenerateCards}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Buat Kartu Otomatis
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1320px] flex-1 px-4 py-6 sm:px-6 print:m-0 print:max-w-none print:p-0">
        {actionNotice && (
          <div
            role="status"
            className="no-print mb-5 flex items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900"
          >
            <span>{actionNotice}</span>
            <button
              type="button"
              onClick={() => setActionNotice(null)}
              className="text-amber-800 hover:underline whitespace-nowrap shrink-0"
            >
              Tutup
            </button>
          </div>
        )}

        {activeTab === 'template' && (
          <TemplateSettingsView
            template={template}
            setTemplate={setTemplate}
            validStudents={validStudents}
            onGoToStudents={() => setActiveTab('students')}
          />
        )}

        {activeTab === 'students' && (
          <StudentImportView
            workbook={workbook}
            activeSheet={activeSheet}
            mapping={mapping}
            students={students}
            hasTemplate={true}
            onWorkbookLoaded={handleWorkbookLoaded}
            onChangeSheet={handleChangeSheet}
            onChangeMapping={handleChangeMapping}
            onUpdateStudents={setStudents}
            onClearStudents={handleClearStudents}
            onGenerateCards={handleGenerateCards}
          />
        )}

        {activeTab === 'results' && (
          <ResultsView
            key={generatedAt ?? 'results'}
            template={template}
            students={validStudents}
            layout={a4Layout}
            setLayout={setA4Layout}
            onGoToTemplate={() => setActiveTab('template')}
            onGoToStudents={() => setActiveTab('students')}
          />
        )}
      </main>

      <footer className="no-print border-t border-slate-200 bg-white py-3.5 text-center text-xs text-slate-500">
        Create by Jamhur
      </footer>
    </div>
  );
}
