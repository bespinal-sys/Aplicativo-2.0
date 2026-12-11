import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface RenderedPdfPage {
  dataUrl: string;
  width: number;
  height: number;
  pageCount: number;
  currentPage: number;
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] || '';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function renderPdfPageFromDataUrl(
  pdfDataUrl: string,
  pageNumber = 1
): Promise<RenderedPdfPage> {
  const data = dataUrlToUint8Array(pdfDataUrl);
  const loadingTask = pdfjsLib.getDocument({ data });
  const pdf = await loadingTask.promise;
  const safePage = Math.min(Math.max(1, pageNumber), pdf.numPages);
  const page = await pdf.getPage(safePage);

  // Target crisp high resolution (~2000px max dimension) for architectural drawings
  const baseViewport = page.getViewport({ scale: 1 });
  const maxDim = Math.max(baseViewport.width, baseViewport.height);
  const targetScale = Math.min(3.2, Math.max(1.5, 2200 / maxDim));
  const viewport = page.getViewport({ scale: targetScale });

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(viewport.width);
  canvas.height = Math.round(viewport.height);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('No se pudo inicializar el lienzo 2D para renderizar el plano PDF.');
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  await page.render({
    canvasContext: ctx,
    viewport,
    canvas,
  }).promise;

  const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
  return {
    dataUrl,
    width: canvas.width,
    height: canvas.height,
    pageCount: pdf.numPages,
    currentPage: safePage,
  };
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error || new Error('Error al leer archivo'));
    reader.readAsDataURL(file);
  });
}

export function loadImageDimensions(
  dataUrl: string
): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () =>
      resolve({
        width: img.naturalWidth || 1600,
        height: img.naturalHeight || 1100,
      });
    img.onerror = () => reject(new Error('No se pudo cargar la imagen del plano.'));
    img.src = dataUrl;
  });
}

export async function compressEvidenceImage(
  dataUrl: string,
  maxWidth = 1400,
  quality = 0.82
): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const ratio = img.width > maxWidth ? maxWidth / img.width : 1;
      const w = Math.round(img.width * ratio);
      const h = Math.round(img.height * ratio);
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

/**
 * Generates a crisp architectural sample floorplan PNG data URL
 * so users can test pinning right away or replace it with their own PDF/image.
 */
export function generateSampleBlueprintDataUrl(
  unitName: string,
  levelName: string,
  cota: string
): { dataUrl: string; width: number; height: number } {
  const width = 1600;
  const height = 1050;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // White paper background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  // Fine architectural grid
  ctx.strokeStyle = '#F1F5F9';
  ctx.lineWidth = 1;
  for (let x = 40; x < width - 40; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 40);
    ctx.lineTo(x, height - 40);
    ctx.stroke();
  }
  for (let y = 40; y < height - 40; y += 40) {
    ctx.beginPath();
    ctx.moveTo(40, y);
    ctx.lineTo(width - 40, y);
    ctx.stroke();
  }

  // Outer blueprint border
  ctx.strokeStyle = '#0D2446';
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 36, width - 72, height - 72);

  // Structural Axis Grid (A-F, 1-4)
  const cols = [160, 420, 680, 940, 1200, 1420];
  const colLabels = ['A', 'B', 'C', 'D', 'E', 'F'];
  const rows = [140, 380, 620, 840];
  const rowLabels = ['1', '2', '3', '4'];

  ctx.setLineDash([8, 6]);
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 1.2;
  cols.forEach((x, idx) => {
    ctx.beginPath();
    ctx.moveTo(x, 85);
    ctx.lineTo(x, 880);
    ctx.stroke();

    // Axis bubble
    ctx.setLineDash([]);
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(x, 72, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.stroke();
    ctx.fillStyle = '#0D2446';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(colLabels[idx], x, 72);
    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = '#94A3B8';
  });

  rows.forEach((y, idx) => {
    ctx.beginPath();
    ctx.moveTo(100, y);
    ctx.lineTo(1470, y);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(82, y, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.stroke();
    ctx.fillStyle = '#0D2446';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(rowLabels[idx], 82, y);
    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = '#94A3B8';
  });
  ctx.setLineDash([]);

  // Structural Walls & Rooms
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 6;
  ctx.strokeRect(160, 140, 1260, 700);

  // Interior walls
  ctx.lineWidth = 4;
  ctx.beginPath();
  // Vertical partitions
  ctx.moveTo(420, 140);
  ctx.lineTo(420, 380);
  ctx.moveTo(680, 140);
  ctx.lineTo(680, 480);
  ctx.moveTo(940, 140);
  ctx.lineTo(940, 380);
  ctx.moveTo(1200, 140);
  ctx.lineTo(1200, 620);

  // Horizontal corridor
  ctx.moveTo(160, 380);
  ctx.lineTo(540, 380);
  ctx.moveTo(620, 380);
  ctx.lineTo(1200, 380);

  ctx.moveTo(160, 520);
  ctx.lineTo(480, 520);
  ctx.moveTo(580, 520);
  ctx.lineTo(1060, 520);
  ctx.moveTo(1140, 520);
  ctx.lineTo(1420, 520);

  // Bottom rooms
  ctx.moveTo(420, 520);
  ctx.lineTo(420, 840);
  ctx.moveTo(940, 520);
  ctx.lineTo(940, 840);
  ctx.stroke();

  // Columns at grid intersections
  ctx.fillStyle = '#0D2446';
  cols.forEach((x) => {
    rows.forEach((y) => {
      ctx.fillRect(x - 8, y - 8, 16, 16);
    });
  });

  // Room labels
  const rooms = [
    { x: 290, y: 260, label: 'SALA TÉCNICA / TABLEROS' },
    { x: 550, y: 260, label: 'OFICINA OPERATIVA 01' },
    { x: 810, y: 260, label: 'OFICINA OPERATIVA 02' },
    { x: 1070, y: 260, label: 'CUARTO IDF / VOZ Y DATOS' },
    { x: 1310, y: 330, label: 'NÚCLEO DE ELEVADORES' },
    { x: 750, y: 450, label: 'PASILLO DE DISTRIBUCIÓN PRINCIPAL' },
    { x: 290, y: 680, label: 'VESTÍBULO / CONTROL ACCESO' },
    { x: 680, y: 680, label: 'ÁREA COMERCIAL / ATENCIÓN' },
    { x: 1180, y: 680, label: 'SERVICIOS SANITARIOS / MEP' },
  ];
  ctx.fillStyle = '#475569';
  ctx.font = '600 13px sans-serif';
  ctx.textAlign = 'center';
  rooms.forEach((r) => {
    ctx.fillText(r.label, r.x, r.y);
  });

  // Title Block (Pie de Plano)
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(1040, 885, 510, 115);
  ctx.strokeStyle = '#0D2446';
  ctx.lineWidth = 2;
  ctx.strokeRect(1040, 885, 510, 115);

  ctx.fillStyle = '#0D2446';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`PLANO REFERENCIAL · ${unitName.toUpperCase()}`, 1060, 918);
  ctx.fillStyle = '#475569';
  ctx.font = '500 13px sans-serif';
  ctx.fillText(`${levelName} (${cota})`, 1060, 946);
  ctx.fillStyle = '#FF6B00';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('SUBE TU PLANO PDF O IMAGEN REAL PARA REEMPLAZAR ESTA PLANTILLA', 1060, 978);

  return {
    dataUrl: canvas.toDataURL('image/png'),
    width,
    height,
  };
}
