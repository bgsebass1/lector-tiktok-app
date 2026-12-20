import { useEffect, useState } from "react";
import { isIOS } from "../lib/pwa";
import {
  blobToDataUrl,
  canShareImageFile,
  nativeShareFile,
  savePngFileSafe,
} from "../lib/shareEngine";

export default function ImageActions({
  file,
  url,
  alt,
}: {
  file: File;
  url: string;
  alt: string;
}) {
  const [status, setStatus] = useState<{ kind: "ok" | "error" | "info"; text: string } | null>(
    null
  );
  const [previewSrc, setPreviewSrc] = useState(url);
  const shareable = canShareImageFile(file);
  const ios = isIOS();

  // Convertimos a Data URL para que mantener pulsado en iPhone (Safari y PWA standalone)
  // habilite siempre el menú nativo «Guardar en Fotos».
  useEffect(() => {
    let active = true;
    setPreviewSrc(url);
    blobToDataUrl(file)
      .then((dataUrl) => {
        if (active) setPreviewSrc(dataUrl);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [file, url]);

  async function handleShare() {
    setStatus(null);
    const res = await nativeShareFile(file);
    if (res.outcome === "shared") {
      setStatus({ kind: "ok", text: "Imagen enviada al menú para compartir." });
    } else if (res.outcome === "failed" || res.outcome === "unsupported") {
      setStatus({
        kind: "error",
        text: `${res.reason} También puedes mantener pulsada la imagen para guardarla.`,
      });
    }
  }

  async function handleSave() {
    setStatus(null);
    const res = await savePngFileSafe(file, url);
    if (res.outcome === "downloaded") {
      setStatus({ kind: "ok", text: "Imagen PNG guardada." });
    } else if (res.outcome === "ios_manual_save") {
      setStatus({
        kind: "info",
        text: "Mantén pulsada la imagen de arriba y elige «Guardar en Fotos».",
      });
    } else if (res.outcome === "failed") {
      setStatus({ kind: "error", text: res.reason });
    }
  }

  return (
    <>
      <img
        className="pliego-export mx-auto mb-4 max-h-[44dvh] max-w-full rounded-2xl shadow-lg"
        src={previewSrc}
        alt={alt}
      />
      {shareable && (
        <button type="button" className="btn-gold mb-2.5 w-full" onClick={handleShare}>
          {ios ? "Compartir o guardar en Fotos" : "Compartir imagen"}
        </button>
      )}
      <button type="button" onClick={handleSave} className="btn-ghost mb-2 w-full">
        {ios ? "Guardar PNG" : "Guardar imagen PNG"}
      </button>
      {ios && (
        <p className="mb-2 text-center text-xs text-cream/65">
          {shareable
            ? "Elige «Guardar imagen» en el menú del iPhone o mantén pulsada la tarjeta."
            : "Mantén pulsada la imagen y elige «Guardar en Fotos»."}
        </p>
      )}
      {status && (
        <p
          role="status"
          className={`mb-2 text-center text-xs ${
            status.kind === "error" ? "text-amber-300" : "text-gold"
          }`}
        >
          {status.text}
        </p>
      )}
    </>
  );
}
