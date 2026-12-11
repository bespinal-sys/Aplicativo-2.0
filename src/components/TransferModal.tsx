import React, { useRef } from 'react';
import {
  Download,
  FileDown,
  FileSpreadsheet,
  Upload,
  X,
} from 'lucide-react';

interface TransferModalProps {
  onClose: () => void;
  onExportJson: () => void;
  onExportCsv: () => void;
  onExportFullPdf: () => Promise<void>;
  onImportJson: (file: File) => void;
}

export function TransferModal({
  onClose,
  onExportJson,
  onExportCsv,
  onExportFullPdf,
  onImportJson,
}: TransferModalProps) {
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportJson(file);
      e.target.value = '';
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0D2446]/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden">
        <div className="bg-[#0D2446] text-white px-5 py-4 flex items-center justify-between">
          <div>
            <h3 className="font-display text-base font-bold">
              Exportar o Cargar Información
            </h3>
            <p className="text-xs text-slate-300 mt-0.5">
              Transfiere tus planos, hallazgos y fotografías entre dispositivos.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3">
          <button
            type="button"
            onClick={() => {
              onExportJson();
              onClose();
            }}
            className="w-full flex items-center gap-3 p-3.5 rounded-xl border border-slate-200 hover:border-[#FF6B00] hover:bg-orange-50/40 text-left transition-colors cursor-pointer"
          >
            <div className="w-9 h-9 rounded-lg bg-[#FF6B00] text-white flex items-center justify-center shrink-0">
              <Download className="w-4 h-4" />
            </div>
            <div>
              <div className="text-sm font-bold text-[#0D2446]">
                Exportar Respaldo Completo (.JSON)
              </div>
              <div className="text-xs text-slate-500">
                Incluye las 6 unidades, planos PDF/imagen, pines y fotos.
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              onExportCsv();
              onClose();
            }}
            className="w-full flex items-center gap-3 p-3.5 rounded-xl border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/40 text-left transition-colors cursor-pointer"
          >
            <div className="w-9 h-9 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <div>
              <div className="text-sm font-bold text-[#0D2446]">
                Exportar Matriz de Hallazgos (.CSV / Excel)
              </div>
              <div className="text-xs text-slate-500">
                Tabla compatible con Excel para seguimiento y control.
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={async () => {
              await onExportFullPdf();
              onClose();
            }}
            className="w-full flex items-center gap-3 p-3.5 rounded-xl border border-slate-200 hover:border-[#0D2446] hover:bg-slate-50 text-left transition-colors cursor-pointer"
          >
            <div className="w-9 h-9 rounded-lg bg-[#0D2446] text-white flex items-center justify-center shrink-0">
              <FileDown className="w-4 h-4 text-[#FF6B00]" />
            </div>
            <div>
              <div className="text-sm font-bold text-[#0D2446]">
                Generar Reporte Ejecutivo (.PDF)
              </div>
              <div className="text-xs text-slate-500">
                Documento imprimible con planos marcados y fotografías.
              </div>
            </div>
          </button>

          <div className="pt-2 border-t border-slate-200">
            <input
              ref={fileRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#0D2446] text-xs font-bold cursor-pointer"
            >
              <Upload className="w-4 h-4 text-[#FF6B00]" />
              <span>Cargar Respaldo (.JSON) de Otro Dispositivo</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
