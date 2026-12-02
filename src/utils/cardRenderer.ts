import { jsPDF } from 'jspdf';
import type { A4LayoutConfig, FieldConfig, LogoConfig, StudentRecord, TemplateState } from '../types/card';
import { calculateCardSlotGeometry, paginateItems } from './a4Layout';

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Gagal memuat gambar logo atau tanda tangan.'));
    img.src = src;
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Gagal membaca file.'));
      }
    };
    reader.onerror = () => reject(new Error('Gagal membaca file.'));
    reader.readAsDataURL(file);
  });
}

export async function loadLogoImage(file: File): Promise<{
  dataUrl: string;
  fileName: string;
}> {
  const dataUrl = await readFileAsDataUrl(file);
  await loadImageElement(dataUrl);
  return {
    dataUrl,
    fileName: file.name,
  };
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidthPx: number,
  fontSizePx: number,
  fontWeight: FieldConfig['fontWeight'],
  color: string,
  align: FieldConfig['align'],
) {
  const weightNum = fontWeight === 'bold' ? '700' : fontWeight === 'semibold' ? '600' : '400';
  const fontFamily = '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
  let activeFontSize = fontSizePx;
  ctx.font = `${weightNum} ${activeFontSize}px ${fontFamily}`;

  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];

  if (words.length === 0) return;

  let currentLine = words[0];
  for (let i = 1; i < words.length; i += 1) {
    const testLine = `${currentLine} ${words[i]}`;
    if (ctx.measureText(testLine).width <= maxWidthPx) {
      currentLine = testLine;
    } else {
      lines.push(currentLine);
      currentLine = words[i];
    }
  }
  lines.push(currentLine);

  const widestLine = Math.max(...lines.map((line) => ctx.measureText(line).width));
  if (widestLine > maxWidthPx && widestLine > 0) {
    const ratio = maxWidthPx / widestLine;
    activeFontSize = Math.max(8, activeFontSize * ratio);
    ctx.font = `${weightNum} ${activeFontSize}px ${fontFamily}`;
  }

  const lineHeight = activeFontSize * 1.22;

  ctx.fillStyle = color;
  ctx.textBaseline = 'top';
  ctx.textAlign = align;

  let drawX = x;
  if (align === 'center') {
    drawX = x + maxWidthPx / 2;
  } else if (align === 'right') {
    drawX = x + maxWidthPx;
  }

  lines.forEach((line, idx) => {
    ctx.fillText(line, drawX, y + idx * lineHeight);
  });
}

function drawImageContain(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number,
) {
  const scale = Math.min(boxW / img.naturalWidth, boxH / img.naturalHeight);
  const drawW = img.naturalWidth * scale;
  const drawH = img.naturalHeight * scale;
  const drawX = boxX + (boxW - drawW) / 2;
  const drawY = boxY + (boxH - drawH) / 2;
  ctx.drawImage(img, drawX, drawY, drawW, drawH);
}

function drawLogoInBox(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  logo: LogoConfig,
  canvasWidth: number,
  canvasHeight: number,
) {
  const boxX = (logo.x / 100) * canvasWidth;
  const boxY = (logo.y / 100) * canvasHeight;
  const boxW = (logo.width / 100) * canvasWidth;
  const boxH = (logo.height / 100) * canvasHeight;
  drawImageContain(ctx, img, boxX, boxY, boxW, boxH);
}

interface LoadedAssets {
  logoKotaImg: HTMLImageElement | null;
  logoSekolahImg: HTMLImageElement | null;
  ttdImg: HTMLImageElement | null;
}

async function preloadTemplateAssets(template: TemplateState): Promise<LoadedAssets> {
  const [logoKotaImg, logoSekolahImg, ttdImg] = await Promise.all([
    template.logos.logoKota.visible && template.logos.logoKota.dataUrl
      ? loadImageElement(template.logos.logoKota.dataUrl)
      : Promise.resolve(null),
    template.logos.logoSekolah.visible && template.logos.logoSekolah.dataUrl
      ? loadImageElement(template.logos.logoSekolah.dataUrl)
      : Promise.resolve(null),
    template.identity.ttdDataUrl
      ? loadImageElement(template.identity.ttdDataUrl)
      : Promise.resolve(null),
  ]);

  return { logoKotaImg, logoSekolahImg, ttdImg };
}

function drawBuiltInCardBackground(
  ctx: CanvasRenderingContext2D,
  template: TemplateState,
  w: number,
  h: number,
) {
  const sx = w / 1600;
  const sy = h / 900;
  const fontFamily = '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif';

  // Crisp white card background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);

  // Subtle decorative academic corner arcs (low contrast watermark)
  ctx.save();
  ctx.strokeStyle = 'rgba(19, 107, 179, 0.06)';
  ctx.lineWidth = 28 * sx;
  ctx.beginPath();
  ctx.arc(140 * sx, 760 * sy, 220 * sx, -Math.PI * 0.5, Math.PI * 0.2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(1480 * sx, 780 * sy, 180 * sx, Math.PI * 0.8, Math.PI * 1.6);
  ctx.stroke();
  ctx.restore();

  // Top navy banner with curved center arch
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(1600 * sx, 0);
  ctx.lineTo(1600 * sx, 232 * sy);
  ctx.lineTo(1360 * sx, 232 * sy);
  ctx.bezierCurveTo(1300 * sx, 232 * sy, 1285 * sx, 124 * sy, 1225 * sx, 124 * sy);
  ctx.lineTo(375 * sx, 124 * sy);
  ctx.bezierCurveTo(315 * sx, 124 * sy, 300 * sx, 232 * sy, 240 * sx, 232 * sy);
  ctx.lineTo(0, 232 * sy);
  ctx.closePath();
  ctx.fillStyle = '#0c2a4d';
  ctx.fill();

  // Gold arch trim along bottom of navy banner
  ctx.beginPath();
  ctx.moveTo(0, 232 * sy);
  ctx.lineTo(240 * sx, 232 * sy);
  ctx.bezierCurveTo(300 * sx, 232 * sy, 315 * sx, 124 * sy, 375 * sx, 124 * sy);
  ctx.lineTo(1225 * sx, 124 * sy);
  ctx.bezierCurveTo(1285 * sx, 124 * sy, 1300 * sx, 232 * sy, 1360 * sx, 232 * sy);
  ctx.lineTo(1600 * sx, 232 * sy);
  ctx.strokeStyle = '#c9a653';
  ctx.lineWidth = 7 * sx;
  ctx.stroke();
  ctx.restore();

  // Outer blue border & inner gold hairline border
  ctx.strokeStyle = '#136bb3';
  ctx.lineWidth = 10 * sx;
  ctx.strokeRect(5 * sx, 5 * sy, w - 10 * sx, h - 10 * sy);

  ctx.strokeStyle = '#c9a653';
  ctx.lineWidth = 3 * sx;
  ctx.strokeRect(18 * sx, 18 * sy, w - 36 * sx, h - 36 * sy);

  // Header Left (Kota) & Right (Sekolah Dasar)
  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'top';
  ctx.font = `700 ${20 * sx}px ${fontFamily}`;
  ctx.textAlign = 'left';
  ctx.fillText(
    (template.identity.namaKota || 'PEMERINTAH KOTA').toUpperCase(),
    208 * sx,
    46 * sy,
    560 * sx,
  );

  ctx.textAlign = 'right';
  ctx.fillText(
    (template.identity.namaSekolah || 'SEKOLAH DASAR NEGERI').toUpperCase(),
    1392 * sx,
    46 * sy,
    560 * sx,
  );

  // Center Title inside arch
  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'center';
  ctx.font = `700 ${32 * sx}px ${fontFamily}`;
  ctx.fillText('KARTU PESERTA ASAS', 800 * sx, 142 * sy);

  ctx.font = `700 ${25 * sx}px ${fontFamily}`;
  ctx.fillText('ASESMEN SUMATIF AKHIR SEMESTER', 800 * sx, 188 * sy);

  ctx.fillStyle = '#334155';
  ctx.font = `500 ${20 * sx}px ${fontFamily}`;
  ctx.fillText(
    `Tahun Pelajaran: ${template.identity.tahunPelajaran || '2026/2027'}`,
    800 * sx,
    234 * sy,
  );

  // Photo Box (3x4 cm)
  const photoX = 104 * sx;
  const photoY = 320 * sy;
  const photoW = 296 * sx;
  const photoH = 398 * sy;
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(photoX, photoY, photoW, photoH);
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 3 * sx;
  ctx.strokeRect(photoX, photoY, photoW, photoH);

  ctx.fillStyle = '#334155';
  ctx.textAlign = 'center';
  ctx.font = `600 ${28 * sx}px ${fontFamily}`;
  ctx.fillText('FOTO', photoX + photoW / 2, photoY + photoH * 0.39);
  ctx.fillText('SISWA', photoX + photoW / 2, photoY + photoH * 0.49);

  ctx.fillStyle = '#1e293b';
  ctx.font = `500 ${22 * sx}px ${fontFamily}`;
  ctx.fillText('3x4 cm', photoX + photoW / 2, 736 * sy);

  // Student Field Labels & Colons
  const labelRows: Array<{ label: string; yRatio: number }> = [
    { label: 'Nama', yRatio: 0.395 },
    { label: 'Nomor Tempat Duduk', yRatio: 0.485 },
    { label: 'Ruangan', yRatio: 0.575 },
  ];

  ctx.fillStyle = '#0f172a';
  ctx.font = `600 ${29 * sx}px ${fontFamily}`;
  labelRows.forEach((row) => {
    const yPx = row.yRatio * h;
    ctx.textAlign = 'left';
    ctx.fillText(row.label, 480 * sx, yPx);
    ctx.fillText(':', 856 * sx, yPx);

    // Dotted baseline guide under value area
    ctx.save();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2 * sx;
    ctx.setLineDash([4 * sx, 4 * sx]);
    ctx.beginPath();
    ctx.moveTo(892 * sx, yPx + 38 * sy);
    ctx.lineTo(1480 * sx, yPx + 38 * sy);
    ctx.stroke();
    ctx.restore();
  });

  // Principal Signature Block (Bottom Right)
  const sigCenterX = 1210 * sx;
  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'center';
  ctx.font = `500 ${20 * sx}px ${fontFamily}`;
  ctx.fillText('Mengetahui,', sigCenterX, 616 * sy);
  ctx.fillText('Kepala Sekolah,', sigCenterX, 646 * sy);

  const principalName = template.identity.namaKepalaSekolah.trim();
  const principalNip = template.identity.nipKepalaSekolah.trim();

  ctx.font = `700 ${20 * sx}px ${fontFamily}`;
  ctx.fillText(
    principalName || '........................................',
    sigCenterX,
    776 * sy,
    500 * sx,
  );

  ctx.font = `500 ${18 * sx}px ${fontFamily}`;
  ctx.fillText(
    principalNip ? `NIP. ${principalNip}` : 'NIP. ..................................',
    sigCenterX,
    808 * sy,
    500 * sx,
  );
}

function renderCardWithAssets(
  assets: LoadedAssets,
  template: TemplateState,
  student: StudentRecord,
  targetWidth = 1600,
): HTMLCanvasElement {
  const aspectRatio = template.width / template.height;
  const width = Math.max(1200, Math.min(2000, targetWidth));
  const height = Math.round(width / aspectRatio);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Gagal membuat kanvas render kartu.');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  drawBuiltInCardBackground(ctx, template, width, height);

  if (assets.logoKotaImg && template.logos.logoKota.visible) {
    drawLogoInBox(ctx, assets.logoKotaImg, template.logos.logoKota, width, height);
  }
  if (assets.logoSekolahImg && template.logos.logoSekolah.visible) {
    drawLogoInBox(ctx, assets.logoSekolahImg, template.logos.logoSekolah, width, height);
  }

  if (assets.ttdImg) {
    const ttdW = width * 0.16;
    const ttdH = height * 0.11;
    const ttdX = width * (1210 / 1600) - ttdW / 2;
    const ttdY = height * (676 / 900);
    drawImageContain(ctx, assets.ttdImg, ttdX, ttdY, ttdW, ttdH);
  }

  const valueMap: Record<keyof TemplateState['fields'], string> = {
    nama: student.nama,
    nomorTempatDuduk: student.nomorTempatDuduk,
    ruangan: student.ruangan,
  };

  (Object.keys(template.fields) as Array<keyof TemplateState['fields']>).forEach((key) => {
    const field = template.fields[key];
    if (!field.visible) return;

    const text = valueMap[key];
    if (!text) return;

    const xPx = (field.x / 100) * width;
    const yPx = (field.y / 100) * height;
    const maxWidthPx = (field.maxWidth / 100) * width;
    const fontSizePx = (field.fontSize / 1000) * width;

    drawWrappedText(
      ctx,
      text,
      xPx,
      yPx,
      maxWidthPx,
      fontSizePx,
      field.fontWeight,
      field.color,
      field.align,
    );
  });

  return canvas;
}

export async function exportAllCardsToPdf(
  template: TemplateState,
  students: StudentRecord[],
  layout: A4LayoutConfig,
  onProgress?: (done: number, total: number) => void,
): Promise<Blob> {
  if (students.length === 0) {
    throw new Error('Belum ada data siswa yang dapat dibuatkan kartu.');
  }

  const assets = await preloadTemplateAssets(template);
  const aspectRatio = template.width / template.height;

  const geo = calculateCardSlotGeometry(layout, aspectRatio);
  const pages = paginateItems(students, layout.cardsPerPage);

  const pdf = new jsPDF({
    orientation: layout.orientation,
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  let processed = 0;

  for (let pageIdx = 0; pageIdx < pages.length; pageIdx += 1) {
    if (pageIdx > 0) {
      pdf.addPage('a4', layout.orientation);
    }

    const pageStudents = pages[pageIdx];

    for (let slotIdx = 0; slotIdx < pageStudents.length; slotIdx += 1) {
      const student = pageStudents[slotIdx];
      const col = slotIdx % geo.cols;
      const row = Math.floor(slotIdx / geo.cols);

      const xMm = geo.startXMm + col * geo.stepXMm;
      const yMm = geo.startYMm + row * geo.stepYMm;

      const canvas = renderCardWithAssets(assets, template, student, 1600);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.95);

      pdf.addImage(dataUrl, 'JPEG', xMm, yMm, geo.cardWidthMm, geo.cardHeightMm, undefined, 'FAST');

      if (layout.showCutLines) {
        pdf.setDrawColor(148, 163, 184);
        pdf.setLineWidth(0.2);
        pdf.setLineDashPattern([1.5, 1.5], 0);
        pdf.rect(xMm, yMm, geo.cardWidthMm, geo.cardHeightMm);
        pdf.setLineDashPattern([], 0);
      }

      processed += 1;
      onProgress?.(processed, students.length);
    }
  }

  return pdf.output('blob');
}

export async function exportSingleStudentPdf(
  template: TemplateState,
  student: StudentRecord,
): Promise<Blob> {
  const assets = await preloadTemplateAssets(template);
  const aspectRatio = template.width / template.height;

  const pageWidthMm = 148;
  const pageHeightMm = pageWidthMm / aspectRatio;

  const pdf = new jsPDF({
    orientation: pageWidthMm >= pageHeightMm ? 'landscape' : 'portrait',
    unit: 'mm',
    format: [pageWidthMm, pageHeightMm],
    compress: true,
  });

  const canvas = renderCardWithAssets(assets, template, student, 1800);
  const dataUrl = canvas.toDataURL('image/jpeg', 0.96);

  pdf.addImage(dataUrl, 'JPEG', 0, 0, pageWidthMm, pageHeightMm, undefined, 'FAST');
  return pdf.output('blob');
}
