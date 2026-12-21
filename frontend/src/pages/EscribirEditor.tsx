import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../lib/api";
import { WritingQueue, type WritingText } from "../lib/writingQueue";
import { notifyGrokError } from "../lib/notify";

const queues = new Map<number, WritingQueue>();
const draftKey = (id: number) => `pliego.writing.draft.${id}`;

function getQueue(id: number) {
  let queue = queues.get(id);
  if (!queue) {
    queue = new WritingQueue(text => api.updateWriting(id, text), text => {
      try {
        if (text) sessionStorage.setItem(draftKey(id), JSON.stringify(text));
        else sessionStorage.removeItem(draftKey(id));
      } catch { /* El envío al servidor sigue disponible sin almacenamiento local. */ }
    });
    queues.set(id, queue);
  }
  return queue;
}

function readDraft(id: number): WritingText | null {
  try {
    const draft = JSON.parse(sessionStorage.getItem(draftKey(id)) ?? "null");
    return typeof draft?.title === "string" && typeof draft.content === "string" ? draft : null;
  } catch { return null; }
}

export default function EscribirEditor() {
  const { id } = useParams();
  return <WritingEditor key={id} wid={Number(id)} />;
}

function WritingEditor({ wid }: { wid: number }) {
  const navigate = useNavigate();
  const queue = useMemo(() => getQueue(wid), [wid]);
  const status = useSyncExternalStore(queue.subscribe, queue.snapshot);
  const [text, setText] = useState<WritingText | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [deleting, setDeleting] = useState(false);
  const [showAnalysis, setShowAnalysis] = useState(false);
  const { title, content } = text ?? { title: "", content: "" };

  useEffect(() => {
    let active = true;
    setLoadError(false);
    async function load() {
      await queue.running;
      const remote = await api.getWriting(wid);
      if (!active) return;
      const draft = queue.pending ?? readDraft(wid);
      setText(draft ?? { title: remote.title, content: remote.content });
      if (draft) queue.edit(draft);
    }
    load().catch(() => { if (active) setLoadError(true); });
    const flush = () => { void queue.flush(); };
    const hidden = () => { if (document.visibilityState === "hidden") flush(); };
    window.addEventListener("online", flush);
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      active = false;
      window.removeEventListener("online", flush);
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", hidden);
      flush();
    };
  }, [wid, queue, attempt]);

  function edit(next: WritingText) {
    setText(next);
    queue.edit(next);
  }

  const words = content.trim() ? content.trim().split(/\s+/).length : 0;

  return (
    <div className="mx-auto max-w-2xl">
      {/* Barra superior */}
      <div className="mb-4 flex flex-wrap items-center gap-2 text-sm sm:gap-3">
        <button type="button" onClick={() => navigate("/escribir")} className="btn-ghost !px-3 !py-2">← Volver</button>
        <span role="status" className="text-xs text-muted sm:text-sm">
          {status === "error" ? <>Sin guardar · <button className="min-h-11 text-gold" onClick={queue.flush}>Reintentar</button></>
            : status === "pending" || status === "saving" ? "Guardando…" : status === "saved" ? "Guardado ✓" : ""}
        </span>
        <button type="button" onClick={() => setShowAnalysis(true)} disabled={!content.trim()} className="min-h-[40px] rounded-lg px-2.5 text-muted transition hover:text-gold disabled:opacity-40">✨ Analizar</button>
        <span className="ml-auto font-mono text-xs text-muted sm:text-sm">{words} palabras</span>
        <button
          type="button"
          onClick={async () => {
            if (!confirm("¿Borrar este texto?")) return;
            setDeleting(true);
            try {
              await queue.flush();
              await api.deleteWriting(wid);
              queues.delete(wid);
              try { sessionStorage.removeItem(draftKey(wid)); } catch { /* Almacenamiento opcional. */ }
              navigate("/escribir");
            } catch (err) {
              setDeleting(false);
              notifyGrokError(err);
            }
          }}
          disabled={deleting || !text}
          className="min-h-[40px] rounded-lg px-2.5 text-muted transition hover:text-red-400"
        >
          Borrar
        </button>
      </div>

      {loadError && <p role="alert">No se pudo abrir el texto. <button className="btn-ghost" onClick={() => setAttempt(n => n + 1)}>Reintentar</button></p>}
      {/* Título */}
      <input
        value={title}
        disabled={!text || deleting}
        aria-label="Título del escrito"
        onChange={(e) => edit({ title: e.target.value, content })}
        placeholder="Título"
        className="w-full bg-transparent font-display text-3xl text-cream placeholder:text-muted focus:outline-none"
      />

      {/* Cuerpo */}
      <textarea
        value={content}
        disabled={!text || deleting}
        aria-label="Contenido del escrito"
        onChange={(e) => edit({ title, content: e.target.value })}
        placeholder="Escribe…"
        className="mt-4 min-h-[56dvh] w-full resize-none bg-transparent font-serif text-xl leading-relaxed text-cream/95 placeholder:text-muted focus:outline-none md:min-h-[60vh]"
      />

      {showAnalysis && <AnalysisModal text={content} onClose={() => setShowAnalysis(false)} />}
    </div>
  );
}

/* ---------- Métricas poéticas (G12) ---------- */
function topWords(text: string): Array<{ w: string; n: number }> {
  const stop = new Set(["que", "de", "la", "el", "en", "y", "a", "los", "se", "del", "las", "un", "por", "con", "no", "una", "su", "para", "es", "lo", "como", "más", "o", "pero", "le", "ya", "me", "si", "al", "mi", "te", "sus"]);
  const counts: Record<string, number> = {};
  for (const raw of text.toLowerCase().match(/[a-záéíóúñü]+/g) ?? []) {
    if (raw.length < 4 || stop.has(raw)) continue;
    counts[raw] = (counts[raw] ?? 0) + 1;
  }
  return Object.entries(counts).map(([w, n]) => ({ w, n })).filter((x) => x.n > 1).sort((a, b) => b.n - a.n).slice(0, 6);
}

function AnalysisModal({ text, onClose }: { text: string; onClose: () => void }) {
  const [loading, setLoading] = useState(false);
  const [res, setRes] = useState<{ sabor: string; ritmo: string; densidad: string; sugerencias: string[] } | null>(null);
  const repetidas = topWords(text);

  async function run() {
    setLoading(true);
    try {
      setRes(await api.poetics(text));
    } catch (e) {
      notifyGrokError(e);
    } finally {
      setLoading(false);
    }
  }
  // Lanzamos el análisis al abrir.
  useEffect(() => { run(); /* eslint-disable-next-line */ }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-4 pt-[8vh] backdrop-blur-sm" onClick={onClose}>
      <div className="card w-full max-w-lg p-6" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-2xl text-cream">Métricas poéticas</h2>
          <button onClick={onClose} className="text-muted hover:text-cream">✕</button>
        </div>

        {repetidas.length > 0 && (
          <div className="mb-4">
            <div className="text-xs uppercase tracking-wide text-muted">Palabras más repetidas</div>
            <div className="mt-1 flex flex-wrap gap-2">
              {repetidas.map((r) => <span key={r.w} className="rounded-full border border-border px-2 py-0.5 text-sm text-cream/90">{r.w} ·{r.n}</span>)}
            </div>
          </div>
        )}

        {loading && <p className="font-serif italic text-muted">Analizando el estilo…</p>}
        {res && (
          <div className="space-y-3">
            <Row label="Sabor" value={res.sabor} />
            <Row label="Ritmo" value={res.ritmo} />
            <Row label="Densidad lírica" value={res.densidad} />
            {res.sugerencias?.length > 0 && (
              <div>
                <div className="text-xs uppercase tracking-wide text-muted">Sugerencias</div>
                <ul className="mt-1 list-inside list-disc text-sm text-cream/90">{res.sugerencias.map((s, i) => <li key={i}>{s}</li>)}</ul>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-carbon p-3">
      <div className="text-xs uppercase tracking-wide text-muted">{label}</div>
      <p className="mt-0.5 text-cream/90">{value}</p>
    </div>
  );
}
