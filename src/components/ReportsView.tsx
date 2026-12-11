import { useState } from 'react';
import {
  ArrowLeft,
  Download,
  FileDown,
  FileSpreadsheet,
  Search,
} from 'lucide-react';
import {
  ELEMENT_META,
  SEVERITY_META,
  STATUS_META,
} from '../data/defaultUnits';
import {
  Finding,
  InspectionDatabase,
  RemediationStatus,
  SeverityLevel,
} from '../types';

interface ReportsViewProps {
  database: InspectionDatabase;
  onBackHome: () => void;
  onOpenUnit: (unitId: string) => void;
  onEditFinding: (finding: Finding) => void;
  onExportFullPdf: () => Promise<void>;
  onExportCsv: () => void;
  onExportJson: () => void;
}

export function ReportsView({
  database,
  onBackHome,
  onOpenUnit,
  onEditFinding,
  onExportFullPdf,
  onExportCsv,
  onExportJson,
}: ReportsViewProps) {
  const [unitFilter, setUnitFilter] = useState<string>('all');
  const [severityFilter, setSeverityFilter] = useState<'all' | SeverityLevel>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | RemediationStatus>('all');
  const [query, setQuery] = useState('');
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  const unitMap = new Map(database.units.map((u) => [u.id, u]));
  const levelMap = new Map<string, string>();
  database.units.forEach((u) =>
    u.levels.forEach((l) => levelMap.set(l.id, l.name))
  );

  const filtered = database.findings.filter((f) => {
    if (unitFilter !== 'all' && f.unitId !== unitFilter) return false;
    if (severityFilter !== 'all' && f.severity !== severityFilter) return false;
    if (statusFilter !== 'all' && f.status !== statusFilter) return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      return (
        f.code.toLowerCase().includes(q) ||
        f.description.toLowerCase().includes(q) ||
        f.structuralRef.toLowerCase().includes(q) ||
        f.inspectorName.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const criticalCount = database.findings.filter(
    (f) => f.severity === 'critico'
  ).length;
  const pendingCount = database.findings.filter(
    (f) => f.status !== 'resuelto'
  ).length;
  const resolvedCount = database.findings.filter(
    (f) => f.status === 'resuelto'
  ).length;

  const handleFullPdf = async () => {
    setIsGeneratingPdf(true);
    try {
      await onExportFullPdf();
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0D2446]">
            Reportes Generales de Inspección
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Consolidado de hallazgos georreferenciados en las 6 Unidades Funcionales Autónomas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleFullPdf}
            disabled={isGeneratingPdf}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#FF6B00] hover:bg-[#e55f00] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
          >
            <FileDown className="w-4 h-4" />
            <span>
              {isGeneratingPdf ? 'Generando PDF...' : 'Generar Reporte PDF Completo'}
            </span>
          </button>

          <button
            type="button"
            onClick={onExportCsv}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-[#0D2446] text-xs font-semibold cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
            <span>Excel (.CSV)</span>
          </button>

          <button
            type="button"
            onClick={onExportJson}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-[#0D2446] text-xs font-semibold cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#0D2446]" />
            <span>Respaldo (.JSON)</span>
          </button>

          <button
            type="button"
            onClick={onBackHome}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0D2446] hover:bg-[#143563] text-white text-xs font-semibold cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Unidades</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500">Total de Hallazgos</div>
          <div className="font-display text-2xl font-bold text-[#0D2446] tabular-nums mt-1">
            {database.findings.length}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500">Hallazgos Críticos</div>
          <div className="font-display text-2xl font-bold text-red-600 tabular-nums mt-1">
            {criticalCount}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500">Pendientes / En Proceso</div>
          <div className="font-display text-2xl font-bold text-[#FF6B00] tabular-nums mt-1">
            {pendingCount}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500">Resueltos</div>
          <div className="font-display text-2xl font-bold text-emerald-700 tabular-nums mt-1">
            {resolvedCount}
          </div>
        </div>
      </div>

      {/* Unit Summary Table */}
      <section className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="px-5 py-3.5 bg-[#0D2446] text-white font-display text-sm font-bold">
          Resumen por Unidad Funcional Autónoma
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4 font-semibold">Código</th>
                <th className="py-3 px-4 font-semibold">Unidad Funcional</th>
                <th className="py-3 px-4 font-semibold text-right">Niveles</th>
                <th className="py-3 px-4 font-semibold text-right">Planos Cargados</th>
                <th className="py-3 px-4 font-semibold text-right">Hallazgos</th>
                <th className="py-3 px-4 font-semibold text-right">Críticos</th>
                <th className="py-3 px-4 font-semibold text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {database.units.map((u) => {
                const uFindings = database.findings.filter((f) => f.unitId === u.id);
                const uCrit = uFindings.filter((f) => f.severity === 'critico').length;
                const plansLoaded = u.levels.filter((l) => Boolean(l.plan)).length;
                return (
                  <tr key={u.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono font-semibold text-[#0D2446]">
                      {u.code}
                    </td>
                    <td className="py-3 px-4 font-semibold text-[#0D2446]">{u.name}</td>
                    <td className="py-3 px-4 text-right tabular-nums">{u.levels.length}</td>
                    <td className="py-3 px-4 text-right tabular-nums">{plansLoaded}</td>
                    <td className="py-3 px-4 text-right font-semibold tabular-nums">
                      {uFindings.length}
                    </td>
                    <td className="py-3 px-4 text-right font-semibold text-red-600 tabular-nums">
                      {uCrit}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => onOpenUnit(u.id)}
                        className="text-xs font-semibold text-[#FF6B00] hover:underline cursor-pointer"
                      >
                        Abrir Unidad
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Global Findings Filter & List */}
      <section className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="p-4 bg-slate-50 border-b border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="flex items-center gap-2 bg-white border border-slate-300 rounded-lg px-3 py-2">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar código, descripción..."
              className="w-full text-xs focus:outline-none"
            />
          </div>

          <select
            value={unitFilter}
            onChange={(e) => setUnitFilter(e.target.value)}
            className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-[#0D2446]"
          >
            <option value="all">Todas las Unidades</option>
            {database.units.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} ({u.code})
              </option>
            ))}
          </select>

          <select
            value={severityFilter}
            onChange={(e) =>
              setSeverityFilter(e.target.value as 'all' | SeverityLevel)
            }
            className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-[#0D2446]"
          >
            <option value="all">Todas las Severidades</option>
            <option value="leve">Leve</option>
            <option value="medio">Medio</option>
            <option value="critico">Crítico</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'all' | RemediationStatus)
            }
            className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-[#0D2446]"
          >
            <option value="all">Todos los Estados</option>
            <option value="sin_programacion">Sin Programación</option>
            <option value="pendiente">Pendiente</option>
            <option value="en_proceso">En Proceso</option>
            <option value="resuelto">Resuelto</option>
          </select>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No se encontraron hallazgos con los filtros actuales.
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {filtered.map((f) => {
              const unit = unitMap.get(f.unitId);
              const levelName = levelMap.get(f.levelId) || f.levelId;
              const elem = ELEMENT_META[f.elementType];
              const sev = SEVERITY_META[f.severity];
              const stat = STATUS_META[f.status];

              return (
                <div
                  key={f.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono font-bold text-[#0D2446]">
                        {f.code}
                      </span>
                      <span className="text-slate-300">·</span>
                      <span className="font-semibold text-[#0D2446]">
                        {unit?.name} / {levelName}
                      </span>
                      <span className="text-slate-300">·</span>
                      <span className="font-semibold" style={{ color: elem.colorHex }}>
                        {elem.label}
                      </span>
                      <span className={`px-2 py-0.5 rounded font-semibold ${sev.badgeClass}`}>
                        {sev.label}
                      </span>
                      <span className={`px-2 py-0.5 rounded font-semibold ${stat.badgeClass}`}>
                        {stat.label}
                      </span>
                    </div>
                    <p className="text-sm text-slate-700">{f.description}</p>
                    <div className="text-[11px] text-slate-500">
                      Inspector: {f.inspectorName || 'No asignado'} · {f.photos.length} fotos
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onEditFinding(f)}
                    className="self-start sm:self-center px-3.5 py-1.5 rounded-lg bg-[#0D2446] hover:bg-[#143563] text-white text-xs font-semibold cursor-pointer shrink-0"
                  >
                    Ver / Editar
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
