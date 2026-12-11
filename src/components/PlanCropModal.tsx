import React, { useRef, useState } from 'react';
import { Check, Crop, RotateCcw, Undo2, X } from 'lucide-react';
import { PlanAsset } from '../types';

export interface CropRectPercent {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface PlanCropModalProps {
  plan: PlanAsset;
  findingsCount: number;
  onApplyCrop: (
    croppedDataUrl: string,
    newWidth: number,
    newHeight: number,
    cropRect: CropRectPercent
  ) => void;
  onRestoreOriginal?: () => void;
  onClose: () => void;
}

type DragMode =
  | 'move'
  | 'draw'
  | 'nw'
  | 'n'
  | 'ne'
  | 'e'
  | 'se'
  | 's'
  | 'sw'
  | 'w'
  | null;

const MIN_SIZE_PCT = 5;

export function PlanCropModal({
  plan,
  findingsCount,
  onApplyCrop,
  onRestoreOriginal,
  onClose,
}: PlanCropModalProps) {
  const [crop, setCrop] = useState<CropRectPercent>({
    x: 5,
    y: 5,
    width: 90,
    height: 90,
  });
  const [isApplying, setIsApplying] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<{
    mode: DragMode;
    startX: number;
    startY: number;
    initialCrop: CropRectPercent;
  }>({
    mode: null,
    startX: 0,
    startY: 0,
    initialCrop: crop,
  });

  const getPointerPct = (clientX: number, clientY: number): { x: number; y: number } => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return { x: 0, y: 0 };
    const x = Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100));
    const y = Math.min(100, Math.max(0, ((clientY - rect.top) / rect.height) * 100));
    return { x, y };
  };

  const startDrag = (mode: DragMode, e: React.PointerEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const pt = getPointerPct(e.clientX, e.clientY);
    dragStateRef.current = {
      mode,
      startX: pt.x,
      startY: pt.y,
      initialCrop:
        mode === 'draw'
          ? { x: pt.x, y: pt.y, width: 0, height: 0 }
          : { ...crop },
    };
    stageRef.current?.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const state = dragStateRef.current;
    if (!state.mode) return;
    const pt = getPointerPct(e.clientX, e.clientY);
    const dx = pt.x - state.startX;
    const dy = pt.y - state.startY;
    const init = state.initialCrop;

    if (state.mode === 'move') {
      const nextX = Math.min(100 - init.width, Math.max(0, init.x + dx));
      const nextY = Math.min(100 - init.height, Math.max(0, init.y + dy));
      setCrop({
        ...init,
        x: Number(nextX.toFixed(2)),
        y: Number(nextY.toFixed(2)),
      });
      return;
    }

    if (state.mode === 'draw') {
      let x1 = Math.min(state.startX, pt.x);
      let y1 = Math.min(state.startY, pt.y);
      const x2 = Math.max(state.startX, pt.x);
      const y2 = Math.max(state.startY, pt.y);
      const w = Math.max(MIN_SIZE_PCT, x2 - x1);
      const h = Math.max(MIN_SIZE_PCT, y2 - y1);
      if (x1 + w > 100) x1 = 100 - w;
      if (y1 + h > 100) y1 = 100 - h;
      setCrop({
        x: Number(Math.max(0, x1).toFixed(2)),
        y: Number(Math.max(0, y1).toFixed(2)),
        width: Number(w.toFixed(2)),
        height: Number(h.toFixed(2)),
      });
      return;
    }

    let left = init.x;
    let top = init.y;
    let right = init.x + init.width;
    let bottom = init.y + init.height;

    if (state.mode.includes('w')) {
      left = Math.min(right - MIN_SIZE_PCT, Math.max(0, init.x + dx));
    }
    if (state.mode.includes('e')) {
      right = Math.max(left + MIN_SIZE_PCT, Math.min(100, init.x + init.width + dx));
    }
    if (state.mode.includes('n')) {
      top = Math.min(bottom - MIN_SIZE_PCT, Math.max(0, init.y + dy));
    }
    if (state.mode.includes('s')) {
      bottom = Math.max(top + MIN_SIZE_PCT, Math.min(100, init.y + init.height + dy));
    }

    setCrop({
      x: Number(left.toFixed(2)),
      y: Number(top.toFixed(2)),
      width: Number((right - left).toFixed(2)),
      height: Number((bottom - top).toFixed(2)),
    });
  };

  const endDrag = (e: React.PointerEvent) => {
    if (!dragStateRef.current.mode) return;
    dragStateRef.current.mode = null;
    try {
      stageRef.current?.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const handleConfirmCrop = () => {
    setIsApplying(true);
    const img = new Image();
    img.onload = () => {
      const natW = img.naturalWidth || plan.width;
      const natH = img.naturalHeight || plan.height;

      const sx = Math.round((crop.x / 100) * natW);
      const sy = Math.round((crop.y / 100) * natH);
      const sw = Math.max(20, Math.round((crop.width / 100) * natW));
      const sh = Math.max(20, Math.round((crop.height / 100) * natH));

      const canvas = document.createElement('canvas');
      canvas.width = sw;
      canvas.height = sh;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        setIsApplying(false);
        return;
      }

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, sw, sh);
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

      const croppedDataUrl = canvas.toDataURL('image/jpeg', 0.94);
      setIsApplying(false);
      onApplyCrop(croppedDataUrl, sw, sh, crop);
    };
    img.onerror = () => {
      setIsApplying(false);
    };
    img.src = plan.dataUrl;
  };

  const cropPxW = Math.round((crop.width / 100) * plan.width);
  const cropPxH = Math.round((crop.height / 100) * plan.height);

  return (
    <div className="fixed inset-0 z-50 bg-[#0D2446]/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-5xl max-h-[94vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-[#0D2446] text-white px-5 py-4 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-lg bg-[#FF6B00] text-white flex items-center justify-center shrink-0">
              <Crop className="w-4 h-4" />
            </span>
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold">
                Recortar Plano ({plan.fileType === 'pdf' ? 'PDF' : 'Imagen'})
              </h2>
              <p className="text-xs text-slate-300">
                Arrastra las esquinas o bordes para ajustar el área útil del plano.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
            aria-label="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Info / Toolbar */}
        <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-3 text-slate-600 tabular-nums">
            <span>
              Área seleccionada:{' '}
              <strong className="font-mono text-[#0D2446]">
                {cropPxW} × {cropPxH} px
              </strong>
            </span>
            <span className="text-slate-300">·</span>
            <span className="font-mono text-slate-500">
              {crop.width.toFixed(0)}% × {crop.height.toFixed(0)}%
            </span>
            {findingsCount > 0 && (
              <>
                <span className="text-slate-300">·</span>
                <span className="text-[#FF6B00] font-semibold">
                  {findingsCount} marcador(es) se reajustarán al recorte
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            {plan.originalDataUrl && onRestoreOriginal && (
              <button
                type="button"
                onClick={onRestoreOriginal}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-[#0D2446] font-semibold cursor-pointer"
              >
                <Undo2 className="w-3.5 h-3.5 text-[#FF6B00]" />
                <span>Restaurar Original</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setCrop({ x: 0, y: 0, width: 100, height: 100 })}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-[#0D2446] font-semibold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Todo el Plano</span>
            </button>
          </div>
        </div>

        {/* Interactive Crop Stage */}
        <div className="flex-1 overflow-auto bg-slate-900/95 p-4 sm:p-6 flex items-center justify-center select-none">
          <div
            ref={stageRef}
            onPointerDown={(e) => startDrag('draw', e)}
            onPointerMove={handlePointerMove}
            onPointerUp={endDrag}
            className="relative inline-block touch-none shadow-2xl cursor-crosshair"
          >
            <img
              src={plan.dataUrl}
              alt={plan.fileName}
              draggable={false}
              referrerPolicy="no-referrer"
              className="block max-h-[60vh] max-w-full w-auto object-contain pointer-events-none select-none"
            />

            {/* Darkened outside masks */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background: 'rgba(13, 36, 70, 0.55)',
                clipPath: `polygon(
                  0% 0%, 100% 0%, 100% 100%, 0% 100%,
                  0% ${crop.y}%,
                  ${crop.x}% ${crop.y}%,
                  ${crop.x}% ${crop.y + crop.height}%,
                  ${crop.x + crop.width}% ${crop.y + crop.height}%,
                  ${crop.x + crop.width}% ${crop.y}%,
                  0% ${crop.y}%
                )`,
              }}
            />

            {/* Crop Selection Box */}
            <div
              onPointerDown={(e) => startDrag('move', e)}
              style={{
                left: `${crop.x}%`,
                top: `${crop.y}%`,
                width: `${crop.width}%`,
                height: `${crop.height}%`,
              }}
              className="absolute border-2 border-[#FF6B00] cursor-move shadow-[0_0_0_1px_rgba(255,255,255,0.8)]"
            >
              {/* Rule of thirds guide lines */}
              <div className="absolute inset-0 pointer-events-none grid grid-cols-3 grid-rows-3">
                <div className="border-r border-b border-white/25" />
                <div className="border-r border-b border-white/25" />
                <div className="border-b border-white/25" />
                <div className="border-r border-b border-white/25" />
                <div className="border-r border-b border-white/25" />
                <div className="border-b border-white/25" />
                <div className="border-r border-white/25" />
                <div className="border-r border-white/25" />
                <div />
              </div>

              {/* 8 Resize Handles */}
              <button
                type="button"
                aria-label="Esquina superior izquierda"
                onPointerDown={(e) => startDrag('nw', e)}
                className="absolute -top-2 -left-2 w-4 h-4 rounded-sm bg-[#FF6B00] border-2 border-white cursor-nwse-resize"
              />
              <button
                type="button"
                aria-label="Borde superior"
                onPointerDown={(e) => startDrag('n', e)}
                className="absolute -top-2 left-1/2 -translate-x-1/2 w-6 h-3 rounded-sm bg-[#FF6B00] border border-white cursor-ns-resize"
              />
              <button
                type="button"
                aria-label="Esquina superior derecha"
                onPointerDown={(e) => startDrag('ne', e)}
                className="absolute -top-2 -right-2 w-4 h-4 rounded-sm bg-[#FF6B00] border-2 border-white cursor-nesw-resize"
              />
              <button
                type="button"
                aria-label="Borde derecho"
                onPointerDown={(e) => startDrag('e', e)}
                className="absolute top-1/2 -right-2 -translate-y-1/2 w-3 h-6 rounded-sm bg-[#FF6B00] border border-white cursor-ew-resize"
              />
              <button
                type="button"
                aria-label="Esquina inferior derecha"
                onPointerDown={(e) => startDrag('se', e)}
                className="absolute -bottom-2 -right-2 w-4 h-4 rounded-sm bg-[#FF6B00] border-2 border-white cursor-nwse-resize"
              />
              <button
                type="button"
                aria-label="Borde inferior"
                onPointerDown={(e) => startDrag('s', e)}
                className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-6 h-3 rounded-sm bg-[#FF6B00] border border-white cursor-ns-resize"
              />
              <button
                type="button"
                aria-label="Esquina inferior izquierda"
                onPointerDown={(e) => startDrag('sw', e)}
                className="absolute -bottom-2 -left-2 w-4 h-4 rounded-sm bg-[#FF6B00] border-2 border-white cursor-nesw-resize"
              />
              <button
                type="button"
                aria-label="Borde izquierdo"
                onPointerDown={(e) => startDrag('w', e)}
                className="absolute top-1/2 -left-2 -translate-y-1/2 w-3 h-6 rounded-sm bg-[#FF6B00] border border-white cursor-ew-resize"
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-200 cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={isApplying}
            onClick={handleConfirmCrop}
            className="flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#FF6B00] hover:bg-[#e55f00] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
          >
            <Check className="w-4 h-4" />
            <span>{isApplying ? 'Aplicando recorte...' : 'Aplicar Recorte'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
