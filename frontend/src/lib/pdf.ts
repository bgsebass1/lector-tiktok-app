/**
 * Extracción de texto de un PDF en el navegador (sin subir el archivo al servidor).
 * Usamos pdfjs-dist con su worker servido por Vite (?url).
 */
import * as pdfjsLib from "pdfjs-dist";
// Vite resuelve esto a la URL del worker empaquetado.
import PdfWorker from "pdfjs-dist/build/pdf.worker.min.mjs?url";

pdfjsLib.GlobalWorkerOptions.workerSrc = PdfWorker;

/** Máximo de páginas a leer, para no colgar la app con PDFs enormes. */
const MAX_PAGES = 60;

/**
 * Devuelve el texto plano de un PDF. Lanza un Error legible si falla.
 */
export async function extractPdfText(file: File): Promise<string> {
  const data = new Uint8Array(await file.arrayBuffer());
  let pdf;
  try {
    pdf = await pdfjsLib.getDocument({ data }).promise;
  } catch {
    throw new Error("No se pudo leer el PDF (¿está dañado o protegido?).");
  }

  const pages = Math.min(pdf.numPages, MAX_PAGES);
  const chunks: string[] = [];
  for (let i = 1; i <= pages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const line = content.items
      .map((it) => ("str" in it ? it.str : ""))
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
    if (line) chunks.push(line);
  }

  const text = chunks.join("\n").trim();
  if (!text) {
    throw new Error("El PDF no tiene texto seleccionable (¿es un escaneo/imagen?).");
  }
  return text;
}
