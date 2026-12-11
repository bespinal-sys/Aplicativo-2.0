import {
  ClipboardCheck,
  Download,
  FileBarChart2,
  LayoutGrid,
  Users,
} from 'lucide-react';
import { ActiveView } from '../types';

interface TopNavProps {
  activeView: ActiveView;
  onNavigate: (view: ActiveView) => void;
  supervisorsCount: number;
  totalFindings: number;
  onOpenTransferModal: () => void;
}

export function TopNav({
  activeView,
  onNavigate,
  supervisorsCount,
  totalFindings,
  onOpenTransferModal,
}: TopNavProps) {
  return (
    <header className="sticky top-0 z-40 bg-[#0D2446] text-white border-b border-white/10 shadow-sm">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B00] rounded-md px-1 py-1"
        >
          <span className="w-8 h-8 rounded-lg bg-[#FF6B00] flex items-center justify-center text-white shrink-0">
            <ClipboardCheck className="w-4 h-4" />
          </span>
          <span className="font-display font-bold text-base sm:text-lg tracking-tight text-white">
            Inspección Técnica
          </span>
        </button>

        {/* Zone 2: Navigation Links */}
        <nav className="flex items-center gap-1 sm:gap-2 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeView === 'home' || activeView === 'unit'
                ? 'bg-[#FF6B00] text-white shadow-sm'
                : 'text-slate-200 hover:text-white hover:bg-white/10'
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
            <span>Unidades Funcionales</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('supervisors')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeView === 'supervisors'
                ? 'bg-[#FF6B00] text-white shadow-sm'
                : 'text-slate-200 hover:text-white hover:bg-white/10'
            }`}
          >
            <Users className="w-4 h-4" />
            <span className="tabular-nums">Supervisores / OP ({supervisorsCount})</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('reports')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeView === 'reports'
                ? 'bg-[#FF6B00] text-white shadow-sm'
                : 'text-slate-200 hover:text-white hover:bg-white/10'
            }`}
          >
            <FileBarChart2 className="w-4 h-4" />
            <span className="tabular-nums">Reportes ({totalFindings})</span>
          </button>
        </nav>

        {/* Zone 3: Primary Action */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenTransferModal}
            className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-medium border border-white/15 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#FF6B00]" />
            <span className="hidden sm:inline">Exportar / Cargar</span>
          </button>
        </div>
      </div>
    </header>
  );
}
