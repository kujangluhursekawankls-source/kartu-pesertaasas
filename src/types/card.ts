export type MenuTab = 'template' | 'students' | 'results';

export type FieldKey = 'nama' | 'nomorTempatDuduk' | 'ruangan';

export type LogoKey = 'logoKota' | 'logoSekolah';

export interface FieldConfig {
  key: FieldKey;
  label: string;
  x: number; // Percentage 0..100 from left
  y: number; // Percentage 0..100 from top
  fontSize: number; // Relative points for 1000px card width (e.g. 33 = 3.3% of width)
  fontWeight: 'normal' | 'semibold' | 'bold';
  color: string;
  align: 'left' | 'center' | 'right';
  maxWidth: number; // Percentage 10..80 of card width
  visible: boolean;
}

export interface LogoConfig {
  key: LogoKey;
  label: string;
  dataUrl: string | null;
  fileName: string | null;
  x: number; // Percentage 0..100 from left
  y: number; // Percentage 0..100 from top
  width: number; // Percentage 2..30 of card width
  height: number; // Percentage 2..35 of card height
  visible: boolean;
}

export interface SchoolIdentityConfig {
  namaKota: string;
  namaSekolah: string;
  tahunPelajaran: string;
  namaKepalaSekolah: string;
  nipKepalaSekolah: string;
  ttdDataUrl: string | null;
  ttdFileName: string | null;
}

export interface TemplateState {
  width: number;
  height: number;
  identity: SchoolIdentityConfig;
  fields: Record<FieldKey, FieldConfig>;
  logos: Record<LogoKey, LogoConfig>;
}

export interface ColumnMapping {
  nama: string;
  nomorTempatDuduk: string;
  ruangan: string;
}

export interface StudentRecord {
  id: string;
  rowIndex: number;
  nama: string;
  nomorTempatDuduk: string;
  ruangan: string;
  isValid: boolean;
  errors: string[];
}

export interface ParsedSheet {
  headers: string[];
  rows: Record<string, unknown>[];
}

export interface ParsedWorkbook {
  fileName: string;
  sheetNames: string[];
  sheets: Record<string, ParsedSheet>;
}

export interface A4LayoutConfig {
  cardsPerPage: 6 | 8 | 9 | 10 | 12 | 15 | 16 | 18 | 20 | 24;
  orientation: 'portrait' | 'landscape';
  marginMm: number;
  gapMm: number;
  showCutLines: boolean;
}

// Physical ID-card size: 8.5 cm x 5.5 cm (85 mm x 55 mm)
export const CARD_PHYSICAL_WIDTH_MM = 85;
export const CARD_PHYSICAL_HEIGHT_MM = 55;

export const DEFAULT_IDENTITY: SchoolIdentityConfig = {
  namaKota: 'PEMERINTAH KOTA',
  namaSekolah: 'SEKOLAH DASAR NEGERI',
  tahunPelajaran: '2026/2027',
  namaKepalaSekolah: '',
  nipKepalaSekolah: '',
  ttdDataUrl: null,
  ttdFileName: null,
};

export const DEFAULT_FIELDS: Record<FieldKey, FieldConfig> = {
  nama: {
    key: 'nama',
    label: 'Nama Siswa',
    x: 26.5,
    y: 33.0,
    fontSize: 34,
    fontWeight: 'bold',
    color: '#0f172a',
    align: 'left',
    maxWidth: 68,
    visible: true,
  },
  nomorTempatDuduk: {
    key: 'nomorTempatDuduk',
    label: 'Nomor Tempat Duduk',
    x: 26.5,
    y: 55.5,
    fontSize: 29,
    fontWeight: 'bold',
    color: '#991b1b',
    align: 'left',
    maxWidth: 30,
    visible: true,
  },
  ruangan: {
    key: 'ruangan',
    label: 'Ruangan',
    x: 59.5,
    y: 55.5,
    fontSize: 26,
    fontWeight: 'bold',
    color: '#0f172a',
    align: 'left',
    maxWidth: 35,
    visible: true,
  },
};

export const DEFAULT_LOGOS: Record<LogoKey, LogoConfig> = {
  logoKota: {
    key: 'logoKota',
    label: 'Logo Kota (Kiri)',
    dataUrl: null,
    fileName: null,
    x: 2.8,
    y: 2.4,
    width: 9.2,
    height: 16.5,
    visible: true,
  },
  logoSekolah: {
    key: 'logoSekolah',
    label: 'Logo Sekolah (Kanan)',
    dataUrl: null,
    fileName: null,
    x: 88.0,
    y: 2.4,
    width: 9.2,
    height: 16.5,
    visible: true,
  },
};

export const DEFAULT_TEMPLATE_STATE: TemplateState = {
  width: 1700,
  height: 1100,
  identity: DEFAULT_IDENTITY,
  fields: DEFAULT_FIELDS,
  logos: DEFAULT_LOGOS,
};

export const DEFAULT_A4_LAYOUT: A4LayoutConfig = {
  cardsPerPage: 10,
  orientation: 'portrait',
  marginMm: 4,
  gapMm: 2.5,
  showCutLines: true,
};
