import React, { useRef, useState } from 'react';
import {
  FileUp,
  Grid,
  Image as ImageIcon,
  MapPin,
  Move,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { ELEMENT_META, SEVERITY_META, STATUS_META } from '../data/defaultUnits';
import { ElementType, Finding, PlanAsset } from '../types';

interface BlueprintCanvasProps {
  plan?: PlanAsset;
  findings: Finding[];
  activeFilter: 'all' | ElementType;
  interactionMode: 'mark' | 'pan';
  highlightedFindingId: string | null;
  isUploadingPlan: boolean;
  onPlacePin: (xPercent: number, yPercent: number) => void;
  onSelectFinding: (finding: Finding) => void;
  onRequestUpload: () => void;
  onDropFile: (file: File) => void;
  onLoadSamplePlan: () => void;
  zoom: number;
  onZoomChange: (nextZoom: number) => void;
}

export function BlueprintCanvas({
  plan,
  findings,
  activeFilter,
  interactionMode,
  highlightedFindingId,
  isUploadingPlan,
  onPlacePin,
  onSelectFinding,
  onRequestUpload,
  onDropFile,
  onLoadSamplePlan,
  zoom,
  onZoomChange,
}: BlueprintCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const imageWrapperRef = useRef<HTMLDivElement>(null);

  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDraggingPan, setIsDraggingPan] = useState(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragOverFile, setIsDragOverFile] = useState(false);
  const [hoveredFindingId, setHoveredFindingId] = useState<string | null>(null);

  const visibleFindings = findings.filter((f) =>
    activeFilter === 'all' ? true : f.elementType === activeFilter
  );

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!plan) return;
    if (e.ctrlKey || e.metaKey || interactionMode === 'pan') {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.15 : -0.15;
      const next = Math.min(3.5, Math.max(0.5, Number((zoom + delta).toFixed(2))));
      onZoomChange(next);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!plan) return;
    if (interactionMode === 'pan' || e.button === 1) {
      setIsDraggingPan(true);
      setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingPan) return;
    setPan({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDraggingPan) {
      setIsDraggingPan(false);
      try {
        (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
  };

  const handleImageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!plan || interactionMode !== 'mark') return;
    const wrapper = imageWrapperRef.current;
    if (!wrapper) return;
    const rect = wrapper.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;

    if (xPct < 0 || xPct > 100 || yPct < 0 || yPct > 100) return;
    onPlacePin(Number(xPct.toFixed(2)), Number(yPct.toFixed(2)));
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOverFile(true);
  };

  const handleDragLeave = () => {
    setIsDragOverFile(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOverFile(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onDropFile(file);
    }
  };

  return (
    <div
      ref={containerRef}
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`relative w-full min-h-[460px] h-[62vh] max-h-[760px] blueprint-grid overflow-hidden select-none border-y border-slate-200 transition-colors ${
        plan
          ? interactionMode === 'mark'
            ? 'cursor-crosshair'
            : isDraggingPan
            ? 'cursor-grabbing'
            : 'cursor-grab'
          : 'cursor-default'
      } ${isDragOverFile ? 'ring-4 ring-inset ring-[#FF6B00]/50 bg-orange-50/40' : ''}`}
    >
      {/* Loading overlay while PDF renders */}
      {isUploadingPlan && (
        <div className="absolute inset-0 z-30 bg-white/85 backdrop-blur-xs flex flex-col items-center justify-center gap-3">
          <div className="w-10 h-10 rounded-full border-4 border-slate-200 border-t-[#FF6B00] animate-spin" />
          <p className="text-sm font-semibold text-[#0D2446]">
            Procesando plano técnico en alta resolución...
          </p>
        </div>
      )}

      {/* Drag & drop prompt overlay */}
      {isDragOverFile && (
        <div className="absolute inset-0 z-30 bg-[#0D2446]/80 flex flex-col items-center justify-center gap-3 text-white pointer-events-none">
          <FileUp className="w-12 h-12 text-[#FF6B00]" />
          <p className="font-display text-lg font-bold">
            Suelta aquí tu plano en PDF o Imagen
          </p>
        </div>
      )}

      {/* Empty state when no blueprint is loaded */}
      {!plan && !isUploadingPlan && (
        <div className="absolute inset-0 flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 text-center space-y-5">
            <div className="w-14 h-14 mx-auto rounded-xl bg-orange-50 border border-orange-200 text-[#FF6B00] flex items-center justify-center">
              <ImageIcon className="w-7 h-7" />
            </div>
            <div className="space-y-1.5">
              <h3 className="font-display text-lg font-bold text-[#0D2446]">
                Carga el plano técnico o imagen de este nivel
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                Sube un archivo <span className="font-semibold text-slate-700">PDF</span>{' '}
                arquitectónico o una imagen{' '}
                <span className="font-semibold text-slate-700">(PNG, JPG, WEBP)</span>.
                Una vez cargado, haz clic sobre cualquier punto del plano para marcar y
                documentar observaciones.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={onRequestUpload}
                className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#FF6B00] hover:bg-[#e55f00] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                <FileUp className="w-4 h-4" />
                <span>Subir Plano PDF o Imagen</span>
              </button>
              <button
                type="button"
                onClick={onLoadSamplePlan}
                className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#0D2446] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                <Grid className="w-4 h-4 text-[#0D2446]" />
                <span>Usar Plano Referencial</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-400">
              También puedes arrastrar y soltar el archivo directamente sobre esta cuadrícula.
            </p>
          </div>
        </div>
      )}

      {/* Loaded Plan Stage */}
      {plan && (
        <div className="w-full h-full flex items-center justify-center overflow-hidden p-4 sm:p-6">
          <div
            ref={imageWrapperRef}
            onClick={handleImageClick}
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              transformOrigin: 'center center',
            }}
            className="relative inline-block shadow-lg border border-slate-300 bg-white transition-transform duration-75 ease-out"
          >
            <img
              src={plan.dataUrl}
              alt={plan.fileName}
              draggable={false}
              referrerPolicy="no-referrer"
              className="block max-h-[54vh] w-auto object-contain pointer-events-none select-none"
            />

            {/* Georeferenced Finding Pins */}
            {visibleFindings.map((finding) => {
              const meta = ELEMENT_META[finding.elementType];
              const sevMeta = SEVERITY_META[finding.severity];
              const statMeta = STATUS_META[finding.status];
              const isHighlighted = highlightedFindingId === finding.id;
              const isHovered = hoveredFindingId === finding.id;

              return (
                <div
                  key={finding.id}
                  style={{
                    left: `${finding.x}%`,
                    top: `${finding.y}%`,
                  }}
                  onMouseEnter={() => setHoveredFindingId(finding.id)}
                  onMouseLeave={() => setHoveredFindingId(null)}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectFinding(finding);
                  }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 z-10 group"
                >
                  {/* Pin marker button */}
                  <button
                    type="button"
                    title={`#${finding.pinNumber} · ${meta.label} · ${finding.code}`}
                    style={{ backgroundColor: meta.colorHex }}
                    className={`relative w-7 h-7 sm:w-8 sm:h-8 rounded-full text-white font-mono text-xs font-bold flex items-center justify-center border-2 border-white shadow-md transition-transform cursor-pointer hover:scale-115 ${
                      isHighlighted
                        ? 'ring-4 ring-[#FF6B00] scale-125'
                        : ''
                    }`}
                  >
                    <span className="tabular-nums">{finding.pinNumber}</span>
                    {finding.severity === 'critico' && (
                      <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-red-600 border border-white" />
                    )}
                  </button>

                  {/* Hover Tooltip Preview */}
                  {isHovered && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="hidden sm:block absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 bg-[#0D2446] text-white rounded-xl p-3 shadow-xl border border-white/15 z-30 pointer-events-none"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] mb-1">
                        <span className="font-mono font-semibold text-[#FF6B00]">
                          #{finding.pinNumber} · {finding.code}
                        </span>
                        <span className="font-semibold text-slate-200">
                          {sevMeta.label}
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-white mb-1">
                        {meta.label} · {finding.structuralRef || 'Sin eje especificado'}
                      </div>
                      <p className="text-[11px] text-slate-300 line-clamp-2 leading-snug">
                        {finding.description || 'Sin descripción registrada.'}
                      </p>
                      <div className="flex items-center justify-between text-[10px] text-slate-400 mt-2 pt-1.5 border-t border-white/10">
                        <span>{statMeta.label}</span>
                        <span>{finding.photos.length} fotos · Clic para editar</span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Floating Reset Pan / Quick Zoom info when zoomed or panned */}
      {plan && (pan.x !== 0 || pan.y !== 0 || zoom !== 1) && (
        <div className="absolute bottom-3 right-3 z-20 flex items-center gap-1.5 bg-white/95 backdrop-blur-xs border border-slate-200 rounded-lg px-2.5 py-1.5 shadow-sm text-xs">
          <button
            type="button"
            onClick={() => onZoomChange(Math.max(0.5, Number((zoom - 0.2).toFixed(2))))}
            className="p-1 hover:bg-slate-100 rounded text-slate-700 cursor-pointer"
            title="Alejar"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="font-mono text-[11px] font-semibold text-[#0D2446] tabular-nums px-1">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => onZoomChange(Math.min(3.5, Number((zoom + 0.2).toFixed(2))))}
            className="p-1 hover:bg-slate-100 rounded text-slate-700 cursor-pointer"
            title="Acercar"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              onZoomChange(1);
              setPan({ x: 0, y: 0 });
            }}
            className="ml-1 px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-[11px] font-semibold text-[#0D2446] cursor-pointer"
          >
            Centrar
          </button>
        </div>
      )}

      {/* Subtle mode indicator badge at bottom-left */}
      {plan && (
        <div className="absolute bottom-3 left-3 z-20 hidden sm:flex items-center gap-2 bg-white/95 backdrop-blur-xs border border-slate-200 rounded-lg px-3 py-1.5 shadow-sm text-xs text-[#0D2446]">
          {interactionMode === 'mark' ? (
            <>
              <MapPin className="w-3.5 h-3.5 text-[#FF6B00]" />
              <span className="font-medium">
                Haz clic en cualquier punto del plano para registrar una observación
              </span>
            </>
          ) : (
            <>
              <Move className="w-3.5 h-3.5 text-[#0D2446]" />
              <span className="font-medium">
                Arrastra el plano para desplazarte · Usa la rueda para hacer zoom
              </span>
            </>
          )}
        </div>
      )}
    </div>
  );
}
