import { isIOS, isStandalone } from "./pwa.ts";

/** Datos estructurados de una frase o cita literaria para compartir. */
export interface ShareableQuote {
  /** Texto limpio de la frase o pasaje literario. */
  text: string;
  /** Nombre del autor (opcional). */
  author?: string | null;
  /** Título del libro u obra (opcional). */
  bookTitle?: string | null;
  /** Número de página (opcional). */
  page?: number | null;
  /** URL de portada del libro (opcional). */
  coverUrl?: string | null;
  /** ID de la cita en el Banco de Citas, para generar enlace profundo `/citas/:id`. */
  quoteId?: number | null;
  /** ID del libro y subrayado, para generar enlace profundo `/leer/:bookId?subrayado=:id`. */
  bookId?: number | null;
  highlightId?: number | null;
  /** Ruta relativa alternativa dentro de Pliego (p. ej. `/oraculo`). */
  deepLinkPath?: string | null;
  /** Etiqueta contextual discreta (p. ej. "Cita del día", "Subrayado"). */
  contextLabel?: string | null;
}

export type NativeShareOutcome =
  | { outcome: "shared"; mode: "file" | "text" }
  | { outcome: "cancelled" }
  | { outcome: "unsupported"; reason: string }
  | { outcome: "failed"; reason: string };

export type DownloadOutcome =
  | { outcome: "downloaded" }
  | { outcome: "shared_to_save" }
  | { outcome: "cancelled" }
  | { outcome: "ios_manual_save" }
  | { outcome: "failed"; reason: string };

/** Limpia comillas exteriores redundantes para evitar duplicarlas (“«...»”). */
export function cleanQuoteText(raw: string): string {
  let t = (raw ?? "").trim();
  const pairs: Array<[string, string]> = [
    ["«", "»"],
    ["“", "”"],
    ['"', '"'],
  ];
  for (const [open, close] of pairs) {
    if (t.length >= 2 && t.startsWith(open) && t.endsWith(close)) {
      t = t.slice(open.length, t.length - close.length).trim();
    }
  }
  return t;
}

/** Formatea una cita como texto plano editorial listo para copiar o compartir. */
export function formatShareQuoteText(quote: ShareableQuote): string {
  const body = cleanQuoteText(quote.text);
  const attributionParts: string[] = [];
  if (quote.author?.trim()) attributionParts.push(quote.author.trim());
  if (quote.bookTitle?.trim()) attributionParts.push(quote.bookTitle.trim());
  if (quote.page != null && Number.isFinite(quote.page)) {
    attributionParts.push(`pág. ${quote.page}`);
  }

  if (attributionParts.length === 0) {
    return `«${body}»`;
  }
  return `«${body}»\n— ${attributionParts.join(", ")}`;
}

/**
 * Construye una URL profunda verificable hacia la frase cuando existe un origen HTTP(S) válido.
 * Devuelve `null` si el entorno no tiene una URL compartible válida.
 */
export function buildQuoteDeepLink(quote: ShareableQuote, explicitOrigin?: string): string | null {
  const origin =
    explicitOrigin ?? (typeof window !== "undefined" ? window.location.origin : "");
  if (!origin) return null;

  let base: URL;
  try {
    base = new URL(origin);
  } catch {
    return null;
  }

  if (base.protocol !== "https:" && base.protocol !== "http:") {
    return null;
  }

  let relativePath: string | null = null;
  if (quote.quoteId != null && Number.isFinite(quote.quoteId) && quote.quoteId > 0) {
    relativePath = `/citas/${quote.quoteId}`;
  } else if (quote.bookId != null && Number.isFinite(quote.bookId) && quote.bookId > 0) {
    relativePath =
      quote.highlightId != null && Number.isFinite(quote.highlightId)
        ? `/leer/${quote.bookId}?subrayado=${quote.highlightId}`
        : `/leer/${quote.bookId}`;
  } else if (quote.deepLinkPath && quote.deepLinkPath.startsWith("/")) {
    relativePath = quote.deepLinkPath;
  }

  if (!relativePath) return null;

  try {
    return new URL(relativePath, base.origin).toString();
  } catch {
    return null;
  }
}

/** Comprueba si el contexto actual cumple los requisitos de seguridad de Web Share API (HTTPS o localhost). */
export function isSecureShareContext(
  win: { isSecureContext?: boolean; navigator?: Navigator } | undefined = typeof window !== "undefined"
    ? window
    : undefined
): boolean {
  if (!win || win.isSecureContext === false) return false;
  return typeof win.navigator?.share === "function";
}

/**
 * Verifica de forma estricta si el navegador soporta compartir un archivo PNG mediante Web Share API Level 2.
 * Nota crítica: en iOS/WebKit y navegadores de escritorio NO se debe asumir `true` cuando `navigator.canShare` no existe.
 */
export function canShareImageFile(
  file: File,
  win: { isSecureContext?: boolean; navigator?: Navigator } | undefined = typeof window !== "undefined"
    ? window
    : undefined
): boolean {
  if (!isSecureShareContext(win)) return false;
  const nav = win?.navigator;
  if (!nav || typeof nav.canShare !== "function") return false;
  try {
    return nav.canShare({ files: [file] });
  } catch {
    return false;
  }
}

/** Verifica si el dispositivo permite abrir la hoja nativa para compartir texto o enlace. */
export function canShareTextPayload(
  payload: { title?: string; text?: string; url?: string },
  win: { isSecureContext?: boolean; navigator?: Navigator } | undefined = typeof window !== "undefined"
    ? window
    : undefined
): boolean {
  if (!isSecureShareContext(win)) return false;
  if (!payload.title && !payload.text && !payload.url) return false;
  const nav = win?.navigator;
  if (!nav) return false;
  if (typeof nav.canShare === "function") {
    try {
      return nav.canShare(payload);
    } catch {
      return false;
    }
  }
  return true;
}

/** Detecta si un error de Web Share API corresponde a cancelación voluntaria del usuario. */
export function isShareAbortError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const name = (err as { name?: string }).name ?? "";
  const msg = ((err as { message?: string }).message ?? "").toLowerCase();
  return (
    name === "AbortError" ||
    msg.includes("share canceled") ||
    msg.includes("share cancelled") ||
    msg.includes("user canceled") ||
    msg.includes("user cancelled")
  );
}

let shareInFlight = false;

/**
 * Comparte un archivo PNG pre-generado invocando `navigator.share({ files })`
 * de forma SINCRÓNICA respecto al gesto táctil del usuario (requisito estricto de WebKit en iOS).
 */
export async function nativeShareFile(file: File): Promise<NativeShareOutcome> {
  if (!isSecureShareContext()) {
    return {
      outcome: "unsupported",
      reason: "Este navegador no ofrece la hoja nativa para compartir.",
    };
  }
  if (!canShareImageFile(file)) {
    return {
      outcome: "unsupported",
      reason: "Este dispositivo no permite adjuntar imágenes directamente en la hoja para compartir.",
    };
  }
  if (shareInFlight) {
    return {
      outcome: "failed",
      reason: "Ya hay un menú para compartir abierto en el dispositivo.",
    };
  }

  shareInFlight = true;
  try {
    // IMPORTANTE para iOS Safari y PWA standalone:
    // Llamamos a navigator.share({ files: [file] }) sin ningún `await` previo y sin mezclar `url`,
    // ya que mezclar `files` + `url` en iOS hace que algunas apps ignoren la imagen.
    await navigator.share({ files: [file] });
    return { outcome: "shared", mode: "file" };
  } catch (err) {
    if (isShareAbortError(err)) {
      return { outcome: "cancelled" };
    }
    const name = (err as { name?: string })?.name ?? "";
    if (name === "InvalidStateError") {
      return {
        outcome: "failed",
        reason: "Cierra primero la hoja de compartir anterior del sistema e inténtalo de nuevo.",
      };
    }
    if (name === "NotAllowedError") {
      return {
        outcome: "failed",
        reason: "El sistema bloqueó la apertura del menú. Pulsa el botón directamente o guarda la imagen PNG.",
      };
    }
    return {
      outcome: "failed",
      reason: "No se pudo completar el envío desde el menú del sistema.",
    };
  } finally {
    shareInFlight = false;
  }
}

/** Comparte texto y/o enlace mediante la hoja nativa del sistema operativo. */
export async function nativeShareText(payload: {
  title?: string;
  text?: string;
  url?: string;
}): Promise<NativeShareOutcome> {
  if (!canShareTextPayload(payload)) {
    return {
      outcome: "unsupported",
      reason: "La hoja nativa para compartir no está disponible en este navegador.",
    };
  }
  if (shareInFlight) {
    return {
      outcome: "failed",
      reason: "Ya hay un menú para compartir abierto en el dispositivo.",
    };
  }

  shareInFlight = true;
  try {
    await navigator.share(payload);
    return { outcome: "shared", mode: "text" };
  } catch (err) {
    if (isShareAbortError(err)) {
      return { outcome: "cancelled" };
    }
    return {
      outcome: "failed",
      reason: "No se pudo abrir la hoja para compartir texto.",
    };
  } finally {
    shareInFlight = false;
  }
}

/**
 * Guarda/descarga una imagen PNG de forma segura en cualquier plataforma.
 * En iOS modo standalone (PWA instalada), evita abrir `blob:` en la misma ventana
 * (lo que dejaría al usuario sin barra de retorno) utilizando la hoja nativa de iOS
 * («Guardar imagen» / «Guardar en Archivos») o guiando al guardado táctil directo.
 */
export async function savePngFileSafe(file: File, objectUrl: string): Promise<DownloadOutcome> {
  if (typeof document === "undefined") {
    return { outcome: "failed", reason: "Entorno sin soporte de descarga." };
  }

  // Caso crítico: PWA instalada en pantalla de inicio de iPhone/iPad.
  if (isIOS() && isStandalone()) {
    if (canShareImageFile(file)) {
      const res = await nativeShareFile(file);
      if (res.outcome === "shared") return { outcome: "shared_to_save" };
      if (res.outcome === "cancelled") return { outcome: "cancelled" };
    }
    return { outcome: "ios_manual_save" };
  }

  try {
    const a = document.createElement("a");
    a.href = objectUrl;
    a.download = file.name;
    a.rel = "noopener";
    if (isIOS()) {
      // En Safari iOS en pestaña normal, abrir en pestaña auxiliar evita reemplazar el estado actual.
      a.target = "_blank";
    }
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    window.setTimeout(() => a.remove(), 150);
    return { outcome: "downloaded" };
  } catch {
    return {
      outcome: "failed",
      reason: "No se pudo iniciar la descarga de la imagen.",
    };
  }
}

/**
 * Copia texto al portapapeles verificando que la operación realmente tuvo éxito.
 * Nunca devuelve `true` si el navegador rechazó la escritura.
 */
export async function copyTextVerified(text: string): Promise<boolean> {
  if (!text) return false;

  if (
    typeof navigator !== "undefined" &&
    typeof window !== "undefined" &&
    window.isSecureContext !== false &&
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === "function"
  ) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Continuamos al fallback clásico si Clipboard API falló por permisos/WebKit.
    }
  }

  if (typeof document === "undefined") return false;
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-9999px";
    ta.style.left = "-9999px";
    ta.style.fontSize = "16px"; // Evita zoom en iOS
    ta.style.opacity = "0";
    document.body.appendChild(ta);

    ta.focus({ preventScroll: true });
    ta.select();
    ta.setSelectionRange(0, text.length);

    const ok = document.execCommand("copy");
    ta.remove();
    return ok === true;
  } catch {
    return false;
  }
}

/** Convierte un Blob/File en Data URL (`data:image/png;base64,...`) para soporte óptimo de long-press en iOS. */
export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("No se pudo leer la imagen generada."));
    };
    reader.onerror = () => reject(new Error("Error al preparar vista previa de la imagen."));
    reader.readAsDataURL(blob);
  });
}
