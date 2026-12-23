import { useEffect, useRef, useState } from "react";
import { api, type Book, type ReadingProgress, type ReadingSession } from "../lib/api";
import { notifyOk } from "../lib/notify";
import { readingPace, formatDuration } from "./ReadingEstimate";

export function ReadingProgressPanel({ book, progress, sessions, onEdit, busy }: {
  book: Book; progress: ReadingProgress | null; sessions: ReadingSession[];
  onEdit: (finish: boolean) => void; busy: boolean;
}) {
  const pace = readingPace(sessions);
  const remaining = progress ? progress.total_pages - progress.end_page : null;
  const percent = progress ? Math.round(100 * progress.end_page / progress.total_pages) : null;
  return <section className="card mb-5 overflow-hidden border-l-4 border-l-gold p-5">
    <div className="flex items-start gap-4">
      {book.cover_url && <img className="w-16 shrink-0 rounded shadow-lg" src={book.cover_url} alt="" />}
      <div className="min-w-0">
        <p className="text-sm text-gold">{progress?.finished ? "Lectura terminada" : progress ? "Estoy leyendo" : "Mi lectura"}</p>
        <h1 className="mt-1 break-words font-serif text-3xl leading-tight text-cream">{book.title}</h1>
        <p className="text-sm text-muted">{book.author}</p>
      </div>
    </div>
    {progress && <div className="mt-5">
      <div className="flex justify-between gap-2 text-sm text-cream"><span>Página {progress.end_page} de {progress.total_pages}</span><strong>{percent} %</strong></div>
      <progress className="mt-2 h-2 w-full accent-gold" value={progress.end_page} max={progress.total_pages} aria-label="Progreso del libro" />
      {!!remaining && pace !== null && <p className="mt-2 text-sm text-muted">A tu ritmo, quedan unas {formatDuration(Math.ceil(remaining * 60 / pace))} de lectura.</p>}
    </div>}
    {!progress?.finished && <div className="mt-4 flex flex-wrap gap-2">
      <button className="btn-gold" disabled={busy} onClick={() => onEdit(false)}>{progress ? "Actualizar progreso" : "Empezar seguimiento"}</button>
      <button className="btn-ghost" disabled={busy} onClick={() => onEdit(true)}>Lo terminé</button>
    </div>}
  </section>;
}

export function ProgressEditor({ book, progress, finish, minutes, onClose, onSaved, onTimeOnly }: {
  book: Book; progress: ReadingProgress | null; finish: boolean; minutes?: number;
  onTimeOnly?: () => void; onClose: () => void; onSaved: (row: ReadingProgress) => void;
}) {
  const [completed, setCompleted] = useState(finish);
  const dialog = useRef<HTMLDialogElement>(null);
  const [start, setStart] = useState(String(progress?.end_page ?? 0));
  const [end, setEnd] = useState("");
  const [total, setTotal] = useState(progress ? String(progress.total_pages) : "");
  const [duration, setDuration] = useState(minutes ? String(minutes) : "");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const request = useRef({ data: "", key: "" });
  useEffect(() => { const el = dialog.current!; el.showModal(); return () => el.close(); }, []);
  async function save() {
    const last = completed ? Number(total) : Number(end);
    if (busy) return;
    const data = { book_id: book.id, previous_id: progress?.id ?? 0, start_page: Number(start),
      end_page: last, total_pages: Number(total), finished: completed,
      minutes: duration ? Number(duration) : null, note: note.trim() || null };
    if (!start || !total || (!completed && !end) || last < +start || last > +total || +total < 1) {
      setError("La página alcanzada debe quedar entre la inicial y el final del libro."); return;
    }
    const json = JSON.stringify(data);
    if (request.current.data !== json) request.current = { data: json, key: crypto.randomUUID() };
    setBusy(true); setError("");
    try {
      const row = await api.saveProgress({ ...data, request_key: request.current.key });
      notifyOk(completed ? "Libro terminado." : "Progreso guardado.");
      onSaved(row);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo guardar el progreso.");
    } finally { setBusy(false); }
  }
  return <dialog ref={dialog} aria-labelledby="progress-heading" onCancel={e => { e.preventDefault(); if (!busy) onClose(); }}
    className="m-auto max-h-[90dvh] w-[min(94vw,28rem)] overflow-auto rounded-2xl border border-border bg-carbon p-5 text-cream backdrop:bg-black/70">
    <form onSubmit={e => { e.preventDefault(); void save(); }}>
      <h2 id="progress-heading" className="font-serif text-2xl">{finish ? "Terminar libro" : "Actualizar progreso"}</h2>
      <p className="mb-4 text-muted">{book.title}</p>
      <label className="block text-sm">Total de páginas<input required type="number" inputMode="numeric" min="1" className="input mt-1" value={total} onChange={e => setTotal(e.target.value)} /></label>
      <div className="my-3 grid grid-cols-2 gap-3">
        <label className="text-sm">Desde la página<input required readOnly={!!progress} type="number" inputMode="numeric" min="0" max={total || undefined} className="input mt-1" value={start} onChange={e => setStart(e.target.value)} /></label>
        <label className="text-sm">Llegué a la página<input required readOnly={completed} type="number" inputMode="numeric" min={start || 0} max={total || undefined} className="input mt-1" value={completed ? total : end} onChange={e => setEnd(e.target.value)} /></label>
      </div>
      {!finish && <label className="mb-3 flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={completed} onChange={e => setCompleted(e.target.checked)} />Con esta sesión terminé el libro</label>}
      <label className="block text-sm">Minutos de lectura (opcional)<input type="number" inputMode="numeric" min="1" className="input mt-1" value={duration} onChange={e => setDuration(e.target.value)} /></label>
      <label className="mt-3 block text-sm">Nota (opcional)<textarea className="input mt-1" value={note} onChange={e => setNote(e.target.value)} /></label>
      {onTimeOnly && <button type="button" className="mt-3 text-sm text-gold" disabled={busy} onClick={onTimeOnly}>Registrar solo la sesión</button>}
      {error && <p role="alert" className="mt-3 text-sm text-red-400">{error}</p>}
      <div className="mt-5 flex flex-wrap justify-end gap-2"><button type="button" disabled={busy} className="btn-ghost" onClick={onClose}>Cancelar</button>
        <button disabled={busy} className="btn-gold">{busy ? "Guardando…" : completed ? "Lo terminé" : "Guardar progreso"}</button></div>
    </form>
  </dialog>;
}
