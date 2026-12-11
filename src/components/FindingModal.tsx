import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Cpu,
  FileText,
  Grid2x2,
  HardHat,
  ImagePlus,
  Layers,
  PauseCircle,
  ShieldCheck,
  Trash2,
  Upload,
  Users,
  Video,
  X,
} from 'lucide-react';
import {
  ELEMENT_META,
  SEVERITY_META,
  STATUS_META,
} from '../data/defaultUnits';
import {
  ElementType,
  EvidencePhoto,
  Finding,
  FunctionalUnit,
  RemediationStatus,
  SeverityLevel,
  Supervisor,
  UnitLevel,
} from '../types';
import { compressEvidenceImage, readFileAsDataUrl } from '../utils/pdfUtils';

interface FindingModalProps {
  finding: Finding;
  isNew: boolean;
  unit: FunctionalUnit;
  level: UnitLevel;
  supervisors: Supervisor[];
  onSave: (updated: Finding) => void;
  onDelete: (findingId: string) => void;
  onClose: () => void;
}

export function FindingModal({
  finding,
  isNew,
  unit,
  level,
  supervisors,
  onSave,
  onDelete,
  onClose,
}: FindingModalProps) {
  const [draft, setDraft] = useState<Finding>(finding);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [previewPhoto, setPreviewPhoto] = useState<EvidencePhoto | null>(null);

  // Live WebRTC camera state
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const otFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

  const openOnScreenCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Tu navegador no admite cámara en vivo en pantalla. Usa "Tomar Foto (Cámara)" o "Subir Galería".');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 60);
    } catch {
      setCameraError(
        'No se pudo acceder a la cámara. Verifica permisos o utiliza "Subir Galería".'
      );
    }
  };

  const captureFromVideo = async () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const raw = canvas.toDataURL('image/jpeg', 0.85);
    const compressed = await compressEvidenceImage(raw);
    const photo: EvidencePhoto = {
      id: `photo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      dataUrl: compressed,
      name: `Evidencia_${draft.photos.length + 1}.jpg`,
      capturedAt: new Date().toISOString(),
      observation: '',
    };
    setDraft((prev) => ({ ...prev, photos: [...prev.photos, photo] }));
    stopCamera();
  };

  const handlePhotoFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const newPhotos: EvidencePhoto[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (!file.type.startsWith('image/')) continue;
      const raw = await readFileAsDataUrl(file);
      const compressed = await compressEvidenceImage(raw);
      newPhotos.push({
        id: `photo-${Date.now()}-${i}`,
        dataUrl: compressed,
        name: file.name,
        capturedAt: new Date().toISOString(),
        observation: '',
      });
    }
    setDraft((prev) => ({ ...prev, photos: [...prev.photos, ...newPhotos] }));
    e.target.value = '';
  };

  const handleOtFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await readFileAsDataUrl(file);
    setDraft((prev) => ({
      ...prev,
      workOrder: {
        folio: prev.workOrder?.folio || '',
        fileName: file.name,
        fileDataUrl: dataUrl,
        fileType: file.type,
      },
    }));
    e.target.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.description.trim()) {
      setValidationError('Ingresa la descripción de las observaciones y hallazgo.');
      return;
    }
    const now = new Date().toISOString();
    onSave({
      ...draft,
      updatedAt: isNew ? undefined : now,
    });
  };

  const elementIcons: Record<ElementType, React.ReactNode> = {
    pared: <Layers className="w-5 h-5" />,
    cielo: <HardHat className="w-5 h-5" />,
    suelo: <Grid2x2 className="w-5 h-5" />,
    equipo: <Cpu className="w-5 h-5" />,
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0D2446]/65 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden"
      >
        {/* Navy Modal Header */}
        <div className="bg-[#0D2446] text-white px-5 py-4 flex items-start justify-between gap-4 shrink-0">
          <div className="flex items-start gap-3">
            <span className="w-9 h-9 rounded-full bg-[#FF6B00] text-white font-mono text-sm font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
              #{draft.pinNumber}
            </span>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
                <span>
                  {unit.name} · {level.name}
                </span>
                <span className="font-mono font-semibold text-[#FF6B00] bg-white/10 px-2 py-0.5 rounded">
                  # {draft.code}
                </span>
              </div>
              <div className="text-[11px] text-[#FF6B00] font-mono tabular-nums">
                Creado: {new Date(draft.createdAt).toLocaleString('es-MX')}
              </div>
              <h2 className="font-display text-lg font-bold text-white leading-tight">
                Registro de Hallazgo en Plano
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Modal Body */}
        <div className="p-5 sm:p-6 overflow-y-auto custom-scrollbar space-y-5 flex-1">
          {validationError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
              {validationError}
            </div>
          )}

          {/* Element Type Selector */}
          <div>
            <label className="block text-xs font-bold text-[#0D2446] mb-2">
              Ubicación / Tipo de Elemento Observado *
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {(Object.keys(ELEMENT_META) as ElementType[]).map((type) => {
                const meta = ELEMENT_META[type];
                const isSelected = draft.elementType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setDraft((p) => ({ ...p, elementType: type }))}
                    className={`flex flex-col items-center justify-center text-center p-3 rounded-xl border-2 transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#0D2446] bg-slate-50 shadow-xs'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <span
                      style={{
                        backgroundColor: isSelected ? '#0D2446' : '#F8FAFC',
                        color: isSelected ? '#FFFFFF' : meta.colorHex,
                      }}
                      className="w-9 h-9 rounded-lg flex items-center justify-center mb-1.5 transition-colors"
                    >
                      {elementIcons[type]}
                    </span>
                    <span className="font-display text-xs font-bold text-[#0D2446]">
                      {meta.label}
                    </span>
                    <span className="text-[11px] text-slate-500 mt-0.5">
                      {meta.subtitle}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Structural Reference */}
          <div>
            <label className="block text-xs font-bold text-[#0D2446] mb-1.5">
              Referencia Específica / Ejes Estructurales
            </label>
            <input
              type="text"
              value={draft.structuralRef}
              onChange={(e) =>
                setDraft((p) => ({ ...p, structuralRef: e.target.value }))
              }
              placeholder="Ej. Eje 3-B, junto a pasillo de distribución, tablero TG-01"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-[#0D2446] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold text-[#0D2446] mb-1.5">
              Descripción de las Observaciones y Hallazgo *
            </label>
            <textarea
              rows={3}
              value={draft.description}
              onChange={(e) => {
                setValidationError(null);
                setDraft((p) => ({ ...p, description: e.target.value }));
              }}
              placeholder="Describa el detalle de la observación encontrada en la inspección (ej. fisuras, falta de sujeción, cableado sin canalizar, anomalía mecánica)..."
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-[#0D2446] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
            />
          </div>

          {/* Severity Level */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-[#0D2446]">
              Nivel de Severidad
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              {(['leve', 'medio', 'critico'] as SeverityLevel[]).map((sev) => {
                const meta = SEVERITY_META[sev];
                const isSelected = draft.severity === sev;
                return (
                  <button
                    key={sev}
                    type="button"
                    onClick={() => setDraft((p) => ({ ...p, severity: sev }))}
                    className={`py-2 px-3 rounded-lg border text-xs transition-colors cursor-pointer ${
                      isSelected
                        ? meta.activeClass
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 font-medium'
                    }`}
                  >
                    {meta.label}
                  </button>
                );
              })}
            </div>
            <div
              className={`p-3 rounded-lg border text-xs leading-relaxed ${
                SEVERITY_META[draft.severity].calloutClass
              }`}
            >
              {SEVERITY_META[draft.severity].description}
            </div>
          </div>

          {/* Remediation Status */}
          <div>
            <label className="block text-xs font-bold text-[#0D2446] mb-1.5">
              Estado de Subsanación
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(Object.keys(STATUS_META) as RemediationStatus[]).map((st) => {
                const meta = STATUS_META[st];
                const isSelected = draft.status === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setDraft((p) => ({ ...p, status: st }))}
                    className={`py-2 px-2.5 rounded-lg border text-xs transition-colors cursor-pointer ${
                      isSelected
                        ? meta.activeClass
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 font-medium'
                    }`}
                  >
                    {meta.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Operational Checkboxes */}
          <div className="space-y-2.5">
            <label className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.isInactiveArea}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, isInactiveArea: e.target.checked }))
                }
                className="mt-0.5 w-4 h-4 accent-[#FF6B00] rounded cursor-pointer"
              />
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#0D2446]">
                  <PauseCircle className="w-4 h-4 text-[#FF6B00]" />
                  <span>El área se encuentra en inactividad</span>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Seleccione esta opción si la zona o frente de trabajo se encuentra sin
                  actividad al momento del hallazgo.
                </p>
              </div>
            </label>

            <div className="p-3.5 rounded-xl border border-slate-200 space-y-3">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.hasWorkOrder}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      hasWorkOrder: e.target.checked,
                      workOrder: e.target.checked
                        ? p.workOrder || { folio: '' }
                        : p.workOrder,
                    }))
                  }
                  className="mt-0.5 w-4 h-4 accent-[#FF6B00] rounded cursor-pointer"
                />
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#0D2446]">
                    <FileText className="w-4 h-4 text-[#FF6B00]" />
                    <span>Se generó una solicitud u Orden de trabajo</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Marque esta casilla si se generó una solicitud u orden de trabajo para
                    registrar su número y cargar el respaldo en PDF o imagen.
                  </p>
                </div>
              </label>

              {draft.hasWorkOrder && (
                <div className="pl-7 grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <input
                    type="text"
                    value={draft.workOrder?.folio || ''}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        workOrder: {
                          ...(p.workOrder || { folio: '' }),
                          folio: e.target.value,
                        },
                      }))
                    }
                    placeholder="Número de OT / Solicitud (ej. OT-2026-041)"
                    className="rounded-lg border border-slate-300 px-3 py-2 text-xs text-[#0D2446] focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
                  />

                  <div className="flex items-center gap-2">
                    <input
                      ref={otFileInputRef}
                      type="file"
                      accept=".pdf,application/pdf,image/*"
                      onChange={handleOtFileUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => otFileInputRef.current?.click()}
                      className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-[#0D2446] cursor-pointer truncate"
                    >
                      <Upload className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />
                      <span className="truncate">
                        {draft.workOrder?.fileName || 'Adjuntar respaldo OT'}
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Personnel Section */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-[#0D2446] uppercase tracking-wide">
              <Users className="w-4 h-4 text-[#FF6B00]" />
              <span>Personal en esta Observación (Inspector y Acompañamiento)</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0D2446] mb-1.5">
                Inspector Responsable del Hallazgo
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <select
                  value={
                    supervisors.some((s) => s.name === draft.inspectorName)
                      ? draft.inspectorName
                      : ''
                  }
                  onChange={(e) => {
                    if (e.target.value) {
                      setDraft((p) => ({ ...p, inspectorName: e.target.value }));
                    }
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#0D2446] focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
                >
                  <option value="">
                    -- Seleccionar Inspector del catálogo ({supervisors.length}) --
                  </option>
                  {supervisors.map((sup) => (
                    <option key={sup.id} value={sup.name}>
                      {sup.name} ({sup.role})
                    </option>
                  ))}
                </select>

                <input
                  type="text"
                  value={draft.inspectorName}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, inspectorName: e.target.value }))
                  }
                  placeholder="O escribir nombre de inspector..."
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#0D2446] focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
                />
              </div>
            </div>

            <div className="p-3 rounded-lg border border-slate-200 bg-white space-y-2">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.hasDoihAccompaniment}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      hasDoihAccompaniment: e.target.checked,
                    }))
                  }
                  className="mt-0.5 w-4 h-4 accent-[#FF6B00] rounded cursor-pointer"
                />
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#0D2446]">
                    <ShieldCheck className="w-4 h-4 text-[#FF6B00]" />
                    <span>Personal de Acompañamiento (DOIH)</span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Marque si esta observación fue verificada con acompañamiento DOIH o
                    supervisión.
                  </p>
                </div>
              </label>

              {draft.hasDoihAccompaniment && (
                <input
                  type="text"
                  value={draft.doihName || ''}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, doihName: e.target.value }))
                  }
                  placeholder="Nombre del personal DOIH / acompañante..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-[#0D2446] focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
                />
              )}
            </div>
          </div>

          {/* Evidence Photos Section */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-bold text-[#0D2446] uppercase tracking-wide tabular-nums">
                  Fotografías de Evidencia ({draft.photos.length})
                </h4>
                <p className="text-[11px] text-slate-500">
                  Toma fotos con la cámara en obra o sube imágenes de tu galería.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handlePhotoFiles}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FF6B00] hover:bg-[#e55f00] text-white text-xs font-semibold cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Tomar Foto (Cámara)</span>
                </button>

                <button
                  type="button"
                  onClick={openOnScreenCamera}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-orange-300 bg-orange-50 hover:bg-orange-100 text-[#C2410C] text-xs font-semibold cursor-pointer"
                >
                  <Video className="w-3.5 h-3.5" />
                  <span>Cámara en Pantalla</span>
                </button>

                <input
                  ref={galleryInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handlePhotoFiles}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0D2446] hover:bg-[#143563] text-white text-xs font-semibold cursor-pointer"
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  <span>Subir Galería</span>
                </button>
              </div>
            </div>

            {cameraError && (
              <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800">
                {cameraError}
              </div>
            )}

            {/* Live WebRTC Camera Box */}
            {cameraOpen && (
              <div className="rounded-xl border border-slate-300 bg-[#0D2446] p-3 space-y-3">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full max-h-64 rounded-lg object-cover bg-black"
                />
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="px-3 py-1.5 rounded-lg bg-white/10 text-white text-xs font-semibold cursor-pointer"
                  >
                    Cerrar Cámara
                  </button>
                  <button
                    type="button"
                    onClick={captureFromVideo}
                    className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#FF6B00] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Capturar Fotografía</span>
                  </button>
                </div>
              </div>
            )}

            {draft.photos.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-6 text-center space-y-3">
                <p className="text-xs font-semibold text-[#0D2446]">
                  No hay fotografías de evidencia aún
                </p>
                <p className="text-[11px] text-slate-500">
                  Toma una foto en el lugar con tu cámara o adjunta imágenes existentes.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#FF6B00] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Tomar Foto con Cámara</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => galleryInputRef.current?.click()}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0D2446] text-white text-xs font-semibold cursor-pointer"
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    <span>Subir de Galería</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {draft.photos.map((photo, idx) => (
                  <div
                    key={photo.id}
                    className="rounded-xl overflow-hidden border border-slate-200 bg-white flex flex-col shadow-xs"
                  >
                    <div className="relative bg-slate-100 h-40">
                      <img
                        src={photo.dataUrl}
                        alt={photo.name}
                        referrerPolicy="no-referrer"
                        onClick={() => setPreviewPhoto(photo)}
                        className="w-full h-full object-cover cursor-pointer"
                      />
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-[#0D2446]/85 text-white font-mono text-[10px] font-bold">
                        Foto {idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((p) => ({
                            ...p,
                            photos: p.photos.filter((x) => x.id !== photo.id),
                          }))
                        }
                        className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/70 text-white hover:bg-red-600 transition-colors cursor-pointer"
                        title="Quitar foto"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="p-2.5 bg-slate-50/80 border-t border-slate-200">
                      <label className="block text-[11px] font-semibold text-[#0D2446] mb-1">
                        Observación de la fotografía
                      </label>
                      <textarea
                        rows={2}
                        value={photo.observation || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          setDraft((p) => ({
                            ...p,
                            photos: p.photos.map((x) =>
                              x.id === photo.id ? { ...x, observation: val } : x
                            ),
                          }));
                        }}
                        placeholder="Ej. Detalle de fisura en muro eje B, vista frontal..."
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-[#0D2446] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#FF6B00] resize-none"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Audit Timestamps */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 space-y-1 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#FF6B00] font-semibold">
                Fecha y Hora de Creación:
              </span>
              <span className="font-mono font-semibold text-[#0D2446] tabular-nums">
                {new Date(draft.createdAt).toLocaleString('es-MX')}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500 font-medium">Última Modificación:</span>
              <span className="font-mono text-slate-500 italic tabular-nums">
                {draft.updatedAt
                  ? new Date(draft.updatedAt).toLocaleString('es-MX')
                  : 'Sin modificaciones aún (registro original)'}
              </span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
          {!isNew ? (
            <button
              type="button"
              onClick={() => onDelete(draft.id)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Eliminar Hallazgo</span>
            </button>
          ) : (
            <span className="font-mono text-[11px] text-slate-400 tabular-nums">
              Pin en plano: {draft.x.toFixed(1)}%, {draft.y.toFixed(1)}%
            </span>
          )}

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                stopCamera();
                onClose();
              }}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-200 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-[#FF6B00] hover:bg-[#e55f00] text-white text-xs font-semibold shadow-xs cursor-pointer"
            >
              Guardar Observación
            </button>
          </div>
        </div>
      </form>

      {/* Photo Lightbox */}
      {previewPhoto && (
        <div
          onClick={() => setPreviewPhoto(null)}
          className="fixed inset-0 z-[60] bg-black/85 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl max-h-[90vh] flex flex-col items-center gap-3"
          >
            <img
              src={previewPhoto.dataUrl}
              alt={previewPhoto.name}
              referrerPolicy="no-referrer"
              className="max-w-full max-h-[78vh] rounded-xl object-contain"
            />
            {previewPhoto.observation && (
              <div className="bg-[#0D2446] text-white px-4 py-2.5 rounded-xl text-xs max-w-2xl text-center border border-white/15">
                {previewPhoto.observation}
              </div>
            )}
            <button
              type="button"
              onClick={() => setPreviewPhoto(null)}
              className="absolute -top-3 -right-3 w-8 h-8 rounded-full bg-white text-[#0D2446] flex items-center justify-center shadow-md cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
