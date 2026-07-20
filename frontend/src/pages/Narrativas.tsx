import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, type Narrative } from "../lib/api";
import { notifyError, notifyGrokError, notifyOk } from "../lib/notify";
import { extractPdfText } from "../lib/pdf";

/**
 * NARRATIVAS — lista de proyectos de historia. Cada narrativa abre su propio
 * árbol de beats ramificado (ver NarrativaArbol).
 */
export default function Narrativas() {
  const [items, setItems] = useState<Narrative[]>([]);
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState("");
  const [logline, setLogline] = useState("");
  const [pdfStatus, setPdfStatus] = useState<string | null>(null); // null = inactivo
  const fileRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  function load() {
    api.listNarratives().then(setItems).catch(() => {});
  }
  useEffect(load, []);

  async function onPdf(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // permite re-elegir el mismo archivo
    if (!file) return;
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      notifyError(new Error("Elige un archivo PDF."));
      return;
    }
    let phase: "read" | "ai" = "read";
    try {
      setPdfStatus("Leyendo el PDF…");
      const text = await extractPdfText(file);
      phase = "ai";
      setPdfStatus("La IA está desmenuzando el documento…");
      const { narrative } = await api.importNarrative(text, file.name);
      notifyOk("Narrativa creada desde el PDF.");
      navigate(`/narrativas/${narrative.id}`);
    } catch (err) {
      // Error de IA -> toast con reintentar; error de lectura -> toast simple.
      if (phase === "ai") notifyGrokError(err);
      else notifyError(err);
    } finally {
      setPdfStatus(null);
    }
  }

  async function create() {
    if (!title.trim()) return;
    try {
      const n = await api.createNarrative({ title: title.trim(), logline: logline.trim() || undefined });
      setTitle("");
      setLogline("");
      setCreating(false);
      navigate(`/narrativas/${n.id}`);
    } catch (e) {
      notifyError(e);
    }
  }

  async function remove(id: number, e: React.MouseEvent) {
    e.stopPropagation();
    if (!confirm("¿Borrar esta narrativa y todas sus ramas?")) return;
    try {
      await api.deleteNarrative(id);
      notifyOk("Narrativa borrada.");
      load();
    } catch (err) {
      notifyError(err);
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h1 className="text-4xl text-cream">Narrativas</h1>
          <p className="mt-1 text-muted">
            Desarrolla varias historias y ramifica cada idea. Estructura la trama en beats y deja que se abra en caminos posibles.
          </p>
        </div>
        {!creating && (
          <div className="flex shrink-0 gap-2">
            <button
              onClick={() => fileRef.current?.click()}
              disabled={!!pdfStatus}
              className="btn-ghost !px-3 !py-2 text-sm disabled:opacity-50"
              title="Sube un PDF y la IA lo desmenuza en beats"
            >
              📄 Desde PDF
            </button>
            <button onClick={() => setCreating(true)} className="btn-gold !px-3 !py-2 text-sm">
              + Nueva
            </button>
          </div>
        )}
      </div>

      {/* Input de archivo oculto para la opción "Desde PDF". */}
      <input ref={fileRef} type="file" accept="application/pdf,.pdf" onChange={onPdf} className="hidden" />

      {pdfStatus && (
        <div className="card mb-4 flex items-center gap-3 p-4 text-sm text-gold">
          <span className="flex gap-1">
            <span className="h-2 w-2 animate-pulse rounded-full bg-gold" />
            <span className="h-2 w-2 animate-pulse rounded-full bg-gold [animation-delay:200ms]" />
            <span className="h-2 w-2 animate-pulse rounded-full bg-gold [animation-delay:400ms]" />
          </span>
          <span className="font-serif italic">{pdfStatus}</span>
        </div>
      )}

      {creating && (
        <div className="card mb-4 space-y-2 p-4">
          <input
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && create()}
            placeholder="Título de la narrativa…"
            className="input"
          />
          <textarea
            value={logline}
            onChange={(e) => setLogline(e.target.value)}
            placeholder="Premisa en una frase (opcional)…"
            rows={2}
            className="input resize-none"
          />
          <div className="flex gap-2">
            <button onClick={create} className="btn-gold !px-4 !py-1.5 text-sm">Crear</button>
            <button onClick={() => setCreating(false)} className="btn-ghost !px-4 !py-1.5 text-sm">Cancelar</button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {items.map((n) => (
          <div
            key={n.id}
            onClick={() => navigate(`/narrativas/${n.id}`)}
            className="card cursor-pointer p-4 transition hover:border-gold"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="font-serif text-xl text-cream">{n.title}</span>
              <button
                onClick={(e) => remove(n.id, e)}
                className="shrink-0 text-sm text-muted hover:text-rose-400"
                title="Borrar"
              >
                ✕
              </button>
            </div>
            {n.logline && <p className="mt-1 text-sm text-muted">{n.logline}</p>}
          </div>
        ))}
        {items.length === 0 && !creating && (
          <div className="card p-8 text-center text-muted">
            Aún no tienes narrativas. Crea la primera para empezar a ramificar ideas.
          </div>
        )}
      </div>
    </div>
  );
}
