import { jsPDF } from 'jspdf';
import {
  ELEMENT_META,
  SEVERITY_META,
  STATUS_META,
} from '../data/defaultUnits';
import {
  Finding,
  FunctionalUnit,
  InspectionDatabase,
  UnitLevel,
} from '../types';

export function exportDatabaseAsJson(db: InspectionDatabase): void {
  const json = JSON.stringify(db, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const dateStr = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `respaldo-inspeccion-obra-${dateStr}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function escapeCsvCell(value: string | number | boolean | undefined): string {
  const str = String(value ?? '');
  if (str.includes('"') || str.includes(',') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportFindingsAsCsv(db: InspectionDatabase): void {
  const unitMap = new Map(db.units.map((u) => [u.id, u]));
  const levelMap = new Map<string, UnitLevel>();
  db.units.forEach((u) => u.levels.forEach((l) => levelMap.set(l.id, l)));

  const headers = [
    'Código',
    'Pin #',
    'Unidad Funcional',
    'Código Unidad',
    'Nivel',
    'Elemento',
    'Referencia / Ejes',
    'Descripción',
    'Severidad',
    'Estado Subsanación',
    'Área Inactiva',
    'Orden de Trabajo',
    'Folio OT',
    'Inspector Responsable',
    'Acompañamiento DOIH',
    'Nombre DOIH',
    'Coord X (%)',
    'Coord Y (%)',
    'Fotos',
    'Observaciones de Fotos',
    'Fecha Creación',
  ];

  const rows = db.findings.map((f) => {
    const unit = unitMap.get(f.unitId);
    const level = levelMap.get(f.levelId);
    const photoObs = f.photos
      .map((p, idx) =>
        p.observation?.trim() ? `Foto ${idx + 1}: ${p.observation.trim()}` : null
      )
      .filter(Boolean)
      .join(' | ');

    return [
      f.code,
      f.pinNumber,
      unit?.name || f.unitId,
      unit?.code || '',
      level?.name || f.levelId,
      ELEMENT_META[f.elementType].shortLabel,
      f.structuralRef,
      f.description,
      SEVERITY_META[f.severity].label,
      STATUS_META[f.status].label,
      f.isInactiveArea ? 'Sí' : 'No',
      f.hasWorkOrder ? 'Sí' : 'No',
      f.workOrder?.folio || '',
      f.inspectorName,
      f.hasDoihAccompaniment ? 'Sí' : 'No',
      f.doihName || '',
      f.x.toFixed(1),
      f.y.toFixed(1),
      f.photos.length,
      photoObs,
      new Date(f.createdAt).toLocaleString('es-MX'),
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  const csvContent = '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const dateStr = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `hallazgos-inspeccion-obra-${dateStr}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

async function renderAnnotatedPlanSnapshot(
  planDataUrl: string,
  findings: Finding[],
  rotation: 0 | 90 | 180 | 270 = 0
): Promise<{ dataUrl: string; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const rotated = rotation === 90 || rotation === 270;
      const w = rotated ? img.naturalHeight : img.naturalWidth;
      const h = rotated ? img.naturalWidth : img.naturalHeight;

      const maxDim = 1500;
      const scale = Math.min(1, maxDim / Math.max(w, h));
      const outW = Math.round(w * scale);
      const outH = Math.round(h * scale);

      const canvas = document.createElement('canvas');
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('No canvas context'));
        return;
      }

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, outW, outH);

      ctx.save();
      ctx.translate(outW / 2, outH / 2);
      ctx.rotate((rotation * Math.PI) / 180);
      const drawW = rotated ? outH : outW;
      const drawH = rotated ? outW : outH;
      ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();

      // Draw numbered pins on top
      findings.forEach((f) => {
        const px = (f.x / 100) * outW;
        const py = (f.y / 100) * outH;
        const color = ELEMENT_META[f.elementType].colorHex;
        const radius = Math.max(13, Math.round(outW * 0.014));

        ctx.save();
        ctx.beginPath();
        ctx.arc(px, py, radius + 3, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();

        ctx.beginPath();
        ctx.arc(px, py, radius, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = `bold ${Math.round(radius * 0.95)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(f.pinNumber), px, py + 1);
        ctx.restore();
      });

      resolve({
        dataUrl: canvas.toDataURL('image/jpeg', 0.88),
        width: outW,
        height: outH,
      });
    };
    img.onerror = () => reject(new Error('Failed loading plan image'));
    img.src = planDataUrl;
  });
}

export async function generateLevelPdfReport(
  unit: FunctionalUnit,
  level: UnitLevel,
  findings: Finding[]
): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  await appendLevelSectionToPdf(doc, unit, level, findings, true);
  const safeName = `${unit.code}-${level.name}`.replace(/[^a-zA-Z0-9_-]+/g, '_');
  doc.save(`Reporte_${safeName}.pdf`);
}

export async function generateFullProjectPdfReport(
  db: InspectionDatabase
): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  // Cover Header
  doc.setFillColor(13, 36, 70);
  doc.rect(0, 0, 210, 42, 'F');
  doc.setFillColor(255, 107, 0);
  doc.rect(0, 42, 210, 2.5, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('REPORTE GENERAL DE INSPECCIÓN TÉCNICA EN OBRA', 14, 18);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`6 Unidades Funcionales Autónomas · Generado: ${new Date().toLocaleString('es-MX')}`, 14, 27);
  doc.text(`Total de hallazgos registrados: ${db.findings.length}`, 14, 34);

  // Summary Table
  let y = 55;
  doc.setTextColor(13, 36, 70);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Resumen por Unidad Funcional Autónoma', 14, y);
  y += 7;

  doc.setFillColor(241, 245, 249);
  doc.rect(14, y, 182, 8, 'F');
  doc.setFontSize(9);
  doc.text('Código', 17, y + 5.5);
  doc.text('Unidad Funcional', 36, y + 5.5);
  doc.text('Niveles', 105, y + 5.5);
  doc.text('Hallazgos', 128, y + 5.5);
  doc.text('Críticos', 155, y + 5.5);
  doc.text('Resueltos', 176, y + 5.5);
  y += 10;

  doc.setFont('helvetica', 'normal');
  db.units.forEach((u) => {
    const unitFindings = db.findings.filter((f) => f.unitId === u.id);
    const criticalCount = unitFindings.filter((f) => f.severity === 'critico').length;
    const resolvedCount = unitFindings.filter((f) => f.status === 'resuelto').length;

    doc.setTextColor(15, 23, 42);
    doc.text(u.code, 17, y + 4);
    doc.text(u.name, 36, y + 4);
    doc.text(String(u.levels.length), 108, y + 4);
    doc.text(String(unitFindings.length), 132, y + 4);
    doc.text(String(criticalCount), 159, y + 4);
    doc.text(String(resolvedCount), 182, y + 4);

    doc.setDrawColor(226, 232, 240);
    doc.line(14, y + 7, 196, y + 7);
    y += 9;
  });

  // Render each level that has either a plan or findings
  for (const unit of db.units) {
    for (const level of unit.levels) {
      const levelFindings = db.findings.filter(
        (f) => f.unitId === unit.id && f.levelId === level.id
      );
      if (level.plan || levelFindings.length > 0) {
        doc.addPage();
        await appendLevelSectionToPdf(doc, unit, level, levelFindings, true);
      }
    }
  }

  const dateStr = new Date().toISOString().slice(0, 10);
  doc.save(`Reporte_General_Inspeccion_${dateStr}.pdf`);
}

async function appendLevelSectionToPdf(
  doc: jsPDF,
  unit: FunctionalUnit,
  level: UnitLevel,
  findings: Finding[],
  isFreshPage: boolean
): Promise<void> {
  if (!isFreshPage) doc.addPage();

  // Header strip
  doc.setFillColor(13, 36, 70);
  doc.rect(0, 0, 210, 26, 'F');
  doc.setFillColor(255, 107, 0);
  doc.rect(0, 26, 210, 1.5, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text(`${unit.name} (${unit.code}) · ${level.name}`, 12, 11);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(
    `${level.cota} · Fecha: ${level.inspectionDate} ${level.inspectionTime} · Hallazgos: ${findings.length}`,
    12,
    19
  );

  let y = 34;

  // Plan snapshot
  if (level.plan?.dataUrl) {
    try {
      const snap = await renderAnnotatedPlanSnapshot(
        level.plan.dataUrl,
        findings,
        level.plan.rotation
      );
      const maxW = 186;
      const maxH = 105;
      const ratio = Math.min(maxW / snap.width, maxH / snap.height);
      const drawW = snap.width * ratio;
      const drawH = snap.height * ratio;
      const xOffset = 12 + (maxW - drawW) / 2;

      doc.setDrawColor(203, 213, 225);
      doc.rect(12, y, maxW, drawH + 2);
      doc.addImage(snap.dataUrl, 'JPEG', xOffset, y + 1, drawW, drawH);
      y += drawH + 10;
    } catch {
      // skip image on failure
    }
  } else {
    doc.setTextColor(100, 116, 139);
    doc.setFontSize(9);
    doc.text('Sin plano cargado en este nivel.', 12, y + 5);
    y += 12;
  }

  // Findings list
  doc.setTextColor(13, 36, 70);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text(`Listado de Hallazgos y Observaciones (${findings.length})`, 12, y);
  y += 6;

  if (findings.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text('No se registraron hallazgos en este nivel.', 12, y + 4);
    return;
  }

  const sorted = [...findings].sort((a, b) => a.pinNumber - b.pinNumber);

  for (const f of sorted) {
    if (y > 245) {
      doc.addPage();
      y = 16;
    }

    const elemLabel = ELEMENT_META[f.elementType].label;
    const sevLabel = SEVERITY_META[f.severity].label;
    const statusLabel = STATUS_META[f.status].label;

    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.rect(12, y, 186, 8, 'FD');

    doc.setTextColor(13, 36, 70);
    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'bold');
    doc.text(
      `#${f.pinNumber} · ${f.code} · ${elemLabel} · Severidad: ${sevLabel} · Estado: ${statusLabel}`,
      15,
      y + 5.3
    );
    y += 11;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(51, 65, 85);

    if (f.structuralRef) {
      doc.text(`Referencia / Ejes: ${f.structuralRef}`, 15, y);
      y += 4.5;
    }

    const descLines = doc.splitTextToSize(
      `Observación: ${f.description || 'Sin descripción.'}`,
      180
    );
    doc.text(descLines, 15, y);
    y += descLines.length * 4.2 + 1;

    const metaParts: string[] = [];
    if (f.inspectorName) metaParts.push(`Inspector: ${f.inspectorName}`);
    if (f.hasDoihAccompaniment) {
      metaParts.push(`DOIH: ${f.doihName || 'Sí'}`);
    }
    if (f.hasWorkOrder && f.workOrder?.folio) {
      metaParts.push(`OT: ${f.workOrder.folio}`);
    }
    if (f.isInactiveArea) metaParts.push('Área en inactividad');

    if (metaParts.length > 0) {
      doc.setTextColor(100, 116, 139);
      doc.text(metaParts.join(' · '), 15, y);
      y += 5;
    }

    // Evidence Photos (2 per row with individual observation captions)
    if (f.photos.length > 0) {
      const cardW = 88;
      const imgH = 48;
      const gap = 6;

      for (let i = 0; i < f.photos.length; i += 2) {
        const pair = f.photos.slice(i, i + 2);

        const captionBlocks = pair.map((p, offset) => {
          const idx = i + offset + 1;
          const obsText = p.observation?.trim()
            ? `Foto ${idx}: ${p.observation.trim()}`
            : `Foto ${idx}: Sin observación adicional.`;
          return doc.splitTextToSize(obsText, cardW - 4) as string[];
        });

        const maxCaptionLines = Math.max(
          ...captionBlocks.map((lines) => lines.length),
          1
        );
        const captionH = maxCaptionLines * 3.8 + 4;
        const rowH = imgH + captionH;

        if (y + rowH > 282) {
          doc.addPage();
          y = 16;
        }

        pair.forEach((photo, offset) => {
          const px = 15 + offset * (cardW + gap);
          const lines = captionBlocks[offset];

          doc.setFillColor(248, 250, 252);
          doc.setDrawColor(203, 213, 225);
          doc.rect(px, y, cardW, rowH, 'FD');

          try {
            doc.addImage(photo.dataUrl, 'JPEG', px + 1, y + 1, cardW - 2, imgH - 2);
          } catch {
            // ignore invalid image
          }

          doc.setFont('helvetica', 'normal');
          doc.setFontSize(7.8);
          doc.setTextColor(30, 41, 59);
          doc.text(lines, px + 2, y + imgH + 3.5);
        });

        y += rowH + 4;
      }
      y += 2;
    } else {
      y += 3;
    }
  }
}
