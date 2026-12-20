import { cleanQuoteText, type ShareableQuote } from "./shareEngine.ts";

/** Los cuatro estilos editoriales disponibles para personalizar la tarjeta. */
export type QuoteCardStyle = "clasico" | "oscuro" | "editorial" | "minimalista";

/** Formatos de exportación de alta resolución para redes y mensajería. */
export type QuoteCardFormat = "retrato" | "historia";

export interface QuoteStyleDefinition {
  id: QuoteCardStyle;
  label: string;
  description: string;
  /** Colores para la muestra interactiva en el selector de estilo. */
  swatchBg: string;
  swatchText: string;
  swatchAccent: string;
  swatchBorder: string;
}

export const QUOTE_STYLES: readonly QuoteStyleDefinition[] = [
  {
    id: "clasico",
    label: "Clásico",
    description: "Papel crema y serif de edición impresa",
    swatchBg: "#F3EBDD",
    swatchText: "#231C14",
    swatchAccent: "#A67C37",
    swatchBorder: "#D9C9AE",
  },
  {
    id: "oscuro",
    label: "Oscuro",
    description: "Carbón profundo con luz cálida de lectura",
    swatchBg: "#111113",
    swatchText: "#F5F0E1",
    swatchAccent: "#D4AF37",
    swatchBorder: "#2E2C28",
  },
  {
    id: "editorial",
    label: "Editorial",
    description: "Estética de revista literaria contemporánea",
    swatchBg: "#EFECE6",
    swatchText: "#161514",
    swatchAccent: "#9E3B2B",
    swatchBorder: "#D5CFC4",
  },
  {
    id: "minimalista",
    label: "Minimalista",
    description: "Composición pura centrada en la palabra",
    swatchBg: "#FAF9F6",
    swatchText: "#1A1918",
    swatchAccent: "#7A756D",
    swatchBorder: "#E5E2DC",
  },
] as const;

export const QUOTE_FORMATS: ReadonlyArray<{
  id: QuoteCardFormat;
  label: string;
  shortLabel: string;
  width: number;
  height: number;
  aspectClass: string;
}> = [
  {
    id: "retrato",
    label: "Tarjeta · 4:5",
    shortLabel: "4:5",
    width: 1080,
    height: 1350,
    aspectClass: "aspect-[4/5]",
  },
  {
    id: "historia",
    label: "Vertical · 9:16",
    shortLabel: "9:16",
    width: 1080,
    height: 1920,
    aspectClass: "aspect-[9/16]",
  },
];

export function getFormatDimensions(format: QuoteCardFormat): { width: number; height: number } {
  return format === "historia" ? { width: 1080, height: 1920 } : { width: 1080, height: 1350 };
}

export type TextMeasureFn = (text: string, fontSize: number) => number;

export interface ComputedQuoteLayout {
  lines: string[];
  /** Índices de línea después de los cuales hay salto de párrafo explícito. */
  paragraphBreaksAfter: Set<number>;
  fontSize: number;
  lineHeight: number;
  paragraphGap: number;
  totalTextHeight: number;
  maxWidth: number;
}

/**
 * Envuelve párrafos y palabras largas respetando el ancho máximo disponible
 * sin recortar ni omitir ningún carácter.
 */
export function wrapQuoteParagraphs(
  rawText: string,
  fontSize: number,
  maxWidth: number,
  measure: TextMeasureFn
): { lines: string[]; paragraphBreaksAfter: Set<number> } {
  const cleaned = cleanQuoteText(rawText);
  const paragraphs = cleaned
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (paragraphs.length === 0) {
    return { lines: [""], paragraphBreaksAfter: new Set() };
  }

  const lines: string[] = [];
  const paragraphBreaksAfter = new Set<number>();

  paragraphs.forEach((paragraph, pIdx) => {
    const words = paragraph.split(/\s+/).filter(Boolean);
    let current = "";

    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (measure(candidate, fontSize) <= maxWidth) {
        current = candidate;
        continue;
      }

      if (current) {
        lines.push(current);
        current = "";
      }

      // Si una palabra aislada supera todo el ancho (p. ej. URL o término compuesto largo),
      // la partimos limpiamente con guion suave sin perder caracteres.
      if (measure(word, fontSize) > maxWidth) {
        let chunk = "";
        for (const ch of word) {
          const testChunk = chunk ? `${chunk}${ch}` : ch;
          if (measure(`${testChunk}-`, fontSize) > maxWidth && chunk.length > 0) {
            lines.push(`${chunk}-`);
            chunk = ch;
          } else {
            chunk = testChunk;
          }
        }
        current = chunk;
      } else {
        current = word;
      }
    }

    if (current) {
      lines.push(current);
    }

    if (pIdx < paragraphs.length - 1 && lines.length > 0) {
      paragraphBreaksAfter.add(lines.length - 1);
    }
  });

  return { lines, paragraphBreaksAfter };
}

/**
 * Calcula automáticamente el tamaño tipográfico, interlineado y distribución
 * para que cualquier frase (desde un aforismo de 4 palabras hasta un pasaje extenso)
 * se renderice completa, equilibrada y sin recortes.
 */
export function computeQuoteLayout(params: {
  text: string;
  format: QuoteCardFormat;
  style: QuoteCardStyle;
  hasMetadata: boolean;
  measure?: TextMeasureFn;
}): ComputedQuoteLayout {
  const { text, format, style, hasMetadata } = params;
  const { width, height } = getFormatDimensions(format);

  // Márgenes amplios según estilo.
  const horizontalMargin =
    style === "minimalista" ? 136 : style === "editorial" ? 124 : 118;
  const maxWidth = width - horizontalMargin * 2 - (style === "editorial" ? 28 : 0);

  // Espacio vertical reservado para cabecera, atribución y pie editorial.
  const reservedVertical =
    (format === "historia" ? 500 : 390) + (hasMetadata ? 90 : 0);
  const availableHeight = Math.max(360, height - reservedVertical);

  // Estimador determinista de respaldo cuando se ejecuta en entornos sin Canvas (tests Node).
  const measure: TextMeasureFn =
    params.measure ??
    ((str: string, size: number) => {
      let units = 0;
      for (const ch of str) {
        if ("ilI.,:;'!|¡ ".includes(ch)) units += 0.28;
        else if ("mwMW—«»“”".includes(ch)) units += 0.74;
        else if (ch === ch.toUpperCase() && ch !== ch.toLowerCase()) units += 0.6;
        else units += 0.49;
      }
      return units * size;
    });

  const cleanLen = cleanQuoteText(text).length;
  const maxFont =
    format === "historia"
      ? cleanLen < 70
        ? 74
        : cleanLen < 150
          ? 64
          : 56
      : cleanLen < 70
        ? 66
        : cleanLen < 150
          ? 58
          : 50;
  const minFont = 18;

  for (let fontSize = maxFont; fontSize >= minFont; fontSize -= 2) {
    const lineMultiplier =
      fontSize >= 54 ? 1.32 : fontSize >= 40 ? 1.3 : fontSize >= 28 ? 1.27 : 1.23;
    const lineHeight = Math.round(fontSize * lineMultiplier);
    const paragraphGap = Math.round(fontSize * 0.52);

    const { lines, paragraphBreaksAfter } = wrapQuoteParagraphs(
      text,
      fontSize,
      maxWidth,
      measure
    );

    const totalTextHeight =
      lines.length * lineHeight + paragraphBreaksAfter.size * paragraphGap;

    if (totalTextHeight <= availableHeight || fontSize === minFont) {
      return {
        lines,
        paragraphBreaksAfter,
        fontSize,
        lineHeight,
        paragraphGap,
        totalTextHeight,
        maxWidth,
      };
    }
  }

  // Fallback inalcanzable por seguridad de tipos.
  const fallback = wrapQuoteParagraphs(text, minFont, maxWidth, measure);
  return {
    ...fallback,
    fontSize: minFont,
    lineHeight: Math.round(minFont * 1.22),
    paragraphGap: Math.round(minFont * 0.5),
    totalTextHeight: fallback.lines.length * Math.round(minFont * 1.22),
    maxWidth,
  };
}

/* ---------- Utilidades de dibujo en Canvas 2D ---------- */

async function ensureFontsReady(): Promise<void> {
  if (typeof document === "undefined" || !("fonts" in document)) return;
  try {
    await Promise.race([
      document.fonts.ready,
      new Promise<void>((resolve) => setTimeout(resolve, 650)),
    ]);
  } catch {
    /* continuar con serif del sistema si el navegador está sin red */
  }
}

async function loadCoverSafe(url?: string | null): Promise<HTMLImageElement | null> {
  if (!url || typeof Image === "undefined") return null;
  return new Promise((resolve) => {
    const img = new Image();
    const timer = setTimeout(() => resolve(null), 1800);
    const done = (res: HTMLImageElement | null) => {
      clearTimeout(timer);
      resolve(res);
    };
    img.crossOrigin = "anonymous";
    img.onload = () => done(img);
    img.onerror = () => done(null);
    img.src = url;
  });
}

/** Añade una textura de grano editorial sumamente sutil sin depender de imágenes externas. */
function drawSubtlePaperGrain(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  alpha: number,
  lightDots: boolean
): void {
  ctx.save();
  ctx.fillStyle = lightDots ? `rgba(255,255,255,${alpha})` : `rgba(30,22,14,${alpha})`;
  // Secuencia determinista rápida (LCG) para no bloquear el hilo principal en móviles.
  let seed = 1337;
  const count = 2400;
  for (let i = 0; i < count; i++) {
    seed = (seed * 16807) % 2147483647;
    const x = seed % width;
    seed = (seed * 16807) % 2147483647;
    const y = seed % height;
    const size = i % 3 === 0 ? 2 : 1.3;
    ctx.fillRect(x, y, size, size);
  }
  ctx.restore();
}

function truncateLineWithEllipsis(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth) {
    out = out.slice(0, -1).trimEnd();
  }
  return `${out}…`;
}

function quoteFontSpec(style: QuoteCardStyle, fontSize: number): string {
  switch (style) {
    case "clasico":
      return `500 ${fontSize}px "Cormorant Garamond", "Playfair Display", Georgia, serif`;
    case "oscuro":
      return `500 ${fontSize}px "Playfair Display", "Cormorant Garamond", Georgia, serif`;
    case "editorial":
      return `600 ${fontSize}px "Playfair Display", Georgia, serif`;
    case "minimalista":
      return `400 ${fontSize}px "Cormorant Garamond", Georgia, serif`;
  }
}

/**
 * Renderiza la tarjeta literaria en un `<canvas>` de alta resolución
 * (`1080×1350` o `1080×1920`) y devuelve tanto el `File` PNG listo para Web Share API
 * como el `Blob`.
 */
export async function renderQuoteCardToFile(
  quote: ShareableQuote,
  options: {
    style: QuoteCardStyle;
    format: QuoteCardFormat;
  }
): Promise<{ file: File; blob: Blob; width: number; height: number }> {
  await ensureFontsReady();

  const { style, format } = options;
  const { width, height } = getFormatDimensions(format);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("El navegador no pudo inicializar el lienzo de imagen.");
  }

  const author = quote.author?.trim() || "";
  const bookTitle = quote.bookTitle?.trim() || "";
  const pageText =
    quote.page != null && Number.isFinite(quote.page) ? `pág. ${quote.page}` : "";
  const hasMetadata = Boolean(author || bookTitle || pageText);

  // Medición real usando el contexto 2D con la tipografía del estilo elegido.
  const layout = computeQuoteLayout({
    text: quote.text,
    format,
    style,
    hasMetadata,
    measure: (str, size) => {
      ctx.font = quoteFontSpec(style, size);
      return ctx.measureText(str).width;
    },
  });

  // Solo cargamos la portada en el estilo Oscuro (cabecera tipo Apple Music) si está disponible.
  const coverImg = style === "oscuro" ? await loadCoverSafe(quote.coverUrl) : null;

  ctx.textBaseline = "top";

  if (style === "clasico") {
    drawClasicoCard(ctx, width, height, layout, { author, bookTitle, pageText });
  } else if (style === "oscuro") {
    drawOscuroCard(ctx, width, height, layout, {
      author,
      bookTitle,
      pageText,
      coverImg,
      contextLabel: quote.contextLabel,
    });
  } else if (style === "editorial") {
    drawEditorialCard(ctx, width, height, layout, {
      author,
      bookTitle,
      pageText,
      contextLabel: quote.contextLabel,
    });
  } else {
    drawMinimalistaCard(ctx, width, height, layout, { author, bookTitle, pageText });
  }

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/png")
  );
  if (!blob) {
    throw new Error("No fue posible exportar la tarjeta como PNG.");
  }

  const slug = (bookTitle || author || "cita")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 28);

  const filename = `pliego-${slug || "cita"}-${style}-${format === "historia" ? "9x16" : "4x5"}.png`;
  const file = new File([blob], filename, {
    type: "image/png",
    lastModified: Date.now(),
  });

  return { file, blob, width, height };
}

/* ---------- Renderizadores de los 4 estilos ---------- */

function drawQuoteLines(
  ctx: CanvasRenderingContext2D,
  layout: ComputedQuoteLayout,
  x: number,
  startY: number,
  align: CanvasTextAlign
): number {
  ctx.save();
  ctx.textAlign = align;
  let y = startY;
  layout.lines.forEach((line, idx) => {
    ctx.fillText(line, x, y);
    y += layout.lineHeight;
    if (layout.paragraphBreaksAfter.has(idx)) {
      y += layout.paragraphGap;
    }
  });
  ctx.restore();
  return y;
}

/** 1. CLÁSICO — Papel crema cálido, filete doble de edición impresa y serif literaria. */
function drawClasicoCard(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  layout: ComputedQuoteLayout,
  meta: { author: string; bookTitle: string; pageText: string }
) {
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, "#F7F1E3");
  grad.addColorStop(0.55, "#F1E8D4");
  grad.addColorStop(1, "#E8DCC3");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  drawSubtlePaperGrain(ctx, width, height, 0.03, false);

  // Marco editorial doble estilo libro impreso clásico.
  const outer = 52;
  const inner = 64;
  ctx.strokeStyle = "rgba(166, 124, 55, 0.42)";
  ctx.lineWidth = 2;
  ctx.strokeRect(outer, outer, width - outer * 2, height - outer * 2);

  ctx.strokeStyle = "rgba(166, 124, 55, 0.22)";
  ctx.lineWidth = 1;
  ctx.strokeRect(inner, inner, width - inner * 2, height - inner * 2);

  const leftX = 118;
  const metaHeight = (meta.author ? 44 : 0) + (meta.bookTitle || meta.pageText ? 40 : 0) + 42;
  const blockHeight = 74 + layout.totalTextHeight + (meta.author || meta.bookTitle || meta.pageText ? metaHeight : 0);
  const topY = Math.max(138, Math.round((height - blockHeight) / 2) - 16);

  // Comilla ornamental clásica.
  ctx.fillStyle = "#A67C37";
  ctx.font = `600 92px "Playfair Display", Georgia, serif`;
  ctx.fillText("“", leftX - 6, topY - 22);

  // Cuerpo de la frase.
  ctx.fillStyle = "#221B14";
  ctx.font = quoteFontSpec("clasico", layout.fontSize);
  let cursorY = drawQuoteLines(ctx, layout, leftX, topY + 62, "left");

  // Atribución literaria.
  if (meta.author || meta.bookTitle || meta.pageText) {
    cursorY += 40;
    ctx.fillStyle = "rgba(166, 124, 55, 0.55)";
    ctx.fillRect(leftX, cursorY, 72, 2);
    cursorY += 28;

    if (meta.author) {
      ctx.fillStyle = "#2C2319";
      ctx.font = `600 30px "Inter", system-ui, sans-serif`;
      ctx.fillText(
        truncateLineWithEllipsis(ctx, meta.author, layout.maxWidth),
        leftX,
        cursorY
      );
      cursorY += 42;
    }

    const sub = [meta.bookTitle, meta.pageText].filter(Boolean).join("  ·  ");
    if (sub) {
      ctx.fillStyle = "#6B5A45";
      ctx.font = `italic 500 31px "Cormorant Garamond", Georgia, serif`;
      ctx.fillText(
        truncateLineWithEllipsis(ctx, sub, layout.maxWidth),
        leftX,
        cursorY
      );
    }
  }

  // Colofón discreto de Pliego al pie.
  const footerY = height - 118;
  ctx.save();
  ctx.textAlign = "center";
  ctx.fillStyle = "#8C744B";
  ctx.font = `500 21px "Inter", system-ui, sans-serif`;
  ctx.fillText("P L I E G O", width / 2, footerY);
  ctx.restore();
}

/** 2. OSCURO — Carbón profundo inspirado en Apple Music Lyrics, con luz cálida y cabecera de obra. */
function drawOscuroCard(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  layout: ComputedQuoteLayout,
  meta: {
    author: string;
    bookTitle: string;
    pageText: string;
    coverImg: HTMLImageElement | null;
    contextLabel?: string | null;
  }
) {
  // Fondo carbón profundo.
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, "#131214");
  bg.addColorStop(0.5, "#0D0D0F");
  bg.addColorStop(1, "#09090A");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Halo atmosférico cálido sutil en esquina superior izquierda.
  const glow = ctx.createRadialGradient(width * 0.22, height * 0.16, 40, width * 0.22, height * 0.16, width * 0.85);
  glow.addColorStop(0, "rgba(212, 175, 55, 0.13)");
  glow.addColorStop(0.55, "rgba(145, 108, 44, 0.04)");
  glow.addColorStop(1, "rgba(10, 10, 10, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  drawSubtlePaperGrain(ctx, width, height, 0.025, true);

  // Contenedor interior sutil con esquinas redondeadas.
  const cardPad = 48;
  ctx.save();
  ctx.strokeStyle = "rgba(245, 240, 225, 0.09)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(cardPad, cardPad, width - cardPad * 2, height - cardPad * 2, 44);
  ctx.stroke();
  ctx.restore();

  const leftX = 118;
  const headerTop = formatTopForOscuro(height);

  // Cabecera inspirada en Apple Music: miniatura de obra + título y autor.
  const hasHeaderBook = Boolean(meta.bookTitle || meta.author);
  let contentStartY = headerTop;

  if (hasHeaderBook) {
    const thumbW = 76;
    const thumbH = 104;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(leftX, headerTop, thumbW, thumbH, 12);
    ctx.clip();
    if (meta.coverImg) {
      const scale = Math.max(thumbW / meta.coverImg.width, thumbH / meta.coverImg.height);
      const dw = meta.coverImg.width * scale;
      const dh = meta.coverImg.height * scale;
      ctx.drawImage(meta.coverImg, leftX + (thumbW - dw) / 2, headerTop + (thumbH - dh) / 2, dw, dh);
    } else {
      const emblemGrad = ctx.createLinearGradient(leftX, headerTop, leftX + thumbW, headerTop + thumbH);
      emblemGrad.addColorStop(0, "#25211B");
      emblemGrad.addColorStop(1, "#171512");
      ctx.fillStyle = emblemGrad;
      ctx.fillRect(leftX, headerTop, thumbW, thumbH);
      ctx.fillStyle = "#D4AF37";
      ctx.fillRect(leftX + 12, headerTop + 14, 3, thumbH - 28);
      ctx.font = `600 34px "Playfair Display", Georgia, serif`;
      const initial = (meta.bookTitle || meta.author || "P").charAt(0).toUpperCase();
      ctx.fillText(initial, leftX + 27, headerTop + 31);
    }
    ctx.restore();

    // Borde sutil sobre la miniatura.
    ctx.save();
    ctx.strokeStyle = "rgba(245, 240, 225, 0.16)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(leftX, headerTop, thumbW, thumbH, 12);
    ctx.stroke();
    ctx.restore();

    const metaX = leftX + thumbW + 26;
    const metaMaxW = width - leftX - metaX;
    const primaryTitle = meta.bookTitle || meta.author;
    const secondaryLine = meta.bookTitle
      ? [meta.author, meta.pageText].filter(Boolean).join(" · ")
      : meta.pageText;

    ctx.fillStyle = "#F5F0E1";
    ctx.font = `600 30px "Inter", system-ui, sans-serif`;
    ctx.fillText(
      truncateLineWithEllipsis(ctx, primaryTitle, metaMaxW),
      metaX,
      headerTop + (secondaryLine ? 18 : 34)
    );

    if (secondaryLine) {
      ctx.fillStyle = "#9E9A90";
      ctx.font = `400 25px "Inter", system-ui, sans-serif`;
      ctx.fillText(
        truncateLineWithEllipsis(ctx, secondaryLine, metaMaxW),
        metaX,
        headerTop + 58
      );
    }

    // Separador luminoso tenue.
    ctx.fillStyle = "rgba(245, 240, 225, 0.09)";
    ctx.fillRect(leftX, headerTop + thumbH + 34, layout.maxWidth, 1.5);
    contentStartY = headerTop + thumbH + 68;
  }

  // Centramos ópticamente la frase en el espacio central disponible.
  const footerTop = height - 134;
  const freeZone = footerTop - contentStartY;
  const quoteY = contentStartY + Math.max(8, Math.round((freeZone - layout.totalTextHeight) * 0.42));

  ctx.fillStyle = "#F5F0E1";
  ctx.font = quoteFontSpec("oscuro", layout.fontSize);
  drawQuoteLines(ctx, layout, leftX, quoteY, "left");

  // Pie con sello dorado discreto de Pliego.
  ctx.fillStyle = "#D4AF37";
  ctx.beginPath();
  ctx.arc(leftX + 8, footerTop + 14, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#D4AF37";
  ctx.font = `600 24px "Playfair Display", Georgia, serif`;
  ctx.fillText("Pliego", leftX + 24, footerTop);

  if (meta.contextLabel) {
    ctx.save();
    ctx.textAlign = "right";
    ctx.fillStyle = "#7D7A72";
    ctx.font = `400 22px "Inter", system-ui, sans-serif`;
    ctx.fillText(meta.contextLabel, width - leftX, footerTop + 3);
    ctx.restore();
  }
}

function formatTopForOscuro(height: number): number {
  return height > 1500 ? 136 : 112;
}

/** 3. EDITORIAL — Inspirado en una revista literaria contemporánea con acento carmín y rejilla tipográfica. */
function drawEditorialCard(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  layout: ComputedQuoteLayout,
  meta: {
    author: string;
    bookTitle: string;
    pageText: string;
    contextLabel?: string | null;
  }
) {
  ctx.fillStyle = "#EFECE6";
  ctx.fillRect(0, 0, width, height);
  drawSubtlePaperGrain(ctx, width, height, 0.025, false);

  const marginX = 124;
  const contentW = width - marginX * 2;
  const topBarY = height > 1500 ? 124 : 98;

  // Cabecera de revista literaria: filete grueso en tinta + acento carmín.
  ctx.fillStyle = "#161514";
  ctx.fillRect(marginX, topBarY, contentW, 5);
  ctx.fillStyle = "#9E3B2B";
  ctx.fillRect(marginX, topBarY, 132, 5);

  ctx.fillStyle = "#161514";
  ctx.font = `600 21px "Inter", system-ui, sans-serif`;
  ctx.fillText("PLIEGO  ·  EDICIÓN LITERARIA", marginX, topBarY + 22);

  ctx.save();
  ctx.textAlign = "right";
  ctx.fillStyle = "#706B63";
  ctx.font = `500 20px "JetBrains Mono", monospace`;
  ctx.fillText(
    (meta.contextLabel || "CITA").toUpperCase(),
    width - marginX,
    topBarY + 23
  );
  ctx.restore();

  // Zona central para la cita con barra lateral fina en acento literario.
  const headerBottom = topBarY + 76;
  const footerTop = height - (height > 1500 ? 250 : 215);
  const available = footerTop - headerBottom;
  const quoteY =
    headerBottom + Math.max(16, Math.round((available - layout.totalTextHeight) * 0.45));

  ctx.fillStyle = "#9E3B2B";
  ctx.fillRect(marginX, quoteY + 8, 4, Math.max(48, layout.totalTextHeight - 14));

  ctx.fillStyle = "#151413";
  ctx.font = quoteFontSpec("editorial", layout.fontSize);
  drawQuoteLines(ctx, layout, marginX + 28, quoteY, "left");

  // Rejilla editorial inferior (Autor / Obra).
  ctx.fillStyle = "rgba(22, 21, 20, 0.18)";
  ctx.fillRect(marginX, footerTop, contentW, 1.5);

  if (meta.author || meta.bookTitle || meta.pageText) {
    let metaY = footerTop + 26;
    if (meta.author) {
      ctx.fillStyle = "#9E3B2B";
      ctx.font = `600 21px "Inter", system-ui, sans-serif`;
      ctx.fillText("AUTOR", marginX, metaY);

      ctx.fillStyle = "#161514";
      ctx.font = `600 31px "Inter", system-ui, sans-serif`;
      ctx.fillText(
        truncateLineWithEllipsis(ctx, meta.author, contentW),
        marginX,
        metaY + 28
      );
      metaY += 76;
    }

    const obra = [meta.bookTitle, meta.pageText].filter(Boolean).join(" · ");
    if (obra) {
      ctx.fillStyle = "#59544D";
      ctx.font = `italic 500 30px "Cormorant Garamond", Georgia, serif`;
      ctx.fillText(truncateLineWithEllipsis(ctx, obra, contentW), marginX, metaY);
    }
  } else {
    ctx.fillStyle = "#6E6960";
    ctx.font = `italic 500 28px "Cormorant Garamond", Georgia, serif`;
    ctx.fillText("Archivo personal de lectura · Pliego", marginX, footerTop + 30);
  }
}

/** 4. MINIMALISTA — Lienzo blanco hueso puro, aire amplio y la frase centrada con serenidad. */
function drawMinimalistaCard(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  layout: ComputedQuoteLayout,
  meta: { author: string; bookTitle: string; pageText: string }
) {
  ctx.fillStyle = "#FAF9F6";
  ctx.fillRect(0, 0, width, height);

  const centerX = width / 2;
  const attributionLines: string[] = [];
  if (meta.author) attributionLines.push(meta.author);
  const workLine = [meta.bookTitle, meta.pageText].filter(Boolean).join(", ");
  if (workLine) attributionLines.push(workLine);

  const attrHeight = attributionLines.length > 0 ? 54 + attributionLines.length * 38 : 0;
  const totalBlock = layout.totalTextHeight + attrHeight;
  const startY = Math.max(130, Math.round((height - totalBlock) / 2) - 14);

  ctx.fillStyle = "#181716";
  ctx.font = quoteFontSpec("minimalista", layout.fontSize);
  let cursorY = drawQuoteLines(ctx, layout, centerX, startY, "center");

  if (attributionLines.length > 0) {
    cursorY += 44;
    ctx.save();
    ctx.textAlign = "center";

    // Punto ornamental minimalista.
    ctx.fillStyle = "#B5B0A6";
    ctx.beginPath();
    ctx.arc(centerX, cursorY - 18, 3, 0, Math.PI * 2);
    ctx.fill();

    attributionLines.forEach((line, idx) => {
      if (idx === 0 && meta.author) {
        ctx.fillStyle = "#2E2C29";
        ctx.font = `500 27px "Inter", system-ui, sans-serif`;
      } else {
        ctx.fillStyle = "#78736B";
        ctx.font = `italic 400 28px "Cormorant Garamond", Georgia, serif`;
      }
      ctx.fillText(truncateLineWithEllipsis(ctx, line, layout.maxWidth), centerX, cursorY);
      cursorY += 38;
    });
    ctx.restore();
  }

  // Firma sumamente discreta al pie.
  ctx.save();
  ctx.textAlign = "center";
  ctx.fillStyle = "#ACA79E";
  ctx.font = `400 22px "Cormorant Garamond", Georgia, serif`;
  ctx.fillText("Pliego", centerX, height - 104);
  ctx.restore();
}
