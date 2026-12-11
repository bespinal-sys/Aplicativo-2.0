import React, { useRef } from 'react';
import {
  ChevronRight,
  Download,
  FileSpreadsheet,
  Layers,
  Upload,
} from 'lucide-react';
import { Finding, FunctionalUnit } from '../types';
import { UnitIcon } from './UnitIcon';

interface UnitHubProps {
  units: FunctionalUnit[];
  findings: Finding[];
  onSelectUnit: (unitId: string) => void;
  onExportJson: () => void;
  onExportCsv: () => void;
  onImportJson: (file: File) => void;
}

export function UnitHub({
  units,
  findings,
  onSelectUnit,
  onExportJson,
  onExportCsv,
  onImportJson,
}: UnitHubProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const totalLevels = units.reduce((acc, u) => acc + u.levels.length, 0);
  const totalFindings = findings.length;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportJson(file);
      e.target.value = '';
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Hero Banner */}
      <section className="rounded-2xl bg-gradient-to-br from-[#0B2142] via-[#0D2446] to-[#143563] text-white p-6 sm:p-8 shadow-sm border border-[#0D2446]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <span className="inline-block text-xs font-bold tracking-wider text-[#FF6B00]">
              Control de Calidad en Obra
            </span>
            <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white text-balance">
              6 Unidades Funcionales Autónomas
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Selecciona una Unidad Funcional Autónoma del proyecto a continuación para cargar
              planos en PDF o imagen por nivel, señalar cualquier punto del plano, registrar
              observaciones con fotografía y emitir reportes en PDF.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-4 sm:gap-6 bg-white/5 border border-white/10 rounded-xl px-5 py-4 shrink-0">
            <div className="text-center">
              <div className="text-xs text-slate-300">Unidades</div>
              <div className="font-display text-2xl font-bold text-white tabular-nums mt-0.5">
                {units.length}
              </div>
            </div>
            <div className="text-center border-x border-white/10 px-4">
              <div className="text-xs text-slate-300">Niveles</div>
              <div className="font-display text-2xl font-bold text-white tabular-nums mt-0.5">
                {totalLevels}
              </div>
            </div>
            <div className="text-center">
              <div className="text-xs text-slate-300">Hallazgos</div>
              <div className="font-display text-2xl font-bold text-[#FF6B00] tabular-nums mt-0.5">
                {totalFindings}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
        <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-slate-600">
          <Layers className="w-4 h-4 text-[#FF6B00]" />
          <span>Unidades Funcionales Autónomas habilitadas · Haz clic para abrir</span>
        </div>
        <div className="text-xs text-slate-500 tabular-nums">
          {units.length} unidades definidas
        </div>
      </div>

      {/* 6 Autonomous Functional Units Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {units.map((unit, index) => {
          const unitFindings = findings.filter((f) => f.unitId === unit.id);
          const pendingCount = unitFindings.filter(
            (f) => f.status !== 'resuelto'
          ).length;
          const plansLoadedCount = unit.levels.filter((l) => Boolean(l.plan)).length;

          return (
            <article
              key={unit.id}
              onClick={() => onSelectUnit(unit.id)}
              className="group bg-white rounded-xl border border-slate-200 p-4 flex flex-col justify-between gap-4 hover:border-[#FF6B00]/60 hover:shadow-md transition-all cursor-pointer"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`w-10 h-10 rounded-lg border flex items-center justify-center transition-colors ${
                      unit.iconKey === 'tower1'
                        ? 'bg-orange-50/80 border-orange-200 text-[#FF6B00] group-hover:bg-[#FF6B00] group-hover:text-white'
                        : unit.iconKey === 'tower2'
                        ? 'bg-slate-50 border-slate-200 text-[#0D2446] group-hover:bg-[#0D2446] group-hover:text-white'
                        : unit.iconKey === 'buildingA'
                        ? 'bg-slate-50 border-slate-200 text-[#0D2446] group-hover:bg-[#0D2446] group-hover:text-white'
                        : unit.iconKey === 'buildingB'
                        ? 'bg-orange-50/80 border-orange-200 text-[#FF6B00] group-hover:bg-[#FF6B00] group-hover:text-white'
                        : unit.iconKey === 'buildingC'
                        ? 'bg-blue-50/80 border-blue-200 text-blue-700 group-hover:bg-blue-700 group-hover:text-white'
                        : 'bg-orange-50/80 border-orange-200 text-[#FF6B00] group-hover:bg-[#FF6B00] group-hover:text-white'
                    }`}
                  >
                    <UnitIcon iconKey={unit.iconKey} className="w-5 h-5" />
                  </div>
                  <span className="font-mono text-xs font-semibold text-slate-600 tabular-nums">
                    {unit.code}
                  </span>
                </div>

                <div className="space-y-1">
                  <div className="text-[11px] font-medium text-slate-400 tabular-nums">
                    Unidad {index + 1} de {units.length}
                  </div>
                  <h2 className="font-display text-lg font-bold text-[#0D2446] leading-snug">
                    {unit.name}
                  </h2>
                  <p className="text-xs text-slate-500 leading-relaxed line-clamp-2 min-h-[2rem]">
                    {unit.subtitle}
                  </p>
                </div>
              </div>

              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between text-xs tabular-nums">
                  <span className="text-slate-600">
                    {unit.levels.length} niveles · {plansLoadedCount} planos
                  </span>
                  <span
                    className={`font-semibold ${
                      unitFindings.length > 0
                        ? pendingCount > 0
                          ? 'text-[#FF6B00]'
                          : 'text-emerald-700'
                        : 'text-emerald-700'
                    }`}
                  >
                    {unitFindings.length} hallazgos
                  </span>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectUnit(unit.id);
                  }}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-[#0D2446] group-hover:bg-[#133261] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <span>Ingresar a Inspección</span>
                  <ChevronRight className="w-4 h-4 text-[#FF6B00] group-hover:translate-x-0.5 transition-transform" />
                </button>
              </div>
            </article>
          );
        })}
      </section>

      {/* Bottom Data Export / Import Strip */}
      <section className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-[#0D2446] text-[#FF6B00] flex items-center justify-center shrink-0">
            <Download className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-display text-sm sm:text-base font-bold text-[#0D2446]">
              Exportar Toda la Información y Cargar en Otro Dispositivo
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Respalda todas las unidades, planos cargados, hallazgos georreferenciados,
              fotografías y catálogo de personal en JSON o Excel (.CSV).
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onExportJson}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#FF6B00] hover:bg-[#e55f00] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>Exportar Todo (JSON)</span>
          </button>

          <button
            type="button"
            onClick={onExportCsv}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white hover:bg-slate-50 text-[#0D2446] border border-slate-300 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
            <span>Excel (.CSV)</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0D2446] hover:bg-[#133261] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Upload className="w-4 h-4 text-[#FF6B00]" />
            <span>Cargar de Otro Equipo</span>
          </button>
        </div>
      </section>
    </div>
  );
}
