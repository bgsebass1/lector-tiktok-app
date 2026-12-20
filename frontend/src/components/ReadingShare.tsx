import { useEffect, useRef, useState } from "react";
import { cardText, drawCard, type ReadingCard } from "../lib/readingCard";

export default function ReadingShare({ card, onClose }: { card: ReadingCard; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [story, setStory] = useState(true);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog ref={dialog} aria-labelledby="share-title" onCancel={onClose}
      className="m-auto max-h-[92dvh] w-[min(95vw,28rem)] overflow-auto rounded-3xl border border-border bg-carbon p-5 text-cream backdrop:bg-black/75">
      <header className="mb-4 flex items-center justify-between">
        <h2 id="share-title" className="font-serif text-2xl">Compartir lectura</h2>
        <button className="btn-ghost" onClick={onClose} aria-label="Cerrar">✕</button>
      </header>
      <div className="mb-4 flex gap-2">
        {[true, false].map(value => <button key={String(value)} aria-pressed={story === value}
          className={story === value ? "btn-gold" : "btn-ghost"} onClick={() => setStory(value)}>
          {value ? "Historia · 9:16" : "Publicación · 4:5"}
        </button>)}
      </div>
      <SharePreview key={String(story)} story={story} card={card} />
    </dialog>
  );
}

function SharePreview({ story, card }: { story: boolean; card: ReadingCard }) {
  const [image, setImage] = useState<{ file: File; url: string } | null>(null);
  const [status, setStatus] = useState("");
  const [manual, setManual] = useState(false);
  const text = cardText(card);
  useEffect(() => {
    let active = true;
    let url = "";
    drawCard(card, story).then(file => {
      if (!active) return;
      url = URL.createObjectURL(file);
      setImage({ file, url });
    }).catch(() => { if (active) setStatus("La tarjeta no cabe o no se pudo generar. Puedes compartir el texto completo."); });
    return () => { active = false; if (url) URL.revokeObjectURL(url); };
  }, [card, story]);

  async function share() {
    try {
      const files = image && { files: [image.file] };
      // Invoke directly in the tap handler to preserve iOS user activation.
      await navigator.share(files && navigator.canShare?.(files) ? files : { text });
    } catch (err) {
      if ((err as Error).name !== "AbortError") setStatus("El dispositivo no pudo abrir Compartir. Puedes guardar la imagen o copiar el texto.");
    }
  }
  async function copy() {
    try { await navigator.clipboard.writeText(text); setStatus("Texto copiado."); }
    catch { setManual(true); setStatus("Selecciona y copia el texto."); }
  }
  return <>
    {image ? <img className="mx-auto mb-4 max-h-[48dvh] max-w-full rounded-xl" src={image.url} alt={text} /> :
      <p className="py-6 text-center">{status ? card.title : "Preparando imagen…"}</p>}
    <div className="flex flex-wrap gap-2">
      {typeof navigator.share === "function" && <button disabled={!image && !status} className="btn-gold" onClick={share}>
        {image && navigator.canShare?.({ files: [image.file] }) ? "Compartir imagen" : "Compartir texto"}
      </button>}
      {image && <a href={image.url} download={image.file.name} className="btn-ghost">Guardar PNG</a>}
      <button onClick={copy} className="btn-ghost">Copiar texto</button>
    </div>
    {manual && <textarea className="input mt-2" aria-label="Texto de la tarjeta" readOnly value={text} onFocus={e => e.target.select()} />}
    <p role="status" className="mt-2 text-sm text-muted">{status}</p>
  </>;
}
