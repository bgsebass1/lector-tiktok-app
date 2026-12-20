import { useState } from "react";
import { isIOS } from "../lib/pwa";

export default function ImageActions({ file, url, alt }: { file: File; url: string; alt: string }) {
  const [error, setError] = useState("");
  const files = [file];
  const shareable = typeof navigator.share === "function" && (navigator.canShare?.({ files }) ?? true);
  const ios = isIOS();

  async function share() {
    setError("");
    try {
      await navigator.share({ files });
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        setError("No se pudo abrir el menú. Mantén pulsada la imagen para guardarla o compartirla.");
      }
    }
  }

  return <>
    <img className="pliego-export mx-auto mb-4 max-h-[46dvh] max-w-full rounded-xl" src={url} alt={alt} />
    {shareable && <button className="btn-gold mb-3 w-full" onClick={share}>
      {ios ? "Compartir o guardar en Fotos" : "Compartir imagen"}
    </button>}
    {ios && <p className="mb-3 text-sm text-cream">
      {shareable ? "Elige «Guardar imagen» en el menú del iPhone. También puedes mantener pulsada la imagen." :
        "Mantén pulsada la imagen y elige «Guardar en Fotos»."}
    </p>}
    {error && <p role="status">{error}</p>}
    <a href={url} download={file.name} className="btn-ghost mb-2">{ios ? "Descargar en Archivos" : "Guardar PNG"}</a>
  </>;
}
