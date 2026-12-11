import {
  ElementType,
  FunctionalUnit,
  InspectionDatabase,
  RemediationStatus,
  SeverityLevel,
  Supervisor,
} from '../types';

export const ELEMENT_META: Record<
  ElementType,
  {
    label: string;
    shortLabel: string;
    subtitle: string;
    colorHex: string;
    badgeBg: string;
    badgeText: string;
    dotBg: string;
  }
> = {
  pared: {
    label: 'PARED',
    shortLabel: 'Pared',
    subtitle: 'Muro o tabique',
    colorHex: '#1D4ED8',
    badgeBg: 'bg-blue-50 border-blue-200',
    badgeText: 'text-blue-800',
    dotBg: 'bg-blue-600',
  },
  cielo: {
    label: 'CIELO',
    shortLabel: 'Cielo',
    subtitle: 'Cielo o losa',
    colorHex: '#FF6B00',
    badgeBg: 'bg-orange-50 border-orange-200',
    badgeText: 'text-orange-800',
    dotBg: 'bg-[#FF6B00]',
  },
  suelo: {
    label: 'SUELO',
    shortLabel: 'Suelo',
    subtitle: 'Piso o pavimento',
    colorHex: '#059669',
    badgeBg: 'bg-emerald-50 border-emerald-200',
    badgeText: 'text-emerald-800',
    dotBg: 'bg-emerald-600',
  },
  equipo: {
    label: 'EQUIPO',
    shortLabel: 'Equipo',
    subtitle: 'Tablero o equipo',
    colorHex: '#D97706',
    badgeBg: 'bg-amber-50 border-amber-200',
    badgeText: 'text-amber-800',
    dotBg: 'bg-amber-600',
  },
};

export const SEVERITY_META: Record<
  SeverityLevel,
  {
    label: string;
    description: string;
    activeClass: string;
    calloutClass: string;
    badgeClass: string;
    hex: string;
  }
> = {
  leve: {
    label: 'Leve',
    description:
      'Leve: Observaciones estéticas o menores que no comprometen la operación, seguridad estructural ni indicadores de desempeño.',
    activeClass: 'border-emerald-600 bg-emerald-50 text-emerald-800 font-semibold',
    calloutClass: 'border-emerald-200 bg-emerald-50/70 text-emerald-900',
    badgeClass: 'bg-emerald-100 text-emerald-800',
    hex: '#059669',
  },
  medio: {
    label: 'Medio',
    description:
      'Medio: Aquellos que impactan negativamente los indicadores de desempeño o generan consecuencias económicas para las partes, pero permiten continuar desempeñando los servicios; sin embargo, si no son atendidas pueden poner en riesgo a los usuarios o a las instalaciones.',
    activeClass: 'border-[#FF6B00] bg-orange-50 text-[#C2410C] font-semibold',
    calloutClass: 'border-orange-200 bg-orange-50/70 text-[#9A3412]',
    badgeClass: 'bg-orange-100 text-[#C2410C]',
    hex: '#FF6B00',
  },
  critico: {
    label: 'Crítico',
    description:
      'Crítico: Hallazgos graves que comprometen la seguridad de los usuarios, integridad de instalaciones o continuidad operativa y requieren intervención inmediata.',
    activeClass: 'border-red-600 bg-red-50 text-red-800 font-semibold',
    calloutClass: 'border-red-200 bg-red-50/70 text-red-900',
    badgeClass: 'bg-red-100 text-red-800',
    hex: '#DC2626',
  },
};

export const STATUS_META: Record<
  RemediationStatus,
  {
    label: string;
    activeClass: string;
    badgeClass: string;
  }
> = {
  sin_programacion: {
    label: 'Sin Programación',
    activeClass: 'border-slate-500 bg-slate-100 text-slate-800 font-semibold',
    badgeClass: 'bg-slate-100 text-slate-700',
  },
  pendiente: {
    label: 'Pendiente',
    activeClass: 'border-rose-500 bg-rose-50 text-rose-700 font-semibold',
    badgeClass: 'bg-rose-100 text-rose-800',
  },
  en_proceso: {
    label: 'En Proceso',
    activeClass: 'border-amber-500 bg-amber-50 text-amber-800 font-semibold',
    badgeClass: 'bg-amber-100 text-amber-800',
  },
  resuelto: {
    label: 'Resuelto',
    activeClass: 'border-emerald-600 bg-emerald-50 text-emerald-800 font-semibold',
    badgeClass: 'bg-emerald-100 text-emerald-800',
  },
};

const todayDate = (): string => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const currentTime = (): string => {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
};

export function createDefaultUnits(): FunctionalUnit[] {
  const date = todayDate();
  const time = currentTime();

  return [
    {
      id: 'torre-1',
      code: 'T-01',
      name: 'Torre 1',
      subtitle: 'Oficinas administrativas, locales comerciales y helipuerto',
      iconKey: 'tower1',
      levels: [
        {
          id: 't1-n1',
          name: 'Nivel 1 - Planta Baja',
          cota: 'Cota +0.00m',
          description: 'Lobby principal, control de accesos y locales',
          inspectionDate: date,
          inspectionTime: time,
        },
        {
          id: 't1-n2',
          name: 'Nivel 2 - Piso Tipo',
          cota: 'Cota +4.50m',
          description: 'Plantas de oficinas administrativas y núcleos',
          inspectionDate: date,
          inspectionTime: time,
        },
        {
          id: 't1-n3',
          name: 'Nivel 3 - Piso Técnico',
          cota: 'Cota +18.00m',
          description: 'Cuartos de HVAC, tableros generales y sistemas',
          inspectionDate: date,
          inspectionTime: time,
        },
        {
          id: 't1-n4',
          name: 'Nivel 4 - Helipuerto',
          cota: 'Cota +24.50m',
          description: 'Cubierta técnica, señalización y plataforma',
          inspectionDate: date,
          inspectionTime: time,
        },
      ],
    },
    {
      id: 'torre-2',
      code: 'T-02',
      name: 'Torre 2',
      subtitle: 'Oficinas administrativas, locales comerciales y azotea',
      iconKey: 'tower2',
      levels: [
        {
          id: 't2-n1',
          name: 'Nivel 1 - Planta Baja',
          cota: 'Cota +0.00m',
          description: 'Acceso norte, recepción y locales comerciales',
          inspectionDate: date,
          inspectionTime: time,
        },
        {
          id: 't2-n2',
          name: 'Nivel 2 - Piso Tipo',
          cota: 'Cota +4.50m',
          description: 'Áreas operativas, pasillos y sanitarios',
          inspectionDate: date,
          inspectionTime: time,
        },
        {
          id: 't2-n3',
          name: 'Nivel 3 - Azotea',
          cota: 'Cota +16.00m',
          description: 'Equipos de climatización y CCTV perimetral',
          inspectionDate: date,
          inspectionTime: time,
        },
      ],
    },
    {
      id: 'cuerpo-bajo-a',
      code: 'CB-A',
      name: 'Cuerpo Bajo A',
      subtitle: 'Oficinas de SAR y locales comerciales',
      iconKey: 'buildingA',
      levels: [
        {
          id: 'cba-n1',
          name: 'Nivel 1 - Planta Baja',
          cota: 'Cota +0.00m',
          description: 'Hall de Acceso, Oficinas y Sala Técnica',
          inspectionDate: date,
          inspectionTime: time,
        },
        {
          id: 'cba-n2',
          name: 'Nivel 2 - Mezanina',
          cota: 'Cota +4.20m',
          description: 'Oficinas administrativas y archivo técnico',
          inspectionDate: date,
          inspectionTime: time,
        },
        {
          id: 'cba-n3',
          name: 'Nivel 3 - Terraza',
          cota: 'Cota +8.40m',
          description: 'Cubierta ligera, ductos y equipos exteriores',
          inspectionDate: date,
          inspectionTime: time,
        },
      ],
    },
    {
      id: 'cuerpo-bajo-b',
      code: 'CB-B',
      name: 'Cuerpo Bajo B',
      subtitle: 'Oficinas administrativas y locales comerciales',
      iconKey: 'buildingB',
      levels: [
        {
          id: 'cbb-n1',
          name: 'Nivel 1 - Planta Baja',
          cota: 'Cota +0.00m',
          description: 'Área comercial, circulaciones y subtablero',
          inspectionDate: date,
          inspectionTime: time,
        },
        {
          id: 'cbb-n2',
          name: 'Nivel 2 - Planta Alta',
          cota: 'Cota +4.20m',
          description: 'Oficinas, salas de juntas y cuarto IDF',
          inspectionDate: date,
          inspectionTime: time,
        },
      ],
    },
    {
      id: 'cuerpo-bajo-c',
      code: 'CB-C',
      name: 'Cuerpo Bajo C',
      subtitle: 'Oficinas administrativas y locales comerciales',
      iconKey: 'buildingC',
      levels: [
        {
          id: 'cbc-n1',
          name: 'Nivel 1 - Planta Baja',
          cota: 'Cota +0.00m',
          description: 'Módulo de atención, pasillos y área técnica',
          inspectionDate: date,
          inspectionTime: time,
        },
        {
          id: 'cbc-n2',
          name: 'Nivel 2 - Planta Alta',
          cota: 'Cota +4.20m',
          description: 'Oficinas operativas y azotea técnica',
          inspectionDate: date,
          inspectionTime: time,
        },
      ],
    },
    {
      id: 'sotanos',
      code: 'SOT',
      name: 'Sótanos',
      subtitle: 'Estacionamientos, cisternas y cuartos técnicos',
      iconKey: 'basement',
      levels: [
        {
          id: 'sot-n1',
          name: 'Sótano 1',
          cota: 'Cota -3.50m',
          description: 'Estacionamiento nivel -1 y rampas de acceso',
          inspectionDate: date,
          inspectionTime: time,
        },
        {
          id: 'sot-n2',
          name: 'Sótano 2',
          cota: 'Cota -7.00m',
          description: 'Estacionamiento nivel -2 y núcleos de elevadores',
          inspectionDate: date,
          inspectionTime: time,
        },
        {
          id: 'sot-n3',
          name: 'Sótano 3',
          cota: 'Cota -10.50m',
          description: 'Estacionamiento nivel -3 y extracción mecánica',
          inspectionDate: date,
          inspectionTime: time,
        },
        {
          id: 'sot-n4',
          name: 'Cuarto de Bombas / Cisternas',
          cota: 'Cota -12.00m',
          description: 'Sistema hidroneumático, PCI y cisternas',
          inspectionDate: date,
          inspectionTime: time,
        },
        {
          id: 'sot-n5',
          name: 'Subestación Eléctrica',
          cota: 'Cota -12.00m',
          description: 'Transformadores, tableros principales y planta',
          inspectionDate: date,
          inspectionTime: time,
        },
      ],
    },
  ];
}

export function createDefaultSupervisors(): Supervisor[] {
  return [
    {
      id: 'sup-1',
      name: 'Ing. Carlos Mendoza',
      role: 'Supervisor de Obra Civil',
      company: 'OP Supervisión',
      phone: '',
    },
    {
      id: 'sup-2',
      name: 'Arq. Laura Hernández',
      role: 'Inspector de Calidad / DOIH',
      company: 'DOIH Acompañamiento',
      phone: '',
    },
  ];
}

export function createDefaultDatabase(): InspectionDatabase {
  return {
    version: 1,
    projectName: 'Complejo Funcional — Inspección Técnica en Obra',
    units: createDefaultUnits(),
    findings: [],
    supervisors: createDefaultSupervisors(),
    lastUpdatedAt: new Date().toISOString(),
  };
}
