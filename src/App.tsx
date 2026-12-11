import { useEffect, useState } from 'react';
import { FindingModal } from './components/FindingModal';
import { ReportsView } from './components/ReportsView';
import { SupervisorsView } from './components/SupervisorsView';
import { TopNav } from './components/TopNav';
import { TransferModal } from './components/TransferModal';
import { UnitHub } from './components/UnitHub';
import { UnitWorkspace } from './components/UnitWorkspace';
import { createDefaultDatabase } from './data/defaultUnits';
import {
  ActiveView,
  Finding,
  InspectionDatabase,
  Supervisor,
  UnitLevel,
} from './types';
import {
  exportDatabaseAsJson,
  exportFindingsAsCsv,
  generateFullProjectPdfReport,
  generateLevelPdfReport,
} from './utils/exportUtils';
import { loadDatabase, saveDatabase } from './utils/storage';

interface ModalFindingState {
  finding: Finding;
  isNew: boolean;
}

export default function App() {
  const [database, setDatabase] = useState<InspectionDatabase>(createDefaultDatabase);
  const [isLoaded, setIsLoaded] = useState(false);

  const [activeView, setActiveView] = useState<ActiveView>('home');
  const [selectedUnitId, setSelectedUnitId] = useState<string>('torre-1');
  const [modalFinding, setModalFinding] = useState<ModalFindingState | null>(null);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    loadDatabase().then((db) => {
      if (mounted) {
        setDatabase(db);
        setIsLoaded(true);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!isLoaded) return;
    saveDatabase(database);
  }, [database, isLoaded]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const handleSelectUnit = (unitId: string) => {
    setSelectedUnitId(unitId);
    setActiveView('unit');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUpdateLevel = (
    unitId: string,
    levelId: string,
    updates: Partial<UnitLevel>
  ) => {
    setDatabase((prev) => ({
      ...prev,
      units: prev.units.map((u) => {
        if (u.id !== unitId) return u;
        return {
          ...u,
          levels: u.levels.map((l) =>
            l.id === levelId ? { ...l, ...updates } : l
          ),
        };
      }),
    }));
    if (updates.plan) {
      showToast('Plano técnico cargado y guardado correctamente.');
    }
  };

  const handleRotatePlanAndPins = (
    unitId: string,
    levelId: string,
    rotatedDataUrl: string,
    newWidth: number,
    newHeight: number
  ) => {
    setDatabase((prev) => ({
      ...prev,
      units: prev.units.map((u) => {
        if (u.id !== unitId) return u;
        return {
          ...u,
          levels: u.levels.map((l) => {
            if (l.id !== levelId || !l.plan) return l;
            const nextRotation = ((l.plan.rotation + 90) % 360) as
              | 0
              | 90
              | 180
              | 270;
            return {
              ...l,
              plan: {
                ...l.plan,
                dataUrl: rotatedDataUrl,
                width: newWidth,
                height: newHeight,
                rotation: nextRotation,
              },
            };
          }),
        };
      }),
      findings: prev.findings.map((f) => {
        if (f.unitId !== unitId || f.levelId !== levelId) return f;
        // Rotate normalized pin coordinates 90deg clockwise
        return {
          ...f,
          x: Number((100 - f.y).toFixed(2)),
          y: Number(f.x.toFixed(2)),
        };
      }),
    }));
    showToast('Plano rotado 90°.');
  };

  const handleCropPlanAndPins = (
    unitId: string,
    levelId: string,
    croppedDataUrl: string,
    newWidth: number,
    newHeight: number,
    cropRect: { x: number; y: number; width: number; height: number }
  ) => {
    setDatabase((prev) => ({
      ...prev,
      units: prev.units.map((u) => {
        if (u.id !== unitId) return u;
        return {
          ...u,
          levels: u.levels.map((l) => {
            if (l.id !== levelId || !l.plan) return l;
            return {
              ...l,
              plan: {
                ...l.plan,
                originalDataUrl: l.plan.originalDataUrl || l.plan.dataUrl,
                originalWidth: l.plan.originalWidth || l.plan.width,
                originalHeight: l.plan.originalHeight || l.plan.height,
                dataUrl: croppedDataUrl,
                width: newWidth,
                height: newHeight,
              },
            };
          }),
        };
      }),
      findings: prev.findings.map((f) => {
        if (f.unitId !== unitId || f.levelId !== levelId) return f;
        const mappedX = ((f.x - cropRect.x) / cropRect.width) * 100;
        const mappedY = ((f.y - cropRect.y) / cropRect.height) * 100;
        return {
          ...f,
          x: Number(Math.min(99, Math.max(1, mappedX)).toFixed(2)),
          y: Number(Math.min(99, Math.max(1, mappedY)).toFixed(2)),
        };
      }),
    }));
    showToast('Plano recortado correctamente.');
  };

  const handleRestoreOriginalPlan = (unitId: string, levelId: string) => {
    setDatabase((prev) => ({
      ...prev,
      units: prev.units.map((u) => {
        if (u.id !== unitId) return u;
        return {
          ...u,
          levels: u.levels.map((l) => {
            if (l.id !== levelId || !l.plan?.originalDataUrl) return l;
            return {
              ...l,
              plan: {
                ...l.plan,
                dataUrl: l.plan.originalDataUrl,
                width: l.plan.originalWidth || l.plan.width,
                height: l.plan.originalHeight || l.plan.height,
                originalDataUrl: undefined,
                originalWidth: undefined,
                originalHeight: undefined,
              },
            };
          }),
        };
      }),
    }));
    showToast('Plano original restaurado.');
  };

  const handleAddLevel = (unitId: string, newLevel: UnitLevel) => {
    setDatabase((prev) => ({
      ...prev,
      units: prev.units.map((u) =>
        u.id === unitId ? { ...u, levels: [...u.levels, newLevel] } : u
      ),
    }));
    showToast(`Nivel "${newLevel.name}" agregado.`);
  };

  const handleDeleteLevel = (unitId: string, levelId: string) => {
    setDatabase((prev) => ({
      ...prev,
      units: prev.units.map((u) =>
        u.id === unitId
          ? { ...u, levels: u.levels.filter((l) => l.id !== levelId) }
          : u
      ),
      findings: prev.findings.filter(
        (f) => !(f.unitId === unitId && f.levelId === levelId)
      ),
    }));
    showToast('Nivel eliminado.');
  };

  const handleCreateFindingAt = (
    unitId: string,
    levelId: string,
    x: number,
    y: number
  ) => {
    const unit = database.units.find((u) => u.id === unitId);
    if (!unit) return;
    const levelFindings = database.findings.filter(
      (f) => f.unitId === unitId && f.levelId === levelId
    );
    const maxPin = levelFindings.reduce(
      (max, f) => Math.max(max, f.pinNumber),
      0
    );
    const nextPin = maxPin + 1;
    const levelIndex = Math.max(
      1,
      unit.levels.findIndex((l) => l.id === levelId) + 1
    );
    const cleanCode = unit.code.replace(/[^A-Z0-9]/gi, '').toUpperCase();
    const code = `INS-${cleanCode}-N${levelIndex}-${String(nextPin).padStart(
      3,
      '0'
    )}`;

    const draft: Finding = {
      id: `fnd-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      pinNumber: nextPin,
      code,
      unitId,
      levelId,
      x,
      y,
      elementType: 'pared',
      structuralRef: '',
      description: '',
      severity: 'medio',
      status: 'pendiente',
      isInactiveArea: false,
      hasWorkOrder: false,
      inspectorName: '',
      hasDoihAccompaniment: false,
      doihName: '',
      photos: [],
      createdAt: new Date().toISOString(),
    };

    setModalFinding({ finding: draft, isNew: true });
  };

  const handleSaveFinding = (saved: Finding) => {
    setDatabase((prev) => {
      const exists = prev.findings.some((f) => f.id === saved.id);
      return {
        ...prev,
        findings: exists
          ? prev.findings.map((f) => (f.id === saved.id ? saved : f))
          : [...prev.findings, saved],
      };
    });
    setModalFinding(null);
    showToast(`Observación ${saved.code} guardada.`);
  };

  const handleDeleteFinding = (findingId: string) => {
    setDatabase((prev) => ({
      ...prev,
      findings: prev.findings.filter((f) => f.id !== findingId),
    }));
    setModalFinding(null);
    showToast('Hallazgo eliminado.');
  };

  const handleAddSupervisor = (sup: Supervisor) => {
    setDatabase((prev) => ({
      ...prev,
      supervisors: [...prev.supervisors, sup],
    }));
    showToast(`${sup.name} agregado al catálogo.`);
  };

  const handleDeleteSupervisor = (id: string) => {
    setDatabase((prev) => ({
      ...prev,
      supervisors: prev.supervisors.filter((s) => s.id !== id),
    }));
  };

  const handleImportJson = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as InspectionDatabase;
        if (!parsed || !Array.isArray(parsed.units) || !Array.isArray(parsed.findings)) {
          showToast('El archivo JSON no corresponde a un respaldo válido.');
          return;
        }
        setDatabase(parsed);
        showToast('Respaldo importado y restaurado correctamente.');
      } catch {
        showToast('Error al leer el archivo JSON de respaldo.');
      }
    };
    reader.readAsText(file);
  };

  const activeUnit =
    database.units.find((u) => u.id === selectedUnitId) || database.units[0];

  const modalUnit = modalFinding
    ? database.units.find((u) => u.id === modalFinding.finding.unitId)
    : undefined;
  const modalLevel =
    modalFinding && modalUnit
      ? modalUnit.levels.find((l) => l.id === modalFinding.finding.levelId)
      : undefined;

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F6FA] text-[#0D2446]">
      <TopNav
        activeView={activeView}
        onNavigate={(view) => {
          setActiveView(view);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        supervisorsCount={database.supervisors.length}
        totalFindings={database.findings.length}
        onOpenTransferModal={() => setShowTransferModal(true)}
      />

      <main className="flex-1">
        {!isLoaded ? (
          <div className="max-w-[1440px] mx-auto px-6 py-20 flex flex-col items-center justify-center gap-3">
            <div className="w-10 h-10 rounded-full border-4 border-slate-200 border-t-[#FF6B00] animate-spin" />
            <p className="text-sm font-semibold text-slate-600">
              Cargando Unidades Funcionales Autónomas...
            </p>
          </div>
        ) : (
          <>
            {activeView === 'home' && (
              <UnitHub
                units={database.units}
                findings={database.findings}
                onSelectUnit={handleSelectUnit}
                onExportJson={() => {
                  exportDatabaseAsJson(database);
                  showToast('Respaldo JSON descargado.');
                }}
                onExportCsv={() => {
                  exportFindingsAsCsv(database);
                  showToast('Archivo Excel (.CSV) descargado.');
                }}
                onImportJson={handleImportJson}
              />
            )}

            {activeView === 'unit' && activeUnit && (
              <UnitWorkspace
                key={activeUnit.id}
                unit={activeUnit}
                allUnits={database.units}
                findings={database.findings}
                supervisors={database.supervisors}
                onBackHome={() => setActiveView('home')}
                onSwitchUnit={handleSelectUnit}
                onOpenSupervisors={() => setActiveView('supervisors')}
                onUpdateLevel={handleUpdateLevel}
                onAddLevel={handleAddLevel}
                onDeleteLevel={handleDeleteLevel}
                onRotatePlanAndPins={handleRotatePlanAndPins}
                onCropPlanAndPins={handleCropPlanAndPins}
                onRestoreOriginalPlan={handleRestoreOriginalPlan}
                onCreateFindingAt={handleCreateFindingAt}
                onEditFinding={(f) => setModalFinding({ finding: f, isNew: false })}
                onDeleteFinding={handleDeleteFinding}
                onExportLevelPdf={async (unit, level, lvlFindings) => {
                  await generateLevelPdfReport(unit, level, lvlFindings);
                  showToast(`Reporte PDF de ${level.name} generado.`);
                }}
              />
            )}

            {activeView === 'supervisors' && (
              <SupervisorsView
                supervisors={database.supervisors}
                findings={database.findings}
                onAddSupervisor={handleAddSupervisor}
                onDeleteSupervisor={handleDeleteSupervisor}
                onBackHome={() => setActiveView('home')}
              />
            )}

            {activeView === 'reports' && (
              <ReportsView
                database={database}
                onBackHome={() => setActiveView('home')}
                onOpenUnit={handleSelectUnit}
                onEditFinding={(f) => setModalFinding({ finding: f, isNew: false })}
                onExportFullPdf={async () => {
                  await generateFullProjectPdfReport(database);
                  showToast('Reporte PDF completo generado.');
                }}
                onExportCsv={() => {
                  exportFindingsAsCsv(database);
                  showToast('Archivo Excel (.CSV) descargado.');
                }}
                onExportJson={() => {
                  exportDatabaseAsJson(database);
                  showToast('Respaldo JSON descargado.');
                }}
              />
            )}
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-[#0D2446] text-slate-300 border-t border-white/10 mt-10">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-2 text-xs">
          <div>
            <strong className="text-white">Sistema de Inspección Técnica en Obra</strong>
            <span className="mx-2 text-slate-500">·</span>
            <span>
              6 Unidades Funcionales Autónomas: Torre 1, Torre 2, Cuerpo Bajo A, Cuerpo Bajo B,
              Cuerpo Bajo C, Sótanos
            </span>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={() => setActiveView('home')}
              className="hover:text-white cursor-pointer"
            >
              Pantalla Principal
            </button>
            <button
              type="button"
              onClick={() => setActiveView('reports')}
              className="text-[#FF6B00] hover:underline font-semibold cursor-pointer"
            >
              Reportes & Exportación PDF
            </button>
          </div>
        </div>
      </footer>

      {/* Finding Modal */}
      {modalFinding && modalUnit && modalLevel && (
        <FindingModal
          finding={modalFinding.finding}
          isNew={modalFinding.isNew}
          unit={modalUnit}
          level={modalLevel}
          supervisors={database.supervisors}
          onSave={handleSaveFinding}
          onDelete={handleDeleteFinding}
          onClose={() => setModalFinding(null)}
        />
      )}

      {/* Transfer / Export Modal */}
      {showTransferModal && (
        <TransferModal
          onClose={() => setShowTransferModal(false)}
          onExportJson={() => {
            exportDatabaseAsJson(database);
            showToast('Respaldo JSON descargado.');
          }}
          onExportCsv={() => {
            exportFindingsAsCsv(database);
            showToast('Archivo Excel (.CSV) descargado.');
          }}
          onExportFullPdf={async () => {
            await generateFullProjectPdfReport(database);
            showToast('Reporte PDF completo generado.');
          }}
          onImportJson={handleImportJson}
        />
      )}

      {/* Toast feedback */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-[70] bg-[#0D2446] text-white border border-[#FF6B00]/60 px-4 py-3 rounded-xl shadow-xl text-xs font-semibold flex items-center gap-2.5">
          <span className="w-2 h-2 rounded-full bg-[#FF6B00]" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
