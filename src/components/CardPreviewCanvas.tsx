import React, { useRef, useState } from 'react';
import type { FieldKey, LogoKey, TemplateState } from '../types/card';
import { clampPercentage } from '../utils/a4Layout';

export type SelectableTarget =
  | { kind: 'field'; key: FieldKey }
  | { kind: 'logo'; key: LogoKey }
  | null;

interface CardPreviewCanvasProps {
  template: TemplateState;
  values: {
    nama: string;
    nomorTempatDuduk: string;
    ruangan: string;
  };
  interactive?: boolean;
  selectedTarget?: SelectableTarget;
  onSelectTarget?: (target: SelectableTarget) => void;
  onUpdateFieldPos?: (key: FieldKey, x: number, y: number) => void;
  onUpdateLogoPos?: (key: LogoKey, x: number, y: number) => void;
  className?: string;
}

export const CardPreviewCanvas: React.FC<CardPreviewCanvasProps> = ({
  template,
  values,
  interactive = false,
  selectedTarget = null,
  onSelectTarget,
  onUpdateFieldPos,
  onUpdateLogoPos,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState<{
    kind: 'field' | 'logo';
    key: FieldKey | LogoKey;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const aspectRatio = `${template.width} / ${template.height}`;

  const handlePointerDown = (
    e: React.PointerEvent<HTMLElement>,
    kind: 'field' | 'logo',
    key: FieldKey | LogoKey,
    origX: number,
    origY: number,
  ) => {
    if (!interactive) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    if (kind === 'field') {
      onSelectTarget?.({ kind: 'field', key: key as FieldKey });
    } else {
      onSelectTarget?.({ kind: 'logo', key: key as LogoKey });
    }
    setDragging({
      kind,
      key,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX,
      origY,
    });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!interactive || !dragging || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const deltaXPercent = ((e.clientX - dragging.startClientX) / rect.width) * 100;
    const deltaYPercent = ((e.clientY - dragging.startClientY) / rect.height) * 100;

    const nextX = Math.round(clampPercentage(dragging.origX + deltaXPercent, 0, 95) * 10) / 10;
    const nextY = Math.round(clampPercentage(dragging.origY + deltaYPercent, 0, 95) * 10) / 10;

    if (dragging.kind === 'field') {
      onUpdateFieldPos?.(dragging.key as FieldKey, nextX, nextY);
    } else {
      onUpdateLogoPos?.(dragging.key as LogoKey, nextX, nextY);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLElement>) => {
    if (!dragging) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setDragging(null);
  };

  const principalName = template.identity.namaKepalaSekolah.trim();
  const principalNip = template.identity.nipKepalaSekolah.trim();

  return (
    <div
      ref={containerRef}
      style={{ aspectRatio }}
      onClick={() => interactive && onSelectTarget?.(null)}
      className={`card-preview-container relative w-full overflow-hidden bg-white select-none ${className}`}
    >
      {/* Vector Built-In SD ASAS Card Frame, Header Banner, and Accents */}
      <svg
        viewBox="0 0 1600 900"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <rect x="0" y="0" width="1600" height="900" fill="#ffffff" />

        {/* Subtle academic corner arcs */}
        <circle
          cx="140"
          cy="760"
          r="220"
          fill="none"
          stroke="rgba(19, 107, 179, 0.06)"
          strokeWidth="28"
        />
        <circle
          cx="1480"
          cy="780"
          r="180"
          fill="none"
          stroke="rgba(19, 107, 179, 0.06)"
          strokeWidth="28"
        />

        {/* Navy top banner with curved center arch */}
        <path
          d="M 0 0 L 1600 0 L 1600 232 L 1360 232 C 1300 232 1285 124 1225 124 L 375 124 C 315 124 300 232 240 232 L 0 232 Z"
          fill="#0c2a4d"
        />

        {/* Gold arch accent */}
        <path
          d="M 0 232 L 240 232 C 300 232 315 124 375 124 L 1225 124 C 1285 124 1300 232 1360 232 L 1600 232"
          fill="none"
          stroke="#c9a653"
          strokeWidth="7"
        />

        {/* Outer blue border and inner gold border */}
        <rect
          x="5"
          y="5"
          width="1590"
          height="890"
          fill="none"
          stroke="#136bb3"
          strokeWidth="10"
        />
        <rect
          x="18"
          y="18"
          width="1564"
          height="864"
          fill="none"
          stroke="#c9a653"
          strokeWidth="3"
        />
      </svg>

      {/* Top Header Text (Kota Left, SD Right) */}
      <div
        style={{
          left: '13%',
          top: '5.1%',
          width: '35%',
          fontSize: '1.25cqw',
        }}
        className="pointer-events-none absolute truncate font-bold uppercase tracking-tight text-white"
      >
        {(template.identity.namaKota || 'PEMERINTAH KOTA').toUpperCase()}
      </div>
      <div
        style={{
          right: '13%',
          top: '5.1%',
          width: '35%',
          fontSize: '1.25cqw',
        }}
        className="pointer-events-none absolute truncate text-right font-bold uppercase tracking-tight text-white"
      >
        {(template.identity.namaSekolah || 'SEKOLAH DASAR NEGERI').toUpperCase()}
      </div>

      {/* Center Arch Title */}
      <div
        style={{ left: '22%', right: '22%', top: '15.8%' }}
        className="pointer-events-none absolute text-center"
      >
        <div
          style={{ fontSize: '2.0cqw', lineHeight: 1.2 }}
          className="font-bold tracking-tight text-slate-900"
        >
          KARTU PESERTA ASAS
        </div>
        <div
          style={{ fontSize: '1.56cqw', lineHeight: 1.25 }}
          className="font-bold text-slate-900"
        >
          ASESMEN SUMATIF AKHIR SEMESTER
        </div>
        <div
          style={{ fontSize: '1.25cqw', lineHeight: 1.35 }}
          className="font-medium text-slate-700"
        >
          Tahun Pelajaran: {template.identity.tahunPelajaran || '2026/2027'}
        </div>
      </div>

      {/* Photo Box (3x4 cm) */}
      <div
        style={{
          left: '6.5%',
          top: '35.5%',
          width: '18.5%',
          height: '44.2%',
          borderWidth: '0.18cqw',
        }}
        className="pointer-events-none absolute flex flex-col items-center justify-center border-slate-600 bg-slate-200 text-center text-slate-700"
      >
        <span style={{ fontSize: '1.75cqw', lineHeight: 1.2 }} className="font-semibold">
          FOTO
        </span>
        <span style={{ fontSize: '1.75cqw', lineHeight: 1.2 }} className="font-semibold">
          SISWA
        </span>
      </div>
      <div
        style={{
          left: '6.5%',
          top: '81.8%',
          width: '18.5%',
          fontSize: '1.38cqw',
        }}
        className="pointer-events-none absolute text-center font-medium text-slate-800"
      >
        3x4 cm
      </div>

      {/* Static Field Labels, Colons & Dotted Guides */}
      {[
        { label: 'Nama', top: '39.5%' },
        { label: 'Nomor Tempat Duduk', top: '48.5%' },
        { label: 'Ruangan', top: '57.5%' },
      ].map((row) => (
        <React.Fragment key={row.label}>
          <div
            style={{
              left: '30%',
              top: row.top,
              width: '23%',
              fontSize: '1.8cqw',
              lineHeight: 1.22,
            }}
            className="pointer-events-none absolute font-semibold text-slate-900"
          >
            {row.label}
          </div>
          <div
            style={{
              left: '53.5%',
              top: row.top,
              fontSize: '1.8cqw',
              lineHeight: 1.22,
            }}
            className="pointer-events-none absolute font-semibold text-slate-900"
          >
            :
          </div>
          <div
            style={{
              left: '55.8%',
              top: `calc(${row.top} + 2.35cqw)`,
              width: '36.7%',
              borderBottomWidth: '0.12cqw',
            }}
            className="pointer-events-none absolute border-b border-dashed border-slate-300"
          />
        </React.Fragment>
      ))}

      {/* Principal Signature Block */}
      <div
        style={{
          left: '58%',
          top: '68.4%',
          width: '35%',
        }}
        className="pointer-events-none absolute text-center text-slate-900"
      >
        <div style={{ fontSize: '1.25cqw', lineHeight: 1.3 }} className="font-medium">
          Mengetahui,
        </div>
        <div style={{ fontSize: '1.25cqw', lineHeight: 1.3 }} className="font-medium">
          Kepala Sekolah,
        </div>
      </div>

      {template.identity.ttdDataUrl && (
        <div
          style={{
            left: '67.5%',
            top: '75.1%',
            width: '16%',
            height: '11%',
          }}
          className="pointer-events-none absolute flex items-center justify-center"
        >
          <img
            src={template.identity.ttdDataUrl}
            alt="Tanda tangan Kepala Sekolah"
            referrerPolicy="no-referrer"
            className="h-full w-full object-contain"
          />
        </div>
      )}

      <div
        style={{
          left: '58%',
          top: '86.2%',
          width: '35%',
        }}
        className="pointer-events-none absolute text-center text-slate-900"
      >
        <div
          style={{ fontSize: '1.25cqw', lineHeight: 1.25 }}
          className="truncate font-bold"
        >
          {principalName || '........................................'}
        </div>
        <div
          style={{ fontSize: '1.12cqw', lineHeight: 1.3 }}
          className="truncate font-medium"
        >
          {principalNip
            ? `NIP. ${principalNip}`
            : 'NIP. ..................................'}
        </div>
      </div>

      {/* Uploaded Logos (Kota kiri, Sekolah kanan) + Subtle Editor Guide When Empty */}
      {(['logoKota', 'logoSekolah'] as LogoKey[]).map((logoKey) => {
        const logo = template.logos[logoKey];
        if (!logo.visible) return null;

        if (!logo.dataUrl) {
          if (!interactive) return null;
          return (
            <div
              key={logoKey}
              style={{
                left: `${logo.x}%`,
                top: `${logo.y}%`,
                width: `${logo.width}%`,
                height: `${logo.height}%`,
                fontSize: '0.82cqw',
              }}
              className="pointer-events-none absolute flex items-center justify-center rounded border border-dashed border-white/40 text-center font-medium text-white/70 px-1"
            >
              {logoKey === 'logoKota' ? 'Logo Kota' : 'Logo SD'}
            </div>
          );
        }

        const isSelected =
          interactive && selectedTarget?.kind === 'logo' && selectedTarget.key === logoKey;

        return (
          <div
            key={logoKey}
            role={interactive ? 'button' : undefined}
            tabIndex={interactive ? 0 : undefined}
            aria-label={interactive ? `Posisikan ${logo.label}` : logo.label}
            onPointerDown={(e) => handlePointerDown(e, 'logo', logoKey, logo.x, logo.y)}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onClick={(e) => {
              if (interactive) {
                e.stopPropagation();
                onSelectTarget?.({ kind: 'logo', key: logoKey });
              }
            }}
            style={{
              left: `${logo.x}%`,
              top: `${logo.y}%`,
              width: `${logo.width}%`,
              height: `${logo.height}%`,
            }}
            className={`absolute flex items-center justify-center ${
              interactive
                ? `cursor-move touch-none transition-shadow ${
                    isSelected
                      ? 'ring-2 ring-amber-400 bg-white/10'
                      : 'hover:ring-1 hover:ring-amber-300'
                  }`
                : 'pointer-events-none'
            }`}
          >
            <img
              src={logo.dataUrl}
              alt={logo.label}
              referrerPolicy="no-referrer"
              draggable={false}
              className="h-full w-full object-contain pointer-events-none"
            />
          </div>
        );
      })}

      {/* Student Text Fields */}
      {(['nama', 'nomorTempatDuduk', 'ruangan'] as FieldKey[]).map((fieldKey) => {
        const field = template.fields[fieldKey];
        if (!field.visible) return null;

        const textValue = values[fieldKey];
        const isSelected =
          interactive && selectedTarget?.kind === 'field' && selectedTarget.key === fieldKey;

        return (
          <div
            key={fieldKey}
            role={interactive ? 'button' : undefined}
            tabIndex={interactive ? 0 : undefined}
            aria-label={interactive ? `Geser posisi ${field.label}` : undefined}
            onPointerDown={(e) => handlePointerDown(e, 'field', fieldKey, field.x, field.y)}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onClick={(e) => {
              if (interactive) {
                e.stopPropagation();
                onSelectTarget?.({ kind: 'field', key: fieldKey });
              }
            }}
            style={{
              left: `${field.x}%`,
              top: `${field.y}%`,
              width: `${field.maxWidth}%`,
              fontSize: `${field.fontSize * 0.1}cqw`,
              lineHeight: 1.22,
              fontWeight:
                field.fontWeight === 'bold' ? 700 : field.fontWeight === 'semibold' ? 600 : 400,
              color: field.color,
              textAlign: field.align,
            }}
            className={`absolute break-words ${
              interactive
                ? `cursor-move touch-none rounded-[2px] ${
                    isSelected
                      ? 'ring-2 ring-blue-600 bg-blue-500/10'
                      : 'ring-1 ring-dashed ring-blue-500/60 hover:ring-blue-600'
                  }`
                : 'pointer-events-none'
            }`}
          >
            {textValue}
          </div>
        );
      })}
    </div>
  );
};
