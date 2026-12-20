import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import ImageActions from "./ImageActions";
import { cardText, drawCard, type ReadingCard } from "../lib/readingCard";
import { useBodyScrollLock } from "../lib/navigation";
import { canShareTextPayload, copyTextVerified, nativeShareText } from "../lib/shareEngine";

export default function ReadingShare({
  card,
  onClose,
}: {
  card: ReadingCard;
  onClose: () => void;
}) {
  const [format, setFormat] = useState<"tarjeta" | "historia" | "publicacion">("publicacion");
  const [end, setEnd] = useState("");
  const [total, setTotal] = useState("");

  useBodyScrollLock(true);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const valid =
    (!end && !total) ||
    (Number.isSafeInteger(+end) &&
      Number.isSafeInteger(+total) &&
      +end > 0 &&
      +end <= +total);

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[125] flex items-end justify-center bg-black/80 backdrop-blur-md sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-title"
      onClick={onClose}
    >
      <div
        className="max-h-[92dvh] w-full overflow-y-auto overscroll-contain rounded-t-3xl border border-border bg-carbon p-5 text-cream shadow-2xl sm:w-[min(95vw,28rem)] sm:rounded-3xl"
        style={{
          paddingBottom: "max(1.25rem, calc(env(safe-area-inset-bottom, 0px) + 1rem))",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="mb-4 flex items-center justify-between">
          <h2 id="share-title" className="font-serif text-2xl">
            Compartir lectura
          </h2>
          <button
            type="button"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-surface text-muted transition active:scale-95 hover:text-cream"
            onClick={onClose}
            aria-label="Cerrar"
          >
            ✕
          </button>
        </header>

        <div className="mb-4 flex flex-wrap gap-2">
          {(["publicacion", "historia", "tarjeta"] as const).map((value) => (
            <button
              type="button"
              key={value}
              aria-pressed={format === value}
              className={`!px-3.5 !py-2 text-xs sm:text-sm ${
                format === value ? "btn-gold" : "btn-ghost"
              }`}
              onClick={() => setFormat(value)}
            >
              {
                {
                  publicacion: "Publicación · 4:5",
                  historia: "Vertical · 9:16",
                  tarjeta: "Compacta",
                }[value]
              }
            </button>
          ))}
        </div>

        {card.metrics && (
          <details className="mb-3 rounded-xl border border-border/70 p-3">
            <summary className="cursor-pointer text-sm text-muted">
              Añadir progreso del libro
            </summary>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <label className="text-xs text-muted">
                Página final
                <input
                  className="input mt-1"
                  type="number"
                  inputMode="numeric"
                  min="1"
                  value={end}
                  onChange={(e) => setEnd(e.target.value)}
                />
              </label>
              <label className="text-xs text-muted">
                Total de páginas
                <input
                  className="input mt-1"
                  type="number"
                  inputMode="numeric"
                  min="1"
                  value={total}
                  onChange={(e) => setTotal(e.target.value)}
                />
              </label>
            </div>
          </details>
        )}

        {valid ? (
          <SharePreview
            key={[format, end, total].join("-")}
            format={format}
            card={end ? { ...card, progress: { end: +end, total: +total } } : card}
          />
        ) : (
          <p role="status" className="text-sm text-amber-300">
            Indica la página final y el total del libro. La página final debe estar dentro del libro.
          </p>
        )}
      </div>
    </div>,
    document.body
  );
}

function SharePreview({
  format,
  card,
}: {
  format: "historia" | "publicacion" | "tarjeta";
  card: ReadingCard;
}) {
  const [image, setImage] = useState<{ file: File; url: string } | null>(null);
  const [status, setStatus] = useState("");
  const [manual, setManual] = useState(false);
  const text = cardText(card);

  useEffect(() => {
    let active = true;
    let url = "";
    drawCard(card, format)
      .then((file) => {
        if (!active) return;
        url = URL.createObjectURL(file);
        setImage({ file, url });
      })
      .catch(() => {
        if (active) {
          setStatus("No se pudo generar la imagen. Puedes compartir o copiar el resumen en texto.");
        }
      });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [card, format]);

  async function copy() {
    const ok = await copyTextVerified(text);
    if (ok) {
      setStatus("Texto copiado al portapapeles.");
    } else {
      setManual(true);
      setStatus("Selecciona y copia el texto debajo.");
    }
  }

  async function shareText() {
    const res = await nativeShareText({ text });
    if (res.outcome === "shared") {
      setStatus("Texto compartido.");
    } else if (res.outcome === "failed" || res.outcome === "unsupported") {
      setStatus("Puedes copiar el texto para compartirlo.");
    }
  }

  return (
    <>
      {image ? (
        <ImageActions {...image} alt={text} />
      ) : (
        <p className="py-6 text-center text-sm text-muted">
          {status ? card.title : "Preparando tarjeta…"}
        </p>
      )}
      <div className="grid grid-cols-2 gap-2">
        {canShareTextPayload({ text }) && (
          <button type="button" className="btn-ghost text-sm" onClick={shareText}>
            Compartir texto
          </button>
        )}
        <button
          type="button"
          onClick={copy}
          className={`btn-ghost text-sm ${canShareTextPayload({ text }) ? "" : "col-span-2"}`}
        >
          Copiar texto
        </button>
      </div>
      {manual && (
        <textarea
          className="input mt-2 text-xs"
          aria-label="Texto de la tarjeta"
          readOnly
          value={text}
          onFocus={(e) => e.target.select()}
        />
      )}
      {status && (
        <p role="status" className="mt-2 text-center text-xs text-muted">
          {status}
        </p>
      )}
    </>
  );
}
