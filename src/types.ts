export type ElementType = 'pared' | 'cielo' | 'suelo' | 'equipo';

export type SeverityLevel = 'leve' | 'medio' | 'critico';

export type RemediationStatus =
  | 'sin_programacion'
  | 'pendiente'
  | 'en_proceso'
  | 'resuelto';

export interface EvidencePhoto {
  id: string;
  dataUrl: string;
  name: string;
  capturedAt: string;
  observation?: string;
}

export interface WorkOrderAttachment {
  folio: string;
  fileName?: string;
  fileDataUrl?: string;
  fileType?: string;
}

export interface Finding {
  id: string;
  pinNumber: number;
  code: string;
  unitId: string;
  levelId: string;
  /** Normalized horizontal coordinate in percent (0-100) relative to the plan image */
  x: number;
  /** Normalized vertical coordinate in percent (0-100) relative to the plan image */
  y: number;
  elementType: ElementType;
  structuralRef: string;
  description: string;
  severity: SeverityLevel;
  status: RemediationStatus;
  isInactiveArea: boolean;
  hasWorkOrder: boolean;
  workOrder?: WorkOrderAttachment;
  inspectorName: string;
  hasDoihAccompaniment: boolean;
  doihName?: string;
  photos: EvidencePhoto[];
  createdAt: string;
  updatedAt?: string;
}

export interface PlanAsset {
  id: string;
  fileName: string;
  fileType: 'pdf' | 'image';
  /** Rendered image data URL of the active sheet/image */
  dataUrl: string;
  /** Uncropped image data URL saved before first crop so users can restore or re-crop */
  originalDataUrl?: string;
  originalWidth?: number;
  originalHeight?: number;
  /** Original PDF data URL when uploaded as PDF so users can switch pages */
  pdfOriginalDataUrl?: string;
  pdfPageCount?: number;
  pdfCurrentPage?: number;
  rotation: 0 | 90 | 180 | 270;
  width: number;
  height: number;
  uploadedAt: string;
}

export interface UnitLevel {
  id: string;
  name: string;
  cota: string;
  description: string;
  inspectionDate: string;
  inspectionTime: string;
  plan?: PlanAsset;
}

export type UnitIconKey =
  | 'tower1'
  | 'tower2'
  | 'buildingA'
  | 'buildingB'
  | 'buildingC'
  | 'basement';

export interface FunctionalUnit {
  id: string;
  code: string;
  name: string;
  subtitle: string;
  iconKey: UnitIconKey;
  levels: UnitLevel[];
}

export interface Supervisor {
  id: string;
  name: string;
  role: string;
  company: string;
  phone?: string;
}

export interface InspectionDatabase {
  version: number;
  projectName: string;
  units: FunctionalUnit[];
  findings: Finding[];
  supervisors: Supervisor[];
  lastUpdatedAt: string;
}

export type ActiveView = 'home' | 'unit' | 'supervisors' | 'reports';
