import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  QUOTE_FORMATS,
  QUOTE_STYLES,
  renderQuoteCardToFile,
  type QuoteCardFormat,
  type QuoteCardStyle,
} from "../lib/quoteCard";
import {
  blobToDataUrl,
  buildQuoteDeepLink,
  canShareImageFile,
  canShareTextPayload,
  cleanQuoteText,
  copyTextVerified,
  formatShareQuoteText,
  nativeShareFile,
  nativeShareText,
  savePngFileSafe,
  type ShareableQuote,
} from "../lib/shareEngine";
import { useBodyScrollLock } from "../lib/navigation";
import { isIOS } from "../lib/pwa";

const PREFS_KEY = "pliego.quoteSharePrefs.v1";

interface StoredPrefs {
  style: QuoteCardStyle;
  format: QuoteCardFormat;
}

function readPrefs(): StoredPrefs {
  if (typeof localStorage === "undefined") {
    return { style: "oscuro", format: "retrato" };
  }
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return { style: "oscuro", format: "retrato" };
    const parsed = JSON.parse(raw) as Partial<StoredPrefs>;
    const validStyle = QUOTE_STYLES.some((s) => s.id === parsed.style)
      ? (parsed.style as QuoteCardStyle)
      : "oscuro";
    const validFormat = QUOTE_FORMATS.some((f) => f.id === parsed.format)
      ? (parsed.format as QuoteCardFormat)
      : "retrato";
    return { style: validStyle, format: validFormat };
  } catch {
    return { style: "oscuro", format: "retrato" };
  }
}

function writePrefs(prefs: StoredPrefs): void {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    /* localStorage restringido */
  }
}

/** Halo atmosférico muy tenue detrás de la tarjeta según el estilo elegido. */
const AMBIENT_GLOW: Record<QuoteCardStyle, string> = {
  clasico: "radial-gradient(circle at 50% 34%, rgba(214, 184, 130, 0.20), transparent 66%)",
  oscuro: "radial-gradient(circle at 50% 34%, rgba(212, 175, 55, 0.16), transparent 66%)",
  editorial: "radial-gradient(circle at 50% 34%, rgba(180, 96, 76, 0.16), transparent 66%)",
  minimalista: "radial-gradient(circle at 50% 34%, rgba(245, 242, 234, 0.14), transparent 66%)",
};

interface RenderedAsset {
  key: string;
  file: File;
  objectUrl: string;
  dataUrl: string;
  width: number;
  height: number;
}

export interface QuoteShareSheetProps {
  quote: ShareableQuote | null;
  onClose: () => void;
}

/**
 * Estudio visual para compartir frases y citas literarias en Pliego.
 * Inspirado en la experiencia de letras de Apple Music, con identidad editorial propia.
 */
export default function QuoteShareSheet({ quote, onClose }: QuoteShareSheetProps) {
  const open = Boolean(quote);
  useBodyScrollLock(open);

  const [style, setStyle] = useState<QuoteCardStyle>(() => readPrefs().style);
  const [format, setFormat] = useState<QuoteCardFormat>(() => readPrefs().format);
  const [asset, setAsset] = useState<RenderedAsset | null>(null);
  const [rendering, setRendering] = useState(false);
  const [renderError, setRenderError] = useState("");

  const [feedback, setFeedback] = useState<{
    kind: "ok" | "info" | "error";
    text: string;
  } | null>(null);
  const [copiedKind, setCopiedKind] = useState<"quote" | "link" | null>(null);
  const [manualCopyText, setManualCopyText] = useState<string | null>(null);

  // Referencia para detectar gestos swipe izquierda/derecha al cambiar estilos sobre la tarjeta.
  const touchStartX = useRef<number | null>(null);

  // Guardar preferencias cuando el usuario cambia estilo o proporción.
  useEffect(() => {
    writePrefs({ style, format });
  }, [style, format]);

  // Limpiar mensajes transitorios cada vez que se abre con una cita distinta o se cierra.
  useEffect(() => {
    setFeedback(null);
    setCopiedKind(null);
    setManualCopyText(null);
    setRenderError("");
  }, [quote, style, format]);

  // Cerrar con tecla Escape.
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const plainText = useMemo(
    () => (quote ? formatShareQuoteText(quote) : ""),
    [quote]
  );

  const deepLink = useMemo(
    () => (quote ? buildQuoteDeepLink(quote) : null),
    [quote]
  );

  // Pre-generar la tarjeta PNG cada vez que cambia cita, estilo o formato.
  // Tener el `File` listo ANTES del toque garantiza preservar la activación directa del usuario en iOS WebKit.
  useEffect(() => {
    if (!quote) {
      setAsset(null);
      return;
    }

    let cancelled = false;
    let createdObjectUrl = "";
    const renderKey = `${cleanQuoteText(quote.text)}::${quote.author ?? ""}::${quote.bookTitle ?? ""}::${quote.page ?? ""}::${style}::${format}`;

    setRendering(true);
    setRenderError("");

    renderQuoteCardToFile(quote, { style, format })
      .then(async ({ file, blob, width, height }) => {
        const dataUrl = await blobToDataUrl(blob);
        if (cancelled) return;
        createdObjectUrl = URL.createObjectURL(file);
        setAsset({
          key: renderKey,
          file,
          objectUrl: createdObjectUrl,
          dataUrl,
          width,
          height,
        });
      })
      .catch(() => {
        if (!cancelled) {
          setRenderError(
            "No se pudo renderizar la imagen en este navegador. Aún puedes copiar o compartir la frase."
          );
        }
      })
      .finally(() => {
        if (!cancelled) setRendering(false);
      });

    return () => {
      cancelled = true;
      if (createdObjectUrl) {
        URL.revokeObjectURL(createdObjectUrl);
      }
    };
  }, [quote, style, format]);

  const canShareImage = useMemo(
    () => (asset ? canShareImageFile(asset.file) : false),
    [asset]
  );

  const canShareText = useMemo(
    () =>
      quote
        ? canShareTextPayload({
            text: plainText,
            ...(deepLink ? { url: deepLink } : {}),
          })
        : false,
    [quote, plainText, deepLink]
  );

  const ios = isIOS();

  const cycleStyle = useCallback(
    (delta: 1 | -1) => {
      const idx = QUOTE_STYLES.findIndex((s) => s.id === style);
      const next = (idx + delta + QUOTE_STYLES.length) % QUOTE_STYLES.length;
      setStyle(QUOTE_STYLES[next].id);
    },
    [style]
  );

  /** Acción principal: compartir mediante hoja nativa de iOS/Android cuando soporta imagen. */
  async function handleNativeShareImage() {
    if (!asset) return;
    setFeedback(null);
    setManualCopyText(null);

    const res = await nativeShareFile(asset.file);
    if (res.outcome === "shared") {
      setFeedback({ kind: "ok", text: "Tarjeta enviada a la hoja para compartir." });
    } else if (res.outcome === "cancelled") {
      // Cancelación voluntaria: sin mensajes falsos ni errores.
      setFeedback(null);
    } else {
      setFeedback({
        kind: "error",
        text: `${res.reason} Puedes guardar el PNG o mantener pulsada la tarjeta.`,
      });
    }
  }

  /** Compartir texto/enlace por hoja nativa del sistema operativo. */
  async function handleNativeShareText() {
    if (!quote) return;
    setFeedback(null);
    const payload = deepLink
      ? { text: plainText, url: deepLink }
      : { text: plainText };
    const res = await nativeShareText(payload);
    if (res.outcome === "shared") {
      setFeedback({ kind: "ok", text: "Frase compartida." });
    } else if (res.outcome === "failed" || res.outcome === "unsupported") {
      setFeedback({ kind: "error", text: res.reason });
    }
  }

  /** Guardar como archivo PNG de alta resolución (1080x1350 o 1080x1920). */
  async function handleSavePng() {
    if (!asset) return;
    setFeedback(null);
    const res = await savePngFileSafe(asset.file, asset.objectUrl);
    if (res.outcome === "downloaded") {
      setFeedback({
        kind: "ok",
        text: `Imagen PNG guardada (${asset.width} × ${asset.height} px).`,
      });
    } else if (res.outcome === "shared_to_save") {
      setFeedback({
        kind: "ok",
        text: "Menú completado. Elige «Guardar imagen» para conservarla en Fotos.",
      });
    } else if (res.outcome === "ios_manual_save") {
      setFeedback({
        kind: "info",
        text: "Mantén pulsada la tarjeta de arriba y toca «Guardar en Fotos».",
      });
    } else if (res.outcome === "failed") {
      setFeedback({ kind: "error", text: res.reason });
    }
  }

  /** Copiar texto formateado de la frase. */
  async function handleCopyQuote() {
    if (!plainText) return;
    setManualCopyText(null);
    const ok = await copyTextVerified(plainText);
    if (ok) {
      setCopiedKind("quote");
      setFeedback({ kind: "ok", text: "Frase copiada al portapapeles." });
      window.setTimeout(() => setCopiedKind((c) => (c === "quote" ? null : c)), 2200);
    } else {
      setManualCopyText(plainText);
      setFeedback({
        kind: "info",
        text: "No se pudo acceder al portapapeles automáticamente. Copia el texto debajo.",
      });
    }
  }

  /** Copiar enlace profundo verificable a la frase. */
  async function handleCopyLink() {
    if (!deepLink) return;
    setManualCopyText(null);
    const ok = await copyTextVerified(deepLink);
    if (ok) {
      setCopiedKind("link");
      setFeedback({ kind: "ok", text: "Enlace a la frase copiado." });
      window.setTimeout(() => setCopiedKind((c) => (c === "link" ? null : c)), 2200);
    } else {
      setManualCopyText(deepLink);
      setFeedback({
        kind: "info",
        text: "Selecciona y copia el enlace directamente.",
      });
    }
  }

  if (typeof document === "undefined") return null;

  const activeFormat = QUOTE_FORMATS.find((f) => f.id === format) ?? QUOTE_FORMATS[0];

  return createPortal(
    <AnimatePresence>
      {open && quote && (
        <div
          className="fixed inset-0 z-[130] flex items-end justify-center sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pliego-quote-share-title"
        >
          {/* Fondo translúcido con halo sutil acorde al estilo */}
          <motion.div
            className="absolute inset-0 bg-black/80 backdrop-blur-xl"
            style={{ backgroundImage: AMBIENT_GLOW[style] }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={onClose}
          />

          {/* Hoja estilo Apple Music: sheet inferior en móvil, estudio centrado en escritorio */}
          <motion.div
            className="relative z-10 flex max-h-[94dvh] w-full flex-col overflow-hidden rounded-t-[28px] border border-white/10 bg-[#121214]/95 text-cream shadow-2xl sm:max-h-[90dvh] sm:max-w-[29rem] sm:rounded-[28px]"
            style={{
              paddingTop: "max(0.5rem, env(safe-area-inset-top, 0px) * 0.25)",
              paddingBottom: "max(1rem, calc(env(safe-area-inset-bottom, 0px) + 0.75rem))",
            }}
            initial={{ y: "100%", opacity: 0.6 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: "100%", opacity: 0 }}
            transition={{ type: "spring", damping: 30, stiffness: 320, mass: 0.85 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Tirador táctil superior en móvil (permite deslizar hacia abajo para cerrar) */}
            <motion.div
              className="flex cursor-grab touch-none justify-center py-1.5 sm:hidden"
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.5 }}
              onDragEnd={(_, info) => {
                if (info.offset.y > 65 || info.velocity.y > 380) {
                  onClose();
                }
              }}
            >
              <span className="h-1 w-10 rounded-full bg-white/25" />
            </motion.div>

            {/* Cabecera: título + selector de formato (4:5 / 9:16 1080x1920) + cerrar */}
            <header className="flex items-center justify-between gap-2 px-4 pb-2.5 pt-1 sm:px-5 sm:pt-3">
              <div className="min-w-0">
                <h2
                  id="pliego-quote-share-title"
                  className="font-serif text-xl font-semibold tracking-tight text-cream"
                >
                  Compartir frase
                </h2>
              </div>

              <div className="flex items-center gap-2">
                {/* Selector compacto de proporción */}
                <div
                  role="group"
                  aria-label="Formato de imagen"
                  className="flex rounded-full border border-white/10 bg-black/45 p-0.5 text-xs"
                >
                  {QUOTE_FORMATS.map((f) => {
                    const selected = format === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setFormat(f.id)}
                        className={`min-h-[34px] rounded-full px-3 py-1 font-medium transition ${
                          selected
                            ? "bg-cream text-[#111113] shadow-sm"
                            : "text-cream/65 hover:text-cream"
                        }`}
                        title={`${f.label} (${f.width} × ${f.height} px)`}
                      >
                        {f.shortLabel}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Cerrar"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/8 text-base text-cream/80 transition active:scale-95 hover:bg-white/15 hover:text-cream"
                >
                  ✕
                </button>
              </div>
            </header>

            {/* Contenido desplazable interno */}
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 sm:px-5">
              {/* Escenario de vista previa de la tarjeta */}
              <div
                className="relative flex items-center justify-center rounded-2xl bg-black/35 px-3 py-3.5 sm:py-4"
                onTouchStart={(e) => {
                  touchStartX.current = e.touches[0]?.clientX ?? null;
                }}
                onTouchEnd={(e) => {
                  if (touchStartX.current == null) return;
                  const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
                  const dx = endX - touchStartX.current;
                  touchStartX.current = null;
                  if (Math.abs(dx) > 54) {
                    cycleStyle(dx < 0 ? 1 : -1);
                  }
                }}
              >
                <AnimatePresence mode="wait">
                  <motion.div
                    key={`${style}-${format}`}
                    initial={{ opacity: 0, scale: 0.97 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                    className="relative flex w-full items-center justify-center"
                  >
                    {asset ? (
                      <img
                        src={asset.dataUrl}
                        alt={plainText}
                        className={`pliego-export mx-auto w-auto rounded-2xl object-contain shadow-[0_20px_50px_rgba(0,0,0,0.6)] ring-1 ring-white/10 ${
                          format === "historia"
                            ? "max-h-[40dvh] sm:max-h-[44dvh]"
                            : "max-h-[38dvh] sm:max-h-[42dvh]"
                        }`}
                      />
                    ) : (
                      <InstantDomFallbackCard
                        quote={quote}
                        style={style}
                        format={format}
                      />
                    )}

                    {rendering && asset && (
                      <span
                        aria-hidden
                        className="pointer-events-none absolute right-2 top-2 rounded-full bg-black/65 px-2.5 py-1 font-mono text-[10px] text-cream/80 backdrop-blur"
                      >
                        Actualizando…
                      </span>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Metadatos discretos de resolución */}
              <div className="mt-2 flex items-center justify-between px-1 text-[11px] text-cream/50">
                <span>
                  {QUOTE_STYLES.find((s) => s.id === style)?.description}
                </span>
                <span className="font-mono">
                  PNG · {activeFormat.width}×{activeFormat.height}
                </span>
              </div>

              {/* Selector de los 4 estilos editoriales */}
              <div className="mt-3.5">
                <div
                  role="radiogroup"
                  aria-label="Estilo de la tarjeta"
                  className="grid grid-cols-4 gap-2"
                >
                  {QUOTE_STYLES.map((item) => {
                    const active = style === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setStyle(item.id)}
                        className={`group flex min-h-[66px] flex-col items-center justify-center gap-1.5 rounded-2xl border px-1.5 py-2 transition active:scale-95 ${
                          active
                            ? "border-gold bg-white/[0.08] shadow-sm"
                            : "border-white/10 bg-white/[0.02] hover:border-white/25"
                        }`}
                      >
                        {/* Muestra miniatura de papel + tipografía */}
                        <span
                          aria-hidden
                          className="relative flex h-8 w-11 items-center justify-center overflow-hidden rounded-lg border shadow-inner"
                          style={{
                            backgroundColor: item.swatchBg,
                            borderColor: item.swatchBorder,
                            color: item.swatchText,
                          }}
                        >
                          <span
                            className="absolute left-0 top-0 h-full w-1"
                            style={{ backgroundColor: item.swatchAccent }}
                          />
                          <span className="font-serif text-xs font-semibold">Aa</span>
                        </span>
                        <span
                          className={`text-[11px] font-medium leading-none ${
                            active ? "text-gold" : "text-cream/75"
                          }`}
                        >
                          {item.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Acciones principales y secundarias */}
              <div className="mt-4 space-y-2.5">
                {canShareImage ? (
                  <button
                    type="button"
                    disabled={rendering || !asset}
                    onClick={handleNativeShareImage}
                    className="btn-gold flex min-h-[48px] w-full items-center justify-center gap-2.5 !rounded-2xl text-sm font-semibold shadow-lg shadow-black/30"
                  >
                    <ShareIcon />
                    <span>
                      {rendering && !asset
                        ? "Preparando tarjeta…"
                        : "Compartir tarjeta"}
                    </span>
                  </button>
                ) : asset ? (
                  <button
                    type="button"
                    disabled={rendering}
                    onClick={handleSavePng}
                    className="btn-gold flex min-h-[48px] w-full items-center justify-center gap-2.5 !rounded-2xl text-sm font-semibold shadow-lg shadow-black/30"
                  >
                    <DownloadIcon />
                    <span>Guardar imagen PNG</span>
                  </button>
                ) : null}

                {/* Fila de acciones complementarias */}
                <div
                  className={`grid gap-2 ${
                    [
                      canShareImage && Boolean(asset), // mostrar botón Guardar PNG aparte cuando el primario es Compartir
                      true, // Copiar frase siempre disponible
                      Boolean(deepLink), // Copiar enlace cuando existe URL válida
                      !canShareImage && canShareText, // Compartir texto por hoja del sistema cuando el navegador solo comparte texto
                    ].filter(Boolean).length >= 3
                      ? "grid-cols-3"
                      : "grid-cols-2"
                  }`}
                >
                  {canShareImage && asset && (
                    <ActionTile
                      onClick={handleSavePng}
                      disabled={rendering}
                      icon={<DownloadIcon />}
                      label={ios ? "Guardar PNG" : "Guardar PNG"}
                    />
                  )}

                  {!canShareImage && canShareText && (
                    <ActionTile
                      onClick={handleNativeShareText}
                      icon={<ShareIcon />}
                      label="Compartir texto"
                    />
                  )}

                  <ActionTile
                    onClick={handleCopyQuote}
                    active={copiedKind === "quote"}
                    icon={copiedKind === "quote" ? <CheckIcon /> : <CopyIcon />}
                    label={copiedKind === "quote" ? "Copiada" : "Copiar frase"}
                  />

                  {deepLink && (
                    <ActionTile
                      onClick={handleCopyLink}
                      active={copiedKind === "link"}
                      icon={copiedKind === "link" ? <CheckIcon /> : <LinkIcon />}
                      label={copiedKind === "link" ? "Copiado" : "Copiar enlace"}
                    />
                  )}
                </div>
              </div>

              {/* Mensaje de estado honesto / sugerencia táctil en iOS */}
              {(feedback || renderError || ios) && (
                <div className="mt-3 px-1">
                  {renderError ? (
                    <p role="alert" className="text-center text-xs text-amber-300/95">
                      {renderError}
                    </p>
                  ) : feedback ? (
                    <p
                      role="status"
                      aria-live="polite"
                      className={`text-center text-xs ${
                        feedback.kind === "error"
                          ? "text-amber-300"
                          : feedback.kind === "ok"
                            ? "text-gold"
                            : "text-cream/75"
                      }`}
                    >
                      {feedback.text}
                    </p>
                  ) : ios && asset ? (
                    <p className="text-center text-[11px] text-cream/45">
                      Consejo: también puedes mantener pulsada la tarjeta para guardarla en Fotos.
                    </p>
                  ) : null}
                </div>
              )}

              {/* Campo manual de respaldo si el navegador bloquea el portapapeles */}
              {manualCopyText && (
                <div className="mt-2.5">
                  <textarea
                    readOnly
                    aria-label="Texto para copiar manualmente"
                    value={manualCopyText}
                    onFocus={(e) => e.currentTarget.select()}
                    className="input min-h-[68px] text-xs"
                  />
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}

/* ---------- Vista previa instantánea mientras el Canvas termina el primer frame (~30ms) ---------- */

function InstantDomFallbackCard({
  quote,
  style,
  format,
}: {
  quote: ShareableQuote;
  style: QuoteCardStyle;
  format: QuoteCardFormat;
}) {
  const palette: Record<
    QuoteCardStyle,
    { bg: string; fg: string; sub: string; border: string }
  > = {
    clasico: { bg: "#F3EBDD", fg: "#221B14", sub: "#6B5A45", border: "#D9C9AE" },
    oscuro: { bg: "#101012", fg: "#F5F0E1", sub: "#9E9A90", border: "#2B2925" },
    editorial: { bg: "#EFECE6", fg: "#151413", sub: "#59544D", border: "#D5CFC4" },
    minimalista: { bg: "#FAF9F6", fg: "#181716", sub: "#78736B", border: "#E5E2DC" },
  };
  const p = palette[style];
  const body = cleanQuoteText(quote.text);

  return (
    <div
      style={{
        backgroundColor: p.bg,
        color: p.fg,
        borderColor: p.border,
      }}
      className={`mx-auto flex flex-col justify-between overflow-hidden rounded-2xl border p-6 shadow-2xl ${
        format === "historia"
          ? "aspect-[9/16] h-[38dvh] max-w-full"
          : "aspect-[4/5] h-[36dvh] max-w-full"
      }`}
    >
      <div className="text-[10px] uppercase tracking-widest opacity-55">Pliego</div>
      <p className="line-clamp-6 font-serif text-base leading-snug sm:text-lg">
        «{body}»
      </p>
      <div style={{ color: p.sub }} className="truncate text-xs">
        {[quote.author, quote.bookTitle].filter(Boolean).join(" · ") || "Pliego"}
      </div>
    </div>
  );
}

/* ---------- Botón secundario compacto y táctil ---------- */

function ActionTile({
  onClick,
  icon,
  label,
  disabled,
  active,
}: {
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  disabled?: boolean;
  active?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-2xl border px-2 py-2 text-[11px] font-medium transition active:scale-95 disabled:opacity-45 ${
        active
          ? "border-gold/70 bg-gold/10 text-gold"
          : "border-white/10 bg-white/[0.04] text-cream/85 hover:border-white/25 hover:bg-white/[0.07]"
      }`}
    >
      {icon}
      <span className="truncate">{label}</span>
    </button>
  );
}

/* ---------- Iconografía vectorial limpia ---------- */

function ShareIcon() {
  return (
    <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3v12" />
      <path d="m7 8 5-5 5 5" />
      <path d="M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 4v11" />
      <path d="m7 11 5 5 5-5" />
      <path d="M5 19h14" />
    </svg>
  );
}

function CopyIcon() {
  return (
    <svg aria-hidden width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

function LinkIcon() {
  return (
    <svg aria-hidden width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 13a5 5 0 0 0 7.54.54l2.92-2.92a5 5 0 0 0-7.07-7.07l-1.67 1.66" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-2.92 2.92a5 5 0 0 0 7.07 7.07l1.66-1.66" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg aria-hidden width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m5 12 5 5L20 7" />
    </svg>
  );
}
