import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Crop,
  Crosshair,
  Eye,
  FileDown,
  FileUp,
  Hand,
  Layers,
  Maximize2,
  Pencil,
  Plus,
  RotateCw,
  Search,
  Trash2,
  Users,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  ELEMENT_META,
  SEVERITY_META,
  STATUS_META,
} from '../data/defaultUnits';
import {
  ElementType,
  Finding,
  FunctionalUnit,
  PlanAsset,
  Supervisor,
  UnitLevel,
} from '../types';
import {
  generateSampleBlueprintDataUrl,
  loadImageDimensions,
  readFileAsDataUrl,
  renderPdfPageFromDataUrl,
} from '../utils/pdfUtils';
import { BlueprintCanvas } from './BlueprintCanvas';
import { CropRectPercent, PlanCropModal } from './PlanCropModal';
import { UnitIcon } from './UnitIcon';

interface UnitWorkspaceProps {
  unit: FunctionalUnit;
  allUnits: FunctionalUnit[];
  findings: Finding[];
  supervisors: Supervisor[];
  onBackHome: () => void;
  onSwitchUnit: (unitId: string) => void;
  onOpenSupervisors: () => void;
  onUpdateLevel: (unitId: string, levelId: string, updates: Partial<UnitLevel>) => void;
  onAddLevel: (unitId: string, level: UnitLevel) => void;
  onDeleteLevel: (unitId: string, levelId: string) => void;
  onRotatePlanAndPins: (unitId: string, levelId: string, rotatedDataUrl: string, newWidth: number, newHeight: number) => void;
  onCropPlanAndPins: (
    unitId: string,
    levelId: string,
    croppedDataUrl: string,
    newWidth: number,
    newHeight: number,
    cropRect: CropRectPercent
  ) => void;
  onRestoreOriginalPlan: (unitId: string, levelId: string) => void;
  onCreateFindingAt: (unitId: string, levelId: string, x: number, y: number) => void;
  onEditFinding: (finding: Finding) => void;
  onDeleteFinding: (findingId: string) => void;
  onExportLevelPdf: (unit: FunctionalUnit, level: UnitLevel, levelFindings: Finding[]) => Promise<void>;
}

export function UnitWorkspace({
  unit,
  allUnits,
  findings,
  supervisors,
  onBackHome,
  onSwitchUnit,
  onOpenSupervisors,
  onUpdateLevel,
  onAddLevel,
  onDeleteLevel,
  onRotatePlanAndPins,
  onCropPlanAndPins,
  onRestoreOriginalPlan,
  onCreateFindingAt,
  onEditFinding,
  onDeleteFinding,
  onExportLevelPdf,
}: UnitWorkspaceProps) {
  const [selectedLevelId, setSelectedLevelId] = useState<string>(
    unit.levels[0]?.id || ''
  );
  const [interactionMode, setInteractionMode] = useState<'mark' | 'pan'>('mark');
  const [activeFilter, setActiveFilter] = useState<'all' | ElementType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [zoom, setZoom] = useState(1);
  const [isUploadingPlan, setIsUploadingPlan] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [highlightedFindingId, setHighlightedFindingId] = useState<string | null>(null);
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  // Level modals / popovers
  const [showAddLevelModal, setShowAddLevelModal] = useState(false);
  const [newLevelName, setNewLevelName] = useState('');
  const [newLevelCota, setNewLevelCota] = useState('');
  const [newLevelDesc, setNewLevelDesc] = useState('');
  const [showDateEditor, setShowDateEditor] = useState(false);
  const [confirmDeleteLevel, setConfirmDeleteLevel] = useState(false);
  const [showCropModal, setShowCropModal] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeLevel =
    unit.levels.find((l) => l.id === selectedLevelId) || unit.levels[0];

  const unitFindings = findings.filter((f) => f.unitId === unit.id);
  const levelFindings = activeLevel
    ? unitFindings.filter((f) => f.levelId === activeLevel.id)
    : [];

  const countsByType: Record<ElementType, number> = {
    pared: levelFindings.filter((f) => f.elementType === 'pared').length,
    cielo: levelFindings.filter((f) => f.elementType === 'cielo').length,
    suelo: levelFindings.filter((f) => f.elementType === 'suelo').length,
    equipo: levelFindings.filter((f) => f.elementType === 'equipo').length,
  };

  const filteredListFindings = levelFindings
    .filter((f) => (activeFilter === 'all' ? true : f.elementType === activeFilter))
    .filter((f) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        f.code.toLowerCase().includes(q) ||
        f.description.toLowerCase().includes(q) ||
        f.structuralRef.toLowerCase().includes(q) ||
        f.inspectorName.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => a.pinNumber - b.pinNumber);

  const handlePlanFileUpload = async (file: File) => {
    if (!activeLevel) return;
    setUploadError(null);
    setIsUploadingPlan(true);

    try {
      const isPdf =
        file.type === 'application/pdf' ||
        file.name.toLowerCase().endsWith('.pdf');
      const isImage = file.type.startsWith('image/');

      if (!isPdf && !isImage) {
        throw new Error(
          'Formato no compatible. Sube un archivo PDF o una imagen (PNG, JPG, WEBP).'
        );
      }

      const rawDataUrl = await readFileAsDataUrl(file);

      if (isPdf) {
        const rendered = await renderPdfPageFromDataUrl(rawDataUrl, 1);
        const newPlan: PlanAsset = {
          id: `plan-${Date.now()}`,
          fileName: file.name,
          fileType: 'pdf',
          dataUrl: rendered.dataUrl,
          pdfOriginalDataUrl: rawDataUrl,
          pdfPageCount: rendered.pageCount,
          pdfCurrentPage: rendered.currentPage,
          rotation: 0,
          width: rendered.width,
          height: rendered.height,
          uploadedAt: new Date().toISOString(),
        };
        onUpdateLevel(unit.id, activeLevel.id, { plan: newPlan });
      } else {
        const dims = await loadImageDimensions(rawDataUrl);
        const newPlan: PlanAsset = {
          id: `plan-${Date.now()}`,
          fileName: file.name,
          fileType: 'image',
          dataUrl: rawDataUrl,
          rotation: 0,
          width: dims.width,
          height: dims.height,
          uploadedAt: new Date().toISOString(),
        };
        onUpdateLevel(unit.id, activeLevel.id, { plan: newPlan });
      }
      setZoom(1);
    } catch (err) {
      setUploadError(
        err instanceof Error
          ? err.message
          : 'No se pudo procesar el archivo del plano.'
      );
    } finally {
      setIsUploadingPlan(false);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handlePlanFileUpload(file);
      e.target.value = '';
    }
  };

  const handleSwitchPdfPage = async (targetPage: number) => {
    if (!activeLevel?.plan?.pdfOriginalDataUrl) return;
    setIsUploadingPlan(true);
    setUploadError(null);
    try {
      const rendered = await renderPdfPageFromDataUrl(
        activeLevel.plan.pdfOriginalDataUrl,
        targetPage
      );
      onUpdateLevel(unit.id, activeLevel.id, {
        plan: {
          ...activeLevel.plan,
          dataUrl: rendered.dataUrl,
          pdfCurrentPage: rendered.currentPage,
          width: rendered.width,
          height: rendered.height,
          rotation: 0,
        },
      });
    } catch {
      setUploadError('No se pudo cambiar de página en el PDF.');
    } finally {
      setIsUploadingPlan(false);
    }
  };

  const handleRotate90 = () => {
    if (!activeLevel?.plan) return;
    const plan = activeLevel.plan;
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalHeight;
      canvas.height = img.naturalWidth;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate(Math.PI / 2);
      ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
      const rotatedUrl = canvas.toDataURL('image/jpeg', 0.92);
      onRotatePlanAndPins(
        unit.id,
        activeLevel.id,
        rotatedUrl,
        canvas.width,
        canvas.height
      );
    };
    img.src = plan.dataUrl;
  };

  const handleLoadSamplePlan = () => {
    if (!activeLevel) return;
    const sample = generateSampleBlueprintDataUrl(
      unit.name,
      activeLevel.name,
      activeLevel.cota
    );
    const newPlan: PlanAsset = {
      id: `sample-${Date.now()}`,
      fileName: `Plano-Referencial-${unit.code}.png`,
      fileType: 'image',
      dataUrl: sample.dataUrl,
      rotation: 0,
      width: sample.width,
      height: sample.height,
      uploadedAt: new Date().toISOString(),
    };
    onUpdateLevel(unit.id, activeLevel.id, { plan: newPlan });
    setZoom(1);
  };

  const handleCreateLevel = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLevelName.trim()) return;
    const now = new Date();
    const id = `${unit.id}-lvl-${Date.now()}`;
    const newLevel: UnitLevel = {
      id,
      name: newLevelName.trim(),
      cota: newLevelCota.trim() || 'Cota +0.00m',
      description: newLevelDesc.trim() || 'Área general de inspección',
      inspectionDate: now.toISOString().slice(0, 10),
      inspectionTime: `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
      ).padStart(2, '0')}`,
    };
    onAddLevel(unit.id, newLevel);
    setSelectedLevelId(id);
    setNewLevelName('');
    setNewLevelCota('');
    setNewLevelDesc('');
    setShowAddLevelModal(false);
  };

  const handleExportPdfClick = async () => {
    if (!activeLevel) return;
    setIsExportingPdf(true);
    try {
      await onExportLevelPdf(unit, activeLevel, levelFindings);
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleLocateFinding = (finding: Finding) => {
    setHighlightedFindingId(finding.id);
    window.scrollTo({ top: 220, behavior: 'smooth' });
    setTimeout(() => {
      setHighlightedFindingId((prev) => (prev === finding.id ? null : prev));
    }, 3000);
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-5 space-y-5">
      {/* Unit Header & Quick Switcher */}
      <div className="bg-white rounded-xl border border-slate-200 px-4 py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onBackHome}
            className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#0D2446] hover:bg-[#143563] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Volver a Unidades Funcionales</span>
          </button>

          <div className="flex items-center gap-3 pl-1">
            <div className="w-9 h-9 rounded-lg bg-slate-50 border border-slate-200 text-[#0D2446] flex items-center justify-center shrink-0">
              <UnitIcon iconKey={unit.iconKey} className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-base sm:text-lg font-bold text-[#0D2446]">
                  {unit.name}
                </h1>
                <span className="font-mono text-xs font-semibold text-slate-500">
                  {unit.code}
                </span>
              </div>
              <p className="text-xs text-slate-500 tabular-nums">
                {unit.levels.length} niveles · {unitFindings.length} hallazgos en esta unidad
              </p>
            </div>
          </div>
        </div>

        {/* Quick unit switcher */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0">
          <span className="text-[11px] font-semibold text-slate-400 whitespace-nowrap mr-1">
            Cambiar Unidad:
          </span>
          {allUnits.map((u) => {
            const isCurrent = u.id === unit.id;
            return (
              <button
                key={u.id}
                type="button"
                onClick={() => {
                  onSwitchUnit(u.id);
                  setSelectedLevelId(u.levels[0]?.id || '');
                  setZoom(1);
                }}
                className={`px-2.5 py-1.5 rounded-md font-mono text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isCurrent
                    ? 'bg-[#FF6B00] text-white'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
                title={u.name}
              >
                {u.code}
              </button>
            );
          })}
        </div>
      </div>

      {/* Level Selector & Actions Navy Bar */}
      <section className="rounded-xl bg-[#0D2446] text-white p-4 sm:p-5 space-y-4 shadow-sm">
        {/* Level Tabs Row */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-300 mr-1">
            <Layers className="w-4 h-4 text-[#FF6B00]" />
            <span>Nivel:</span>
          </span>

          {unit.levels.map((lvl) => {
            const lvlCount = unitFindings.filter((f) => f.levelId === lvl.id).length;
            const isActive = activeLevel?.id === lvl.id;
            return (
              <button
                key={lvl.id}
                type="button"
                onClick={() => {
                  setSelectedLevelId(lvl.id);
                  setConfirmDeleteLevel(false);
                  setZoom(1);
                }}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                  isActive
                    ? 'bg-[#FF6B00] text-white shadow-sm'
                    : 'bg-white/10 hover:bg-white/20 text-slate-200'
                }`}
              >
                {lvl.name} ({lvlCount})
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setShowAddLevelModal(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-dashed border-[#FF6B00]/60 text-[#FF6B00] hover:bg-[#FF6B00]/10 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nuevo Nivel</span>
          </button>
        </div>

        {/* Action Buttons Row */}
        {activeLevel && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenSupervisors}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Users className="w-3.5 h-3.5 text-slate-300" />
              <span className="tabular-nums">Personal ({supervisors.length})</span>
            </button>

            <button
              type="button"
              onClick={handleExportPdfClick}
              disabled={isExportingPdf}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FF6B00] hover:bg-[#e55f00] disabled:opacity-60 text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>{isExportingPdf ? 'Generando PDF...' : 'PDF del Nivel'}</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Pencil className="w-3.5 h-3.5 text-slate-300" />
              <span>{activeLevel.plan ? 'Cambiar Plano' : 'Cargar Plano'}</span>
            </button>

            {activeLevel.plan && (
              <button
                type="button"
                onClick={() => setShowCropModal(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Crop className="w-3.5 h-3.5 text-[#FF6B00]" />
                <span>Recortar Plano</span>
              </button>
            )}

            {unit.levels.length > 1 && (
              <>
                {!confirmDeleteLevel ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteLevel(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Eliminar Nivel</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5 bg-rose-950/80 border border-rose-500/50 rounded-lg px-2.5 py-1 text-xs">
                    <span className="text-rose-100">¿Eliminar nivel y sus hallazgos?</span>
                    <button
                      type="button"
                      onClick={() => {
                        const fallback = unit.levels.find(
                          (l) => l.id !== activeLevel.id
                        );
                        onDeleteLevel(unit.id, activeLevel.id);
                        if (fallback) setSelectedLevelId(fallback.id);
                        setConfirmDeleteLevel(false);
                      }}
                      className="px-2 py-0.5 rounded bg-rose-600 text-white font-semibold cursor-pointer"
                    >
                      Confirmar
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteLevel(false)}
                      className="px-2 py-0.5 rounded bg-white/10 text-slate-200 cursor-pointer"
                    >
                      Cancelar
                    </button>
                  </div>
                )}
              </>
            )}

            <button
              type="button"
              onClick={() => setShowDateEditor((prev) => !prev)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white text-[#0D2446] hover:bg-slate-100 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Calendar className="w-3.5 h-3.5 text-[#FF6B00]" />
              <span>Fecha / Hora</span>
            </button>
          </div>
        )}

        {/* Optional inline Date/Time editor */}
        {showDateEditor && activeLevel && (
          <div className="flex flex-wrap items-center gap-3 bg-white/10 rounded-lg p-3 text-xs">
            <label className="flex items-center gap-2">
              <span className="text-slate-300">Fecha de inspección:</span>
              <input
                type="date"
                value={activeLevel.inspectionDate}
                onChange={(e) =>
                  onUpdateLevel(unit.id, activeLevel.id, {
                    inspectionDate: e.target.value,
                  })
                }
                className="bg-white text-[#0D2446] rounded px-2 py-1 font-mono text-xs"
              />
            </label>
            <label className="flex items-center gap-2">
              <span className="text-slate-300">Hora:</span>
              <input
                type="time"
                value={activeLevel.inspectionTime}
                onChange={(e) =>
                  onUpdateLevel(unit.id, activeLevel.id, {
                    inspectionTime: e.target.value,
                  })
                }
                className="bg-white text-[#0D2446] rounded px-2 py-1 font-mono text-xs"
              />
            </label>
            <button
              type="button"
              onClick={() => setShowDateEditor(false)}
              className="ml-auto px-3 py-1 rounded bg-[#FF6B00] text-white font-semibold cursor-pointer"
            >
              Listo
            </button>
          </div>
        )}

        {/* Bottom Metadata Strip */}
        {activeLevel && (
          <div className="pt-3 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-300">
            <div>
              <span className="font-semibold text-white">{activeLevel.name}:</span>{' '}
              <span>
                {activeLevel.cota} · {activeLevel.description}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3 tabular-nums">
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                Fecha: <strong className="text-white">{activeLevel.inspectionDate}</strong>
              </span>
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                Hora: <strong className="text-white">{activeLevel.inspectionTime}</strong>
              </span>
              <span className="text-[#FF6B00] font-medium">
                Inspector y acompañamiento DOIH se asignan en cada hallazgo
              </span>
            </div>
          </div>
        )}
      </section>

      {/* Main Blueprint Inspection Card */}
      {activeLevel && (
        <section className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
          {/* Card Header */}
          <div className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200">
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold text-[#0D2446]">
                Plano de Inspección · {unit.name} - {activeLevel.name}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Toca cualquier punto del plano para registrar una observación con fotos en
                Suelo, Pared, Cielo o Equipo
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Multi-page PDF selector if uploaded PDF has >1 pages */}
              {activeLevel.plan?.fileType === 'pdf' &&
                (activeLevel.plan.pdfPageCount || 1) > 1 && (
                  <div className="flex items-center gap-1 bg-slate-100 border border-slate-200 rounded-lg px-2 py-1 text-xs">
                    <button
                      type="button"
                      disabled={(activeLevel.plan.pdfCurrentPage || 1) <= 1}
                      onClick={() =>
                        handleSwitchPdfPage((activeLevel.plan?.pdfCurrentPage || 1) - 1)
                      }
                      className="p-1 rounded hover:bg-white disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <span className="font-mono font-semibold text-[#0D2446] px-1 tabular-nums">
                      Pág {activeLevel.plan.pdfCurrentPage} / {activeLevel.plan.pdfPageCount}
                    </span>
                    <button
                      type="button"
                      disabled={
                        (activeLevel.plan.pdfCurrentPage || 1) >=
                        (activeLevel.plan.pdfPageCount || 1)
                      }
                      onClick={() =>
                        handleSwitchPdfPage((activeLevel.plan?.pdfCurrentPage || 1) + 1)
                      }
                      className="p-1 rounded hover:bg-white disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

              <button
                type="button"
                onClick={handleExportPdfClick}
                disabled={isExportingPdf}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#FF6B00] hover:bg-[#e55f00] disabled:opacity-60 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums"
              >
                <FileDown className="w-4 h-4" />
                <span>Generar PDF del Nivel ({levelFindings.length})</span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,application/pdf,image/*"
                onChange={handleFileInputChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0D2446] hover:bg-[#143563] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <FileUp className="w-4 h-4 text-[#FF6B00]" />
                <span>Subir Plano PDF / Imagen</span>
              </button>

              {activeLevel.plan && (
                <>
                  <button
                    type="button"
                    onClick={() => setShowCropModal(true)}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-[#0D2446] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    title="Recortar área del plano PDF o imagen"
                  >
                    <Crop className="w-3.5 h-3.5 text-[#FF6B00]" />
                    <span>Recortar</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleRotate90}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-[#0D2446] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    title="Rotar plano 90°"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    <span>Rotar 90°</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {uploadError && (
            <div className="px-4 py-2.5 bg-red-50 border-b border-red-200 text-xs text-red-700 font-medium">
              {uploadError}
            </div>
          )}

          {/* Blueprint Controls Toolbar */}
          <div className="px-4 py-3 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
            {/* Mode Switcher */}
            <div className="inline-flex items-center rounded-lg bg-[#0D2446] p-1 gap-1">
              <button
                type="button"
                onClick={() => setInteractionMode('mark')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  interactionMode === 'mark'
                    ? 'bg-[#FF6B00] text-white'
                    : 'text-slate-200 hover:text-white'
                }`}
              >
                <Crosshair className="w-3.5 h-3.5" />
                <span>Tocar para Marcar</span>
              </button>
              <button
                type="button"
                onClick={() => setInteractionMode('pan')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  interactionMode === 'pan'
                    ? 'bg-[#FF6B00] text-white'
                    : 'text-slate-200 hover:text-white'
                }`}
              >
                <Hand className="w-3.5 h-3.5" />
                <span>Navegar / Desplazar</span>
              </button>
            </div>

            {/* Category Filters */}
            <div className="inline-flex flex-wrap items-center rounded-lg bg-[#0D2446] px-2 py-1 gap-1 text-xs">
              <span className="flex items-center gap-1 text-slate-300 px-2">
                <Eye className="w-3.5 h-3.5" />
                <span>Ver:</span>
              </span>
              <button
                type="button"
                onClick={() => setActiveFilter('all')}
                className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer tabular-nums ${
                  activeFilter === 'all'
                    ? 'bg-[#FF6B00] text-white'
                    : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                Todos ({levelFindings.length})
              </button>
              {(Object.keys(ELEMENT_META) as ElementType[]).map((type) => {
                const meta = ELEMENT_META[type];
                const isSelected = activeFilter === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setActiveFilter(type)}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer tabular-nums ${
                      isSelected
                        ? 'bg-white text-[#0D2446]'
                        : 'text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${meta.dotBg}`} />
                    <span>
                      {meta.shortLabel} ({countsByType[type]})
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Zoom Controls */}
            <div className="inline-flex items-center rounded-lg bg-[#0D2446] text-white px-2 py-1 gap-1 text-xs">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
                className="p-1.5 rounded hover:bg-white/10 cursor-pointer"
                title="Alejar"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="font-mono font-semibold px-2 tabular-nums">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(3.5, Number((z + 0.25).toFixed(2))))}
                className="p-1.5 rounded hover:bg-white/10 cursor-pointer"
                title="Acercar"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoom(1)}
                className="p-1.5 rounded hover:bg-white/10 cursor-pointer"
                title="Restablecer zoom"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Interactive Blueprint Canvas */}
          <BlueprintCanvas
            plan={activeLevel.plan}
            findings={levelFindings}
            activeFilter={activeFilter}
            interactionMode={interactionMode}
            highlightedFindingId={highlightedFindingId}
            isUploadingPlan={isUploadingPlan}
            onPlacePin={(x, y) => onCreateFindingAt(unit.id, activeLevel.id, x, y)}
            onSelectFinding={onEditFinding}
            onRequestUpload={() => fileInputRef.current?.click()}
            onDropFile={handlePlanFileUpload}
            onLoadSamplePlan={handleLoadSamplePlan}
            zoom={zoom}
            onZoomChange={setZoom}
          />

          {/* Canvas Footer Legend */}
          <div className="px-4 py-2.5 bg-[#0D2446] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-slate-200">
              <span className="w-2 h-2 rounded-full bg-[#FF6B00] shrink-0" />
              <span>
                Toca cualquier punto del plano para registrar un hallazgo (Pared, Cielo,
                Suelo o Equipo)
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-slate-300">
              <span className="text-slate-400">Clasificación:</span>
              {(Object.keys(ELEMENT_META) as ElementType[]).map((type) => (
                <span key={type} className="inline-flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full ${ELEMENT_META[type].dotBg}`} />
                  <span>{ELEMENT_META[type].shortLabel}</span>
                </span>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Findings List Card */}
      {activeLevel && (
        <section className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="p-4 sm:p-5 bg-[#0D2446] text-white flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="font-display text-base sm:text-lg font-bold">
                  Listado de Hallazgos y Observaciones
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-[#FF6B00] text-white font-mono text-xs font-bold tabular-nums">
                  {filteredListFindings.length} / {levelFindings.length}
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Observaciones georreferenciadas sobre el plano de {activeLevel.name}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Filter bar */}
              <div className="inline-flex items-center bg-white/10 rounded-lg p-1 gap-1 text-xs">
                <button
                  type="button"
                  onClick={() => setActiveFilter('all')}
                  className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                    activeFilter === 'all'
                      ? 'bg-[#FF6B00] text-white'
                      : 'text-slate-200 hover:bg-white/10'
                  }`}
                >
                  Todos
                </button>
                {(Object.keys(ELEMENT_META) as ElementType[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setActiveFilter(t)}
                    className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                      activeFilter === t
                        ? 'bg-[#FF6B00] text-white'
                        : 'text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    {ELEMENT_META[t].shortLabel}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleExportPdfClick}
                disabled={isExportingPdf}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white text-[#0D2446] hover:bg-slate-100 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
              >
                <FileDown className="w-3.5 h-3.5 text-[#FF6B00]" />
                <span>PDF de este Nivel</span>
              </button>

              <button
                type="button"
                onClick={() => onCreateFindingAt(unit.id, activeLevel.id, 50, 50)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#FF6B00] hover:bg-[#e55f00] text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Nuevo Hallazgo</span>
              </button>
            </div>
          </div>

          {/* Search bar if there are findings */}
          {levelFindings.length > 0 && (
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center gap-2">
              <Search className="w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por código, referencia estructural, descripción o inspector..."
                className="w-full bg-transparent text-xs sm:text-sm text-[#0D2446] placeholder:text-slate-400 focus:outline-none"
              />
            </div>
          )}

          {/* Findings Rows */}
          {filteredListFindings.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <p className="text-sm font-semibold text-[#0D2446]">
                No hay observaciones registradas con los filtros seleccionados.
              </p>
              <p className="text-xs text-slate-500">
                Toca el plano arriba o haz clic en "Nuevo Hallazgo" para agregar una observación.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {filteredListFindings.map((f) => {
                const elem = ELEMENT_META[f.elementType];
                const sev = SEVERITY_META[f.severity];
                const stat = STATUS_META[f.status];

                return (
                  <div
                    key={f.id}
                    className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <span
                        style={{ backgroundColor: elem.colorHex }}
                        className="w-8 h-8 rounded-full text-white font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5"
                      >
                        {f.pinNumber}
                      </span>

                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-mono font-bold text-[#0D2446]">
                            {f.code}
                          </span>
                          <span className="text-slate-300">·</span>
                          <span className="font-semibold text-[#0D2446]">
                            {elem.label}
                          </span>
                          <span className="text-slate-300">·</span>
                          <span
                            className={`px-2 py-0.5 rounded font-semibold ${sev.badgeClass}`}
                          >
                            {sev.label}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded font-semibold ${stat.badgeClass}`}
                          >
                            {stat.label}
                          </span>
                          {f.hasWorkOrder && f.workOrder?.folio && (
                            <span className="font-mono text-[11px] text-slate-600">
                              OT: {f.workOrder.folio}
                            </span>
                          )}
                        </div>

                        {f.structuralRef && (
                          <div className="text-xs font-medium text-slate-700">
                            Referencia: {f.structuralRef}
                          </div>
                        )}

                        <p className="text-sm text-slate-700 leading-relaxed">
                          {f.description || 'Sin descripción registrada.'}
                        </p>

                        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                          <span>
                            Inspector:{' '}
                            <strong className="text-slate-700">
                              {f.inspectorName || 'No asignado'}
                            </strong>
                          </span>
                          {f.hasDoihAccompaniment && (
                            <span>
                              DOIH: <strong className="text-slate-700">{f.doihName || 'Sí'}</strong>
                            </span>
                          )}
                          <span className="tabular-nums">
                            {f.photos.length} foto(s)
                          </span>
                          <span className="font-mono tabular-nums">
                            Coord: {f.x.toFixed(1)}%, {f.y.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-end lg:self-center">
                      {f.photos.length > 0 && (
                        <img
                          src={f.photos[0].dataUrl}
                          alt={f.code}
                          referrerPolicy="no-referrer"
                          className="w-12 h-12 rounded-lg object-cover border border-slate-200"
                        />
                      )}
                      {activeLevel.plan && (
                        <button
                          type="button"
                          onClick={() => handleLocateFinding(f)}
                          className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-[#0D2446] cursor-pointer whitespace-nowrap"
                        >
                          Ubicar
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onEditFinding(f)}
                        className="px-3 py-1.5 rounded-lg bg-[#0D2446] hover:bg-[#143563] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteFinding(f.id)}
                        className="p-2 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                        title="Eliminar hallazgo"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Add Level Modal */}
      {showAddLevelModal && (
        <div className="fixed inset-0 z-50 bg-[#0D2446]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateLevel}
            className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md overflow-hidden"
          >
            <div className="bg-[#0D2446] text-white px-5 py-4">
              <h3 className="font-display text-base font-bold">
                Agregar Nuevo Nivel · {unit.name}
              </h3>
              <p className="text-xs text-slate-300 mt-0.5">
                Define el nombre, cota y descripción para cargar su plano independiente.
              </p>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#0D2446] mb-1">
                  Nombre del Nivel *
                </label>
                <input
                  type="text"
                  required
                  value={newLevelName}
                  onChange={(e) => setNewLevelName(e.target.value)}
                  placeholder="Ej. Nivel 4 - Piso Ejecutivo"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0D2446] mb-1">
                  Cota / Elevación
                </label>
                <input
                  type="text"
                  value={newLevelCota}
                  onChange={(e) => setNewLevelCota(e.target.value)}
                  placeholder="Ej. Cota +12.60m"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0D2446] mb-1">
                  Descripción del Nivel
                </label>
                <input
                  type="text"
                  value={newLevelDesc}
                  onChange={(e) => setNewLevelDesc(e.target.value)}
                  placeholder="Ej. Oficinas, pasillo central y cuartos técnicos"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
                />
              </div>
            </div>
            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowAddLevelModal(false)}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-200 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#FF6B00] hover:bg-[#e55f00] text-white text-xs font-semibold cursor-pointer"
              >
                Crear Nivel
              </button>
            </div>
          </form>
        </div>
      )}
      {/* Crop Plan Modal */}
      {showCropModal && activeLevel?.plan && (
        <PlanCropModal
          plan={activeLevel.plan}
          findingsCount={levelFindings.length}
          onApplyCrop={(croppedUrl, w, h, cropRect) => {
            onCropPlanAndPins(unit.id, activeLevel.id, croppedUrl, w, h, cropRect);
            setZoom(1);
            setShowCropModal(false);
          }}
          onRestoreOriginal={
            activeLevel.plan.originalDataUrl
              ? () => {
                  onRestoreOriginalPlan(unit.id, activeLevel.id);
                  setZoom(1);
                  setShowCropModal(false);
                }
              : undefined
          }
          onClose={() => setShowCropModal(false)}
        />
      )}
    </div>
  );
}
