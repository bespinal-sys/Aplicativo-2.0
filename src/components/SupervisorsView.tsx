import React, { useState } from 'react';
import { ArrowLeft, Plus, Trash2, UserCheck, Users } from 'lucide-react';
import { Finding, Supervisor } from '../types';

interface SupervisorsViewProps {
  supervisors: Supervisor[];
  findings: Finding[];
  onAddSupervisor: (sup: Supervisor) => void;
  onDeleteSupervisor: (id: string) => void;
  onBackHome: () => void;
}

export function SupervisorsView({
  supervisors,
  findings,
  onAddSupervisor,
  onDeleteSupervisor,
  onBackHome,
}: SupervisorsViewProps) {
  const [name, setName] = useState('');
  const [role, setRole] = useState('Supervisor de Obra');
  const [company, setCompany] = useState('OP Supervisión');
  const [phone, setPhone] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddSupervisor({
      id: `sup-${Date.now()}`,
      name: name.trim(),
      role: role.trim() || 'Inspector',
      company: company.trim() || 'Obra',
      phone: phone.trim(),
    });
    setName('');
    setPhone('');
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0D2446]">
            Catálogo de Supervisores, OP y Acompañamiento DOIH
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Administra el personal disponible para asignar en cada hallazgo registrado sobre los
            planos.
          </p>
        </div>

        <button
          type="button"
          onClick={onBackHome}
          className="self-start flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0D2446] hover:bg-[#143563] text-white text-xs font-semibold cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Volver a Unidades</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Add Supervisor Form */}
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 h-fit shadow-xs"
        >
          <div className="flex items-center gap-2 text-sm font-bold text-[#0D2446]">
            <UserCheck className="w-4 h-4 text-[#FF6B00]" />
            <span>Registrar Nuevo Integrante</span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0D2446] mb-1">
              Nombre Completo *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Ing. Roberto Salazar"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0D2446] mb-1">
              Cargo / Especialidad
            </label>
            <input
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="Ej. Supervisor MEP / DOIH"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0D2446] mb-1">
              Empresa / Área
            </label>
            <input
              type="text"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="Ej. OP / DOIH / Gerencia"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0D2446] mb-1">
              Teléfono (opcional)
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Ej. 55 1234 5678"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
            />
          </div>

          <button
            type="submit"
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-[#FF6B00] hover:bg-[#e55f00] text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Agregar al Catálogo</span>
          </button>
        </form>

        {/* Directory List */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="px-5 py-4 bg-[#0D2446] text-white flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#FF6B00]" />
              <h2 className="font-display text-sm sm:text-base font-bold">
                Personal Registrado ({supervisors.length})
              </h2>
            </div>
          </div>

          {supervisors.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No hay supervisores registrados aún.
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {supervisors.map((sup) => {
                const assignedCount = findings.filter(
                  (f) => f.inspectorName === sup.name
                ).length;

                return (
                  <div
                    key={sup.id}
                    className="p-4 flex items-center justify-between gap-4 hover:bg-slate-50"
                  >
                    <div>
                      <div className="font-display text-sm font-bold text-[#0D2446]">
                        {sup.name}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {sup.role} · {sup.company}
                        {sup.phone ? ` · Tel: ${sup.phone}` : ''}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs font-semibold text-slate-600 tabular-nums">
                        {assignedCount} hallazgos
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteSupervisor(sup.id)}
                        className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                        title="Eliminar del catálogo"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
