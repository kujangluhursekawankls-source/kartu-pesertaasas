import React, { useRef, useState } from 'react';
import { RotateCcw, Upload } from 'lucide-react';
import type {
  FieldConfig,
  FieldKey,
  LogoConfig,
  LogoKey,
  SchoolIdentityConfig,
  StudentRecord,
  TemplateState,
} from '../types/card';
import { DEFAULT_FIELDS, DEFAULT_LOGOS } from '../types/card';
import { clampPercentage } from '../utils/a4Layout';
import { loadLogoImage } from '../utils/cardRenderer';
import { CardPreviewCanvas, type SelectableTarget } from './CardPreviewCanvas';

interface TemplateSettingsViewProps {
  template: TemplateState;
  setTemplate: React.Dispatch<React.SetStateAction<TemplateState>>;
  validStudents: StudentRecord[];
  onGoToStudents: () => void;
}

export const TemplateSettingsView: React.FC<TemplateSettingsViewProps> = ({
  template,
  setTemplate,
  validStudents,
  onGoToStudents,
}) => {
  const logoKotaInputRef = useRef<HTMLInputElement>(null);
  const logoSekolahInputRef = useRef<HTMLInputElement>(null);
  const ttdInputRef = useRef<HTMLInputElement>(null);

  const [selectedTarget, setSelectedTarget] = useState<SelectableTarget>({
    kind: 'field',
    key: 'nama',
  });
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [previewStudentIdx, setPreviewStudentIdx] = useState(0);

  const updateIdentity = (patch: Partial<SchoolIdentityConfig>) => {
    setTemplate((prev) => ({
      ...prev,
      identity: {
        ...prev.identity,
        ...patch,
      },
    }));
  };

  const handleLogoFile = async (logoKey: LogoKey, file: File | undefined) => {
    if (!file) return;
    setUploadError(null);
    try {
      const loaded = await loadLogoImage(file);
      setTemplate((prev) => ({
        ...prev,
        logos: {
          ...prev.logos,
          [logoKey]: {
            ...prev.logos[logoKey],
            dataUrl: loaded.dataUrl,
            fileName: loaded.fileName,
            visible: true,
          },
        },
      }));
      setSelectedTarget({ kind: 'logo', key: logoKey });
    } catch {
      setUploadError(`Gagal memuat ${logoKey === 'logoKota' ? 'Logo Kota' : 'Logo Sekolah'}.`);
    }
  };

  const handleTtdFile = async (file: File | undefined) => {
    if (!file) return;
    setUploadError(null);
    try {
      const loaded = await loadLogoImage(file);
      updateIdentity({
        ttdDataUrl: loaded.dataUrl,
        ttdFileName: loaded.fileName,
      });
    } catch {
      setUploadError('Gagal memuat gambar tanda tangan Kepala Sekolah.');
    }
  };

  const removeLogo = (logoKey: LogoKey) => {
    setTemplate((prev) => ({
      ...prev,
      logos: {
        ...prev.logos,
        [logoKey]: {
          ...prev.logos[logoKey],
          dataUrl: null,
          fileName: null,
        },
      },
    }));
    if (selectedTarget?.kind === 'logo' && selectedTarget.key === logoKey) {
      setSelectedTarget({ kind: 'field', key: 'nama' });
    }
  };

  const updateField = (key: FieldKey, patch: Partial<FieldConfig>) => {
    setTemplate((prev) => ({
      ...prev,
      fields: {
        ...prev.fields,
        [key]: {
          ...prev.fields[key],
          ...patch,
        },
      },
    }));
  };

  const updateLogo = (key: LogoKey, patch: Partial<LogoConfig>) => {
    setTemplate((prev) => ({
      ...prev,
      logos: {
        ...prev.logos,
        [key]: {
          ...prev.logos[key],
          ...patch,
        },
      },
    }));
  };

  const resetPositions = () => {
    setTemplate((prev) => ({
      ...prev,
      fields: { ...DEFAULT_FIELDS },
      logos: {
        logoKota: {
          ...DEFAULT_LOGOS.logoKota,
          dataUrl: prev.logos.logoKota.dataUrl,
          fileName: prev.logos.logoKota.fileName,
        },
        logoSekolah: {
          ...DEFAULT_LOGOS.logoSekolah,
          dataUrl: prev.logos.logoSekolah.dataUrl,
          fileName: prev.logos.logoSekolah.fileName,
        },
      },
    }));
  };

  const activeField: FieldConfig | null =
    selectedTarget?.kind === 'field' ? template.fields[selectedTarget.key] : null;
  const activeLogo: LogoConfig | null =
    selectedTarget?.kind === 'logo' ? template.logos[selectedTarget.key] : null;

  const previewStudent =
    validStudents.length > 0
      ? validStudents[Math.min(previewStudentIdx, validStudents.length - 1)]
      : null;

  const previewValues = previewStudent
    ? {
        nama: previewStudent.nama,
        nomorTempatDuduk: previewStudent.nomorTempatDuduk,
        ruangan: previewStudent.ruangan,
      }
    : {
        nama: '[Nama Siswa]',
        nomorTempatDuduk: '[No. Tempat Duduk]',
        ruangan: '[Ruangan]',
      };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[380px_minmax(0,1fr)] items-start">
      {/* Left Configuration Panel */}
      <section
        aria-label="Panel Pengaturan Identitas, Logo, dan Posisi Teks"
        className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-200"
      >
        {/* 1. Identitas Sekolah & Kepala Sekolah */}
        <div className="p-4 space-y-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              1. Identitas Sekolah Dasar
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Desain kartu ASAS SD sudah siap pakai. Lengkapi identitas sekolah di bawah.
            </p>
          </div>

          <div className="space-y-2.5">
            <label className="block space-y-1">
              <span className="block text-xs font-medium text-slate-600">
                Pemerintah Kota / Kabupaten (Kiri Atas)
              </span>
              <input
                type="text"
                value={template.identity.namaKota}
                onChange={(e) => updateIdentity({ namaKota: e.target.value })}
                placeholder="Contoh: PEMERINTAH KOTA SURABAYA"
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </label>

            <label className="block space-y-1">
              <span className="block text-xs font-medium text-slate-600">
                Nama Sekolah Dasar (Kanan Atas)
              </span>
              <input
                type="text"
                value={template.identity.namaSekolah}
                onChange={(e) => updateIdentity({ namaSekolah: e.target.value })}
                placeholder="Contoh: SDN SUKAMAJU 01"
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </label>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="block space-y-1">
                <span className="block text-xs font-medium text-slate-600">
                  Tahun Pelajaran
                </span>
                <input
                  type="text"
                  value={template.identity.tahunPelajaran}
                  onChange={(e) => updateIdentity({ tahunPelajaran: e.target.value })}
                  placeholder="2026/2027"
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </label>

              <label className="block space-y-1">
                <span className="block text-xs font-medium text-slate-600">
                  NIP Kepala Sekolah
                </span>
                <input
                  type="text"
                  value={template.identity.nipKepalaSekolah}
                  onChange={(e) => updateIdentity({ nipKepalaSekolah: e.target.value })}
                  placeholder="Opsional"
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="block text-xs font-medium text-slate-600">
                Nama Kepala Sekolah
              </span>
              <input
                type="text"
                value={template.identity.namaKepalaSekolah}
                onChange={(e) => updateIdentity({ namaKepalaSekolah: e.target.value })}
                placeholder="Kosongkan jika ingin garis tanda tangan manual"
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </label>

            <div className="flex items-center justify-between gap-2 pt-0.5">
              <input
                ref={ttdInputRef}
                type="file"
                accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                aria-label="Upload tanda tangan Kepala Sekolah"
                className="sr-only"
                onChange={(e) => {
                  handleTtdFile(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
              <span className="text-xs text-slate-600">Tanda Tangan Kepsek (Opsional)</span>
              {template.identity.ttdDataUrl ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => ttdInputRef.current?.click()}
                    className="text-xs font-medium text-blue-700 hover:underline"
                  >
                    Ganti TTD
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateIdentity({ ttdDataUrl: null, ttdFileName: null })
                    }
                    className="text-xs font-medium text-red-600 hover:underline"
                  >
                    Hapus
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => ttdInputRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Upload className="h-3 w-3" />
                  Upload TTD
                </button>
              )}
            </div>
          </div>
        </div>

        {/* 2. Upload Logo Kota (Kiri) & Logo Sekolah (Kanan) */}
        <div className="p-4 space-y-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              2. Logo Kota & Logo Sekolah (SD)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Pasang Logo Kota di kiri atas dan Logo Sekolah di kanan atas kartu.
            </p>
          </div>

          <input
            ref={logoKotaInputRef}
            type="file"
            accept=".jpg,.jpeg,.png,image/jpeg,image/png"
            aria-label="Upload Logo Kota di kiri"
            className="sr-only"
            onChange={(e) => {
              handleLogoFile('logoKota', e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          <input
            ref={logoSekolahInputRef}
            type="file"
            accept=".jpg,.jpeg,.png,image/jpeg,image/png"
            aria-label="Upload Logo Sekolah di kanan"
            className="sr-only"
            onChange={(e) => {
              handleLogoFile('logoSekolah', e.target.files?.[0]);
              e.target.value = '';
            }}
          />

          <div className="grid grid-cols-2 gap-3">
            {/* Logo Kota Kiri */}
            <div className="rounded-lg border border-slate-200 p-3 space-y-2">
              <div className="text-xs font-semibold text-slate-800">
                Logo Kota (Kiri)
              </div>
              {template.logos.logoKota.dataUrl ? (
                <div className="space-y-2">
                  <div className="flex h-12 items-center justify-center rounded bg-slate-50 p-1">
                    <img
                      src={template.logos.logoKota.dataUrl}
                      alt="Pratinjau Logo Kota"
                      referrerPolicy="no-referrer"
                      className="max-h-full max-w-full object-contain"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-1">
                    <button
                      type="button"
                      onClick={() => logoKotaInputRef.current?.click()}
                      className="text-[11px] font-medium text-blue-700 hover:underline whitespace-nowrap"
                    >
                      Ganti
                    </button>
                    <button
                      type="button"
                      onClick={() => removeLogo('logoKota')}
                      aria-label="Hapus Logo Kota"
                      className="text-[11px] font-medium text-red-600 hover:underline whitespace-nowrap"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => logoKotaInputRef.current?.click()}
                  className="flex h-14 w-full flex-col items-center justify-center gap-1 rounded-md border border-dashed border-slate-300 bg-slate-50 text-[11px] font-medium text-slate-600 hover:border-blue-400 hover:text-blue-700 transition-colors"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Upload Kiri
                </button>
              )}
            </div>

            {/* Logo Sekolah Kanan */}
            <div className="rounded-lg border border-slate-200 p-3 space-y-2">
              <div className="text-xs font-semibold text-slate-800">
                Logo Sekolah (Kanan)
              </div>
              {template.logos.logoSekolah.dataUrl ? (
                <div className="space-y-2">
                  <div className="flex h-12 items-center justify-center rounded bg-slate-50 p-1">
                    <img
                      src={template.logos.logoSekolah.dataUrl}
                      alt="Pratinjau Logo Sekolah"
                      referrerPolicy="no-referrer"
                      className="max-h-full max-w-full object-contain"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-1">
                    <button
                      type="button"
                      onClick={() => logoSekolahInputRef.current?.click()}
                      className="text-[11px] font-medium text-blue-700 hover:underline whitespace-nowrap"
                    >
                      Ganti
                    </button>
                    <button
                      type="button"
                      onClick={() => removeLogo('logoSekolah')}
                      aria-label="Hapus Logo Sekolah"
                      className="text-[11px] font-medium text-red-600 hover:underline whitespace-nowrap"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => logoSekolahInputRef.current?.click()}
                  className="flex h-14 w-full flex-col items-center justify-center gap-1 rounded-md border border-dashed border-slate-300 bg-slate-50 text-[11px] font-medium text-slate-600 hover:border-blue-400 hover:text-blue-700 transition-colors"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Upload Kanan
                </button>
              )}
            </div>
          </div>

          {uploadError && (
            <p role="alert" className="text-xs font-medium text-red-600">
              {uploadError}
            </p>
          )}
        </div>

        {/* 3. Penyesuaian Posisi Teks & Logo */}
        <div className="p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                3. Posisi Teks & Logo
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Geser di pratinjau atau atur koordinat jika diperlukan.
              </p>
            </div>
            <button
              type="button"
              onClick={resetPositions}
              title="Kembalikan ke posisi awal"
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5 rounded-lg bg-slate-100 p-1">
            {(['nama', 'nomorTempatDuduk', 'ruangan'] as FieldKey[]).map((key) => {
              const isActive = selectedTarget?.kind === 'field' && selectedTarget.key === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedTarget({ kind: 'field', key })}
                  className={`flex-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {key === 'nama'
                    ? 'Nama'
                    : key === 'nomorTempatDuduk'
                      ? 'No. Duduk'
                      : 'Ruangan'}
                </button>
              );
            })}
            {template.logos.logoKota.dataUrl && (
              <button
                type="button"
                onClick={() => setSelectedTarget({ kind: 'logo', key: 'logoKota' })}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  selectedTarget?.kind === 'logo' && selectedTarget.key === 'logoKota'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Logo Kota
              </button>
            )}
            {template.logos.logoSekolah.dataUrl && (
              <button
                type="button"
                onClick={() => setSelectedTarget({ kind: 'logo', key: 'logoSekolah' })}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  selectedTarget?.kind === 'logo' && selectedTarget.key === 'logoSekolah'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Logo Sekolah
              </button>
            )}
          </div>

          {activeField && (
            <div className="space-y-2.5 pt-1">
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="block text-xs font-medium text-slate-600">
                    Posisi Kiri / X (%)
                  </span>
                  <input
                    type="number"
                    step="0.5"
                    min={0}
                    max={95}
                    value={activeField.x}
                    onChange={(e) =>
                      updateField(activeField.key, {
                        x: clampPercentage(parseFloat(e.target.value), 0, 95),
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="block text-xs font-medium text-slate-600">
                    Posisi Atas / Y (%)
                  </span>
                  <input
                    type="number"
                    step="0.5"
                    min={0}
                    max={95}
                    value={activeField.y}
                    onChange={(e) =>
                      updateField(activeField.key, {
                        y: clampPercentage(parseFloat(e.target.value), 0, 95),
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="block text-xs font-medium text-slate-600">
                    Ukuran Huruf
                  </span>
                  <input
                    type="number"
                    min={12}
                    max={54}
                    value={activeField.fontSize}
                    onChange={(e) =>
                      updateField(activeField.key, {
                        fontSize: clampPercentage(parseFloat(e.target.value), 12, 54),
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="block text-xs font-medium text-slate-600">
                    Lebar Area Teks (%)
                  </span>
                  <input
                    type="number"
                    min={10}
                    max={80}
                    value={activeField.maxWidth}
                    onChange={(e) =>
                      updateField(activeField.key, {
                        maxWidth: clampPercentage(parseFloat(e.target.value), 10, 80),
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </label>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <label className="space-y-1">
                  <span className="block text-xs font-medium text-slate-600">Ketebalan</span>
                  <select
                    value={activeField.fontWeight}
                    onChange={(e) =>
                      updateField(activeField.key, {
                        fontWeight: e.target.value as FieldConfig['fontWeight'],
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                  >
                    <option value="normal">Normal</option>
                    <option value="semibold">Sedang</option>
                    <option value="bold">Tebal</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="block text-xs font-medium text-slate-600">Perataan</span>
                  <select
                    value={activeField.align}
                    onChange={(e) =>
                      updateField(activeField.key, {
                        align: e.target.value as FieldConfig['align'],
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                  >
                    <option value="left">Kiri</option>
                    <option value="center">Tengah</option>
                    <option value="right">Kanan</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="block text-xs font-medium text-slate-600">Warna</span>
                  <input
                    type="color"
                    value={activeField.color}
                    onChange={(e) =>
                      updateField(activeField.key, { color: e.target.value })
                    }
                    className="h-8 w-full cursor-pointer rounded-lg border border-slate-300 bg-white p-0.5"
                  />
                </label>
              </div>
            </div>
          )}

          {activeLogo && (
            <div className="space-y-2.5 pt-1">
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="block text-xs font-medium text-slate-600">
                    Posisi Kiri / X (%)
                  </span>
                  <input
                    type="number"
                    step="0.5"
                    min={0}
                    max={95}
                    value={activeLogo.x}
                    onChange={(e) =>
                      updateLogo(activeLogo.key, {
                        x: clampPercentage(parseFloat(e.target.value), 0, 95),
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="block text-xs font-medium text-slate-600">
                    Posisi Atas / Y (%)
                  </span>
                  <input
                    type="number"
                    step="0.5"
                    min={0}
                    max={95}
                    value={activeLogo.y}
                    onChange={(e) =>
                      updateLogo(activeLogo.key, {
                        y: clampPercentage(parseFloat(e.target.value), 0, 95),
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="block text-xs font-medium text-slate-600">
                    Lebar Logo (%)
                  </span>
                  <input
                    type="number"
                    step="0.5"
                    min={2}
                    max={30}
                    value={activeLogo.width}
                    onChange={(e) =>
                      updateLogo(activeLogo.key, {
                        width: clampPercentage(parseFloat(e.target.value), 2, 30),
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="block text-xs font-medium text-slate-600">
                    Tinggi Logo (%)
                  </span>
                  <input
                    type="number"
                    step="0.5"
                    min={2}
                    max={35}
                    value={activeLogo.height}
                    onChange={(e) =>
                      updateLogo(activeLogo.key, {
                        height: clampPercentage(parseFloat(e.target.value), 2, 35),
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </label>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Right Interactive Preview Area */}
      <section
        aria-label="Pratinjau Template Kartu Ujian"
        className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Pratinjau Kartu ASAS SD (8,5 × 5,5 cm)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Ukuran standar kartu identitas (8,5 × 5,5 cm). Geser teks atau logo jika ingin menyesuaikan.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {validStudents.length > 0 && (
              <label className="flex items-center gap-2 text-xs text-slate-600">
                <span className="whitespace-nowrap">Pratinjau data:</span>
                <select
                  value={Math.min(previewStudentIdx, validStudents.length - 1)}
                  onChange={(e) => setPreviewStudentIdx(Number(e.target.value))}
                  className="max-w-[180px] rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-600 focus:outline-none"
                >
                  {validStudents.map((s, idx) => (
                    <option key={s.id} value={idx}>
                      {s.nama} ({s.nomorTempatDuduk})
                    </option>
                  ))}
                </select>
              </label>
            )}

            <button
              type="button"
              onClick={onGoToStudents}
              className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
            >
              Lanjut ke Import Siswa
            </button>
          </div>
        </div>

        <div className="rounded-lg bg-slate-100 p-4 sm:p-6 flex items-center justify-center">
          <div className="w-full max-w-[820px] shadow-sm bg-white">
            <CardPreviewCanvas
              template={template}
              values={previewValues}
              interactive
              selectedTarget={selectedTarget}
              onSelectTarget={setSelectedTarget}
              onUpdateFieldPos={(key, x, y) => updateField(key, { x, y })}
              onUpdateLogoPos={(key, x, y) => updateLogo(key, { x, y })}
            />
          </div>
        </div>
      </section>
    </div>
  );
};
