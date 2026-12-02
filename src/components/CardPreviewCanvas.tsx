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
      {/* Vector Built-In 8.5 x 5.5 cm SD ASAS Card Frame & Banner (1700 x 1100 coordinate space) */}
      <svg
        viewBox="0 0 1700 1100"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <rect x="0" y="0" width="1700" height="1100" fill="#ffffff" />

        {/* Subtle academic corner arcs */}
        <circle
          cx="120"
          cy="940"
          r="240"
          fill="none"
          stroke="rgba(185, 28, 28, 0.055)"
          strokeWidth="30"
        />
        <circle
          cx="1590"
          cy="960"
          r="200"
          fill="none"
          stroke="rgba(185, 28, 28, 0.055)"
          strokeWidth="30"
        />

        {/* SD Merah Putih top banner with curved center arch */}
        <path
          d="M 0 0 L 1700 0 L 1700 232 L 1435 232 C 1370 232 1355 118 1295 118 L 405 118 C 345 118 330 232 265 232 L 0 232 Z"
          fill="#991b1b"
        />

        {/* Gold arch accent */}
        <path
          d="M 0 232 L 265 232 C 330 232 345 118 405 118 L 1295 118 C 1355 118 1370 232 1435 232 L 1700 232"
          fill="none"
          stroke="#c9a653"
          strokeWidth="8"
        />

        {/* Outer SD red border and inner gold border */}
        <rect
          x="6"
          y="6"
          width="1688"
          height="1088"
          fill="none"
          stroke="#b91c1c"
          strokeWidth="12"
        />
        <rect
          x="22"
          y="22"
          width="1656"
          height="1056"
          fill="none"
          stroke="#c9a653"
          strokeWidth="3.5"
        />

        {/* Photo Box rendered as SVG so browser Print always draws it */}
        <rect
          x="78.2"
          y="313.5"
          width="314.5"
          height="500.5"
          fill="#e2e8f0"
          stroke="#475569"
          strokeWidth="3.5"
        />
      </svg>

      {/* Top Header Text (Kota Left, SD Right) */}
      <div
        style={{
          left: '13.5%',
          top: '3.8%',
          width: '35%',
          fontSize: '1.65cqw',
        }}
        className="pointer-events-none absolute truncate font-bold uppercase text-white"
      >
        {(template.identity.namaKota || 'PEMERINTAH KOTA').toUpperCase()}
      </div>
      <div
        style={{
          right: '13.5%',
          top: '3.8%',
          width: '35%',
          fontSize: '1.65cqw',
        }}
        className="pointer-events-none absolute truncate text-right font-bold uppercase text-white"
      >
        {(template.identity.namaSekolah || 'SEKOLAH DASAR NEGERI').toUpperCase()}
      </div>

      {/* Center Arch Title */}
      <div
        style={{ left: '22%', right: '22%', top: '12.4%' }}
        className="pointer-events-none absolute text-center"
      >
        <div
          style={{ fontSize: '2.45cqw', lineHeight: 1.18 }}
          className="font-bold text-slate-900"
        >
          KARTU PESERTA ASAS
        </div>
        <div
          style={{ fontSize: '1.62cqw', lineHeight: 1.25 }}
          className="font-bold text-slate-800"
        >
          ASESMEN SUMATIF AKHIR SEMESTER · TP {template.identity.tahunPelajaran || '2026/2027'}
        </div>
      </div>

      {/* Photo Box Text (3x4 cm) */}
      <div
        style={{
          left: '4.6%',
          top: '28.5%',
          width: '18.5%',
          height: '45.5%',
        }}
        className="pointer-events-none absolute flex flex-col items-center justify-center text-center text-slate-700"
      >
        <span style={{ fontSize: '2.05cqw', lineHeight: 1.2 }} className="font-bold">
          FOTO
        </span>
        <span style={{ fontSize: '2.05cqw', lineHeight: 1.2 }} className="font-bold">
          SISWA
        </span>
      </div>
      <div
        style={{
          left: '4.6%',
          top: '76.0%',
          width: '18.5%',
          fontSize: '1.65cqw',
        }}
        className="pointer-events-none absolute text-center font-semibold text-slate-700"
      >
        3x4 cm
      </div>

      {/* Clear Field Labels & Divider for 8.5 x 5.5 cm Legibility */}
      <div
        style={{
          left: '26.5%',
          top: '28.2%',
          fontSize: '1.72cqw',
        }}
        className="pointer-events-none absolute font-semibold text-slate-500"
      >
        Nama Siswa
      </div>
      <div
        style={{
          left: '26.5%',
          top: '48.2%',
          width: '68.0%',
          borderBottomWidth: '0.15cqw',
        }}
        className="pointer-events-none absolute border-b border-slate-200"
      />

      <div
        style={{
          left: '26.5%',
          top: '50.8%',
          fontSize: '1.65cqw',
        }}
        className="pointer-events-none absolute font-semibold text-slate-500"
      >
        No. Tempat Duduk
      </div>

      <div
        style={{
          left: '59.5%',
          top: '50.8%',
          fontSize: '1.65cqw',
        }}
        className="pointer-events-none absolute font-semibold text-slate-500"
      >
        Ruangan
      </div>

      {/* Principal Signature Block */}
      <div
        style={{
          left: '57%',
          top: '68.5%',
          width: '38%',
        }}
        className="pointer-events-none absolute text-center text-slate-900"
      >
        <div style={{ fontSize: '1.52cqw', lineHeight: 1.22 }} className="font-medium">
          Mengetahui, Kepala Sekolah
        </div>
      </div>

      {template.identity.ttdDataUrl && (
        <div
          style={{
            left: '67.5%',
            top: '73.5%',
            width: '17%',
            height: '11.5%',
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
          left: '57%',
          top: '85.0%',
          width: '38%',
        }}
        className="pointer-events-none absolute text-center text-slate-900"
      >
        <div
          style={{ fontSize: '1.58cqw', lineHeight: 1.2 }}
          className="truncate font-bold"
        >
          {principalName || '......................................'}
        </div>
        <div
          style={{ fontSize: '1.42cqw', lineHeight: 1.22 }}
          className="truncate font-medium text-slate-700"
        >
          {principalNip
            ? `NIP. ${principalNip}`
            : 'NIP. ................................'}
        </div>
      </div>

      {/* Uploaded Logos (Kota kiri, Sekolah kanan) */}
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
                fontSize: '1.05cqw',
              }}
              className="pointer-events-none absolute flex items-center justify-center rounded border border-dashed border-white/45 text-center font-medium text-white/75 px-1"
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
              lineHeight: 1.18,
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
