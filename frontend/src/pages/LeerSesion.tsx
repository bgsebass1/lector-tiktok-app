import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import ReadingShare from "../components/ReadingShare";
import QuoteShareSheet from "../components/QuoteShareSheet";
import { dayCard, sessionCard, type ReadingCard } from "../lib/readingCard";
import type { ShareableQuote } from "../lib/shareEngine";
import { api, type Book, type ReadingSession, type Highlight } from "../lib/api";
import { notifyOk, notifyGrokError } from "../lib/notify";
import { useBodyScrollLock, useSafeBack } from "../lib/navigation";
import { fmtMin } from "./Leer";

/** Formatea segundos como mm:ss. */
function clock(s: number): string {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

interface StoredTimerState {
  accumulated: number;
  startedAt: number | null;
}

function timerKey(bookId: number): string {
  return `pliego.readingTimer.${bookId}`;
}

function readTimerState(bookId: number): StoredTimerState {
  if (typeof sessionStorage === "undefined") {
    return { accumulated: 0, startedAt: null };
  }
  try {
    const raw = sessionStorage.getItem(timerKey(bookId));
    if (!raw) return { accumulated: 0, startedAt: null };
    const parsed = JSON.parse(raw) as Partial<StoredTimerState>;
    const accumulated =
      typeof parsed.accumulated === "number" && parsed.accumulated >= 0
        ? Math.floor(parsed.accumulated)
        : 0;
    const startedAt =
      typeof parsed.startedAt === "number" && parsed.startedAt > 0
        ? parsed.startedAt
        : null;
    return { accumulated, startedAt };
  } catch {
    return { accumulated: 0, startedAt: null };
  }
}

function writeTimerState(bookId: number, state: StoredTimerState): void {
  if (typeof sessionStorage === "undefined") return;
  try {
    if (state.accumulated === 0 && state.startedAt === null) {
      sessionStorage.removeItem(timerKey(bookId));
    } else {
      sessionStorage.setItem(timerKey(bookId), JSON.stringify(state));
    }
  } catch {
    /* sessionStorage restringido */
  }
}

function computeElapsedSeconds(state: StoredTimerState, now = Date.now()): number {
  if (state.startedAt == null) return state.accumulated;
  return state.accumulated + Math.max(0, Math.floor((now - state.startedAt) / 1000));
}

/**
 * SESIÓN DE LECTURA de un libro: cronómetro persistente (resiste bloqueo de pantalla
 * y navegación en iOS standalone) + guardar sesión + highlights con estudio de compartir.
 */
export default function LeerSesion() {
  const { bookId } = useParams();
  const [searchParams] = useSearchParams();
  const id = Number(bookId);
  const safeBack = useSafeBack("/leer");

  const [sharing, setSharing] = useState<ReadingCard | null>(null);
  const [sharingQuote, setSharingQuote] = useState<ShareableQuote | null>(null);

  const [book, setBook] = useState<Book | null>(null);
  const [timer, setTimer] = useState<StoredTimerState>(() => readTimerState(id));
  const [seconds, setSeconds] = useState<number>(() => computeElapsedSeconds(readTimerState(id)));
  const running = timer.startedAt !== null;

  const [sessions, setSessions] = useState<ReadingSession[]>([]);
  const [highlights, setHighlights] = useState<Highlight[]>([]);
  const [focusedHighlightId, setFocusedHighlightId] = useState<number | null>(null);
  const scrolledHighlightRef = useRef<number | null>(null);

  const [showSave, setShowSave] = useState(false);
  const [manualSession, setManualSession] = useState(false);
  const [showAnalyze, setShowAnalyze] = useState(false);

  useBodyScrollLock(Boolean(showSave || showAnalyze));

  // Al cambiar de libro, cargamos su cronómetro propio.
  useEffect(() => {
    const stored = readTimerState(id);
    setTimer(stored);
    setSeconds(computeElapsedSeconds(stored));
  }, [id]);

  // Persistir cronómetro y actualizar cada segundo con hora real (no se congela al bloquear iPhone).
  useEffect(() => {
    writeTimerState(id, timer);
    setSeconds(computeElapsedSeconds(timer));
    if (!timer.startedAt) return;

    const sync = () => setSeconds(computeElapsedSeconds(timer));
    const interval = window.setInterval(sync, 1000);
    const onVis = () => {
      if (document.visibilityState === "visible") sync();
    };
    document.addEventListener("visibilitychange", onVis);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [id, timer]);

  const toggleTimer = useCallback(() => {
    setTimer((prev) => {
      if (prev.startedAt !== null) {
        return {
          accumulated: computeElapsedSeconds(prev),
          startedAt: null,
        };
      }
      return {
        accumulated: prev.accumulated,
        startedAt: Date.now(),
      };
    });
  }, []);

  const resetTimer = useCallback(() => {
    const empty: StoredTimerState = { accumulated: 0, startedAt: null };
    setTimer(empty);
    setSeconds(0);
    writeTimerState(id, empty);
  }, [id]);

  function loadData() {
    api.listSessions(id).then(setSessions).catch(() => {});
    api.listHighlights(id).then(setHighlights).catch(() => {});
  }

  useEffect(() => {
    api.getBook(id).then(setBook).catch(() => {});
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Soporte de enlace profundo a un subrayado (?subrayado=ID).
  useEffect(() => {
    const raw = searchParams.get("subrayado");
    const target = raw ? Number(raw) : NaN;
    if (!Number.isSafeInteger(target) || target <= 0 || highlights.length === 0) return;
    if (scrolledHighlightRef.current === target) return;
    if (!highlights.some((h) => h.id === target)) return;

    scrolledHighlightRef.current = target;
    setFocusedHighlightId(target);

    const raf = window.requestAnimationFrame(() => {
      document.getElementById(`subrayado-${target}`)?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    });
    const t = window.setTimeout(() => {
      setFocusedHighlightId((cur) => (cur === target ? null : cur));
    }, 4500);

    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(t);
    };
  }, [highlights, searchParams]);

  function finish() {
    const totalSec = computeElapsedSeconds(timer);
    setTimer({ accumulated: totalSec, startedAt: null });
    setSeconds(totalSec);
    if (totalSec < 5) return notifyGrokError(new Error("La sesión es demasiado corta."));
    setShowSave(true);
  }

  function shareHighlight(h: Highlight) {
    setSharingQuote({
      highlightId: h.id,
      bookId: id,
      text: h.text,
      author: book?.author ?? null,
      bookTitle: book?.title ?? h.book_title ?? null,
      page: h.page,
      coverUrl: book?.cover_url ?? null,
      contextLabel: "Subrayado",
    });
  }

  return (
    <div className="mx-auto max-w-xl">
      <div className="mb-4 flex items-center gap-3">
        <button type="button" onClick={safeBack} className="btn-ghost shrink-0 !px-3.5 !py-2 text-sm">
          ← Volver
        </button>
        {book && (
          <div className="flex min-w-0 items-center gap-3">
            {book.cover_url && (
              <img src={book.cover_url} alt="" className="h-12 w-8 shrink-0 rounded object-cover" />
            )}
            <div className="min-w-0">
              <div className="truncate font-serif text-xl text-cream">{book.title}</div>
              <div className="truncate text-xs text-muted">{book.author}</div>
            </div>
          </div>
        )}
      </div>

      {sharing && <ReadingShare card={sharing} onClose={() => setSharing(null)} />}
      <QuoteShareSheet quote={sharingQuote} onClose={() => setSharingQuote(null)} />

      {/* Cronómetro */}
      <div className="card p-6 text-center sm:p-8">
        <div className="font-mono text-5xl text-cream sm:text-6xl">{clock(seconds)}</div>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={toggleTimer} className="btn-gold">
            {running ? "Pausar" : seconds > 0 ? "Reanudar" : "Iniciar"}
          </button>
          <button
            type="button"
            onClick={finish}
            disabled={seconds === 0}
            className="btn-ghost disabled:opacity-40"
          >
            Terminar
          </button>
          {seconds > 0 && !running && (
            <button type="button" onClick={resetTimer} className="btn-ghost">
              Reiniciar
            </button>
          )}
        </div>
      </div>

      {!running && seconds === 0 && (
        <button
          type="button"
          onClick={() => {
            setManualSession(true);
            setShowSave(true);
          }}
          className="btn-ghost mt-3 w-full sm:w-auto"
        >
          Registrar lo que leí hoy
        </button>
      )}

      {/* Highlights */}
      <div className="mt-8">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-2xl text-cream">Subrayados y notas</h2>
          <button
            type="button"
            onClick={() => setShowAnalyze(true)}
            className="btn-ghost !px-3.5 !py-2 text-sm"
          >
            ✨ Analizar pasaje
          </button>
        </div>
        <HighlightForm bookId={id} onSaved={loadData} />
        <div className="mt-4 space-y-3">
          {highlights.map((h) => {
            const isFocused = focusedHighlightId === h.id;
            return (
              <div
                key={h.id}
                id={`subrayado-${h.id}`}
                className={`card p-4 transition-shadow duration-500 ${
                  isFocused ? "ring-2 ring-gold shadow-lg shadow-gold/10" : ""
                }`}
              >
                <p className="font-serif text-lg italic leading-relaxed text-cream">“{h.text}”</p>
                {h.note && <p className="mt-2 text-sm text-cream/80">{h.note}</p>}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs text-muted">
                    {h.page != null ? `p. ${h.page}` : ""}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      className="btn-ghost inline-flex min-h-[38px] items-center gap-1.5 !px-3.5 !py-1.5 text-xs font-medium"
                      onClick={() => shareHighlight(h)}
                    >
                      <svg
                        aria-hidden
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M12 3v12" />
                        <path d="m7 8 5-5 5 5" />
                        <path d="M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" />
                      </svg>
                      Compartir
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await api.deleteHighlight(h.id);
                        loadData();
                      }}
                      className="min-h-[38px] rounded-lg px-2.5 text-xs text-muted transition hover:text-red-400"
                    >
                      Borrar
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
          {highlights.length === 0 && (
            <p className="text-sm text-muted">Aún no hay subrayados de este libro.</p>
          )}
        </div>
      </div>

      {/* Mi recorrido (G16) */}
      {sessions.length > 0 && <Recorrido sessions={sessions} />}

      {/* Sesiones del libro */}
      {sessions.length > 0 && (
        <div className="mt-8">
          <h2 className="mb-3 text-2xl text-cream">Sesiones de este libro</h2>
          <div className="space-y-2">
            {sessions.map((s) => (
              <div
                key={s.id}
                className="card flex flex-wrap items-center justify-between gap-2.5 p-3.5 text-sm"
              >
                <div>
                  <span className="font-medium text-cream">
                    {fmtMin(s.minutes)}
                    {s.pages ? ` · ${s.pages} pp` : ""}
                  </span>
                  <span className="ml-2 text-xs text-muted">
                    {s.created_at.slice(0, 10)}
                    {s.note && <span className="italic"> · {s.note}</span>}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="btn-ghost !px-3 !py-1.5 text-xs"
                    onClick={() => setSharing(sessionCard(s, book?.cover_url))}
                  >
                    Compartir sesión
                  </button>
                  <button
                    type="button"
                    className="btn-ghost !px-3 !py-1.5 text-xs"
                    onClick={() => setSharing(dayCard(sessions, s, book?.cover_url))}
                  >
                    Compartir día
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {showSave && (
        <SaveSessionModal
          manual={manualSession}
          minutes={Math.max(1, Math.round(seconds / 60))}
          bookId={id}
          onClose={() => {
            setManualSession(false);
            setShowSave(false);
          }}
          onSaved={() => {
            setManualSession(false);
            setShowSave(false);
            resetTimer();
            loadData();
            api.readingStats().catch(() => {});
          }}
        />
      )}

      {showAnalyze && (
        <AnalyzeModal bookId={id} onClose={() => setShowAnalyze(false)} onSaved={loadData} />
      )}
    </div>
  );
}

/* ---------- Mi recorrido / cronología (G16) ---------- */
function Recorrido({ sessions }: { sessions: ReadingSession[] }) {
  const sorted = [...sessions].sort((a, b) => a.created_at.localeCompare(b.created_at));
  const first = sorted[0].created_at.slice(0, 10);
  const last = sorted[sorted.length - 1].created_at.slice(0, 10);
  const t0 = new Date(first).getTime();
  const t1 = new Date(last).getTime();
  const spanDays = Math.max(1, Math.round((t1 - t0) / 86400000) + 1);
  const totalMin = sessions.reduce((a, s) => a + s.minutes, 0);
  const days = new Set(sorted.map((s) => s.created_at.slice(0, 10)));

  return (
    <div className="mt-8">
      <h2 className="mb-3 text-2xl text-cream">Mi recorrido</h2>
      <div className="card p-5">
        <div className="grid grid-cols-4 gap-2 text-center">
          <Mini label="Días" value={String(spanDays)} />
          <Mini label="Sesiones" value={String(sessions.length)} />
          <Mini label="Tiempo" value={fmtMin(totalMin)} />
          <Mini label="Días leídos" value={String(days.size)} />
        </div>
        {/* Línea de tiempo */}
        <div className="relative mt-6 h-8">
          <div className="absolute left-0 right-0 top-1/2 h-px bg-border" />
          {sorted.map((s, i) => {
            const t = new Date(s.created_at.slice(0, 10)).getTime();
            const pct = spanDays === 1 ? 50 : ((t - t0) / (t1 - t0)) * 100;
            return (
              <span
                key={i}
                title={`${s.created_at.slice(0, 10)} · ${fmtMin(s.minutes)}`}
                className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold"
                style={{ left: `${pct}%` }}
              />
            );
          })}
        </div>
        <div className="mt-2 flex justify-between text-xs text-muted">
          <span>{first}</span>
          <span>{last}</span>
        </div>
      </div>
    </div>
  );
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="font-mono text-lg text-cream">{value}</div>
      <div className="text-[10px] uppercase tracking-wide text-muted">{label}</div>
    </div>
  );
}

/* ---------- Subrayador inteligente (G11) ---------- */
function AnalyzeModal({
  bookId,
  onClose,
  onSaved,
}: {
  bookId: number;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [res, setRes] = useState<{
    subrayados: string[];
    conceptos: string[];
    idea_video: string;
    conexiones: string[];
  } | null>(null);
  const [saved, setSaved] = useState<Record<number, boolean>>({});

  async function run() {
    if (!text.trim()) return;
    setLoading(true);
    setRes(null);
    try {
      setRes(await api.highlightAnalyze(text.trim()));
    } catch (e) {
      notifyGrokError(e);
    } finally {
      setLoading(false);
    }
  }

  async function saveOne(i: number, frase: string) {
    try {
      await api.createHighlight({ book_id: bookId, text: frase });
      setSaved((s) => ({ ...s, [i]: true }));
      notifyOk("Subrayado guardado.");
      onSaved();
    } catch (e) {
      notifyGrokError(e);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto overscroll-contain bg-black/70 p-4 backdrop-blur-sm"
      style={{
        paddingTop: "max(1.5rem, calc(env(safe-area-inset-top, 0px) + 1rem))",
        paddingBottom: "max(1.5rem, calc(env(safe-area-inset-bottom, 0px) + 1rem))",
      }}
      onClick={onClose}
    >
      <div className="card w-full max-w-xl p-6" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-2xl text-cream">Analizar un pasaje</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar análisis"
            className="flex h-10 w-10 items-center justify-center rounded-full text-muted hover:text-cream"
          >
            ✕
          </button>
        </div>
        <p className="mb-3 text-sm text-muted">
          Pega un párrafo del libro y la IA te propone qué subrayar, conceptos clave, una idea de video y conexiones.
        </p>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Pega aquí el pasaje…"
          className="input min-h-[120px] resize-y font-serif"
        />
        <button
          type="button"
          onClick={run}
          disabled={loading || !text.trim()}
          className="btn-gold mt-3"
        >
          {loading ? "Analizando…" : "Analizar"}
        </button>

        {res && (
          <div className="mt-5 space-y-4">
            <div>
              <div className="mb-1 text-xs uppercase tracking-wide text-muted">Para subrayar</div>
              {res.subrayados.map((s, i) => (
                <div
                  key={i}
                  className="mb-2 flex items-start justify-between gap-3 rounded-lg border border-border bg-carbon p-3"
                >
                  <p className="font-serif italic text-cream/90">“{s}”</p>
                  <button
                    type="button"
                    onClick={() => saveOne(i, s)}
                    disabled={saved[i]}
                    className="min-h-[36px] shrink-0 px-2 text-sm text-gold disabled:text-muted"
                  >
                    {saved[i] ? "✓" : "Guardar"}
                  </button>
                </div>
              ))}
            </div>
            {res.conceptos?.length > 0 && (
              <div>
                <div className="mb-1 text-xs uppercase tracking-wide text-muted">Conceptos clave</div>
                <div className="flex flex-wrap gap-2">
                  {res.conceptos.map((c, i) => (
                    <span
                      key={i}
                      className="rounded-full border border-border px-2 py-0.5 text-sm text-cream/90"
                    >
                      {c}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {res.idea_video && (
              <div className="rounded-lg border border-gold/40 bg-gold/5 p-3">
                <div className="text-xs uppercase tracking-wide text-muted">🎬 Idea de video</div>
                <p className="mt-1 text-cream">{res.idea_video}</p>
              </div>
            )}
            {res.conexiones?.length > 0 && (
              <div>
                <div className="mb-1 text-xs uppercase tracking-wide text-muted">Conexiones</div>
                <ul className="list-inside list-disc text-sm text-cream/90">
                  {res.conexiones.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- Form de highlight ---------- */

function HighlightForm({ bookId, onSaved }: { bookId: number; onSaved: () => void }) {
  const [text, setText] = useState("");
  const [note, setNote] = useState("");
  const [page, setPage] = useState("");

  async function save() {
    if (!text.trim()) return notifyGrokError(new Error("Escribe el subrayado."));
    try {
      await api.createHighlight({
        book_id: bookId,
        text: text.trim(),
        note: note.trim() || null,
        page: page ? Number(page) : null,
      });
      setText("");
      setNote("");
      setPage("");
      notifyOk("Subrayado guardado.");
      onSaved();
    } catch (err) {
      notifyGrokError(err);
    }
  }

  return (
    <div className="card p-4">
      <textarea
        className="input min-h-[70px] resize-y font-serif"
        placeholder="Pega o escribe el pasaje…"
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <div className="mt-2 grid grid-cols-3 gap-2">
        <input
          className="input col-span-2"
          placeholder="Tu nota (opcional)"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        <input
          className="input"
          type="number"
          inputMode="numeric"
          placeholder="Pág."
          value={page}
          onChange={(e) => setPage(e.target.value)}
        />
      </div>
      <button type="button" onClick={save} className="btn-gold mt-2 w-full">
        Guardar subrayado
      </button>
    </div>
  );
}

/* ---------- Modal: guardar sesión ---------- */

function SaveSessionModal({
  minutes,
  manual,
  bookId,
  onClose,
  onSaved,
}: {
  manual: boolean;
  minutes: number;
  bookId: number;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [duration, setDuration] = useState(manual ? "" : String(minutes));
  const validDuration = Number.isSafeInteger(+duration) && +duration > 0;
  const [pages, setPages] = useState("");
  const [note, setNote] = useState("");

  async function save() {
    try {
      await api.createSession({
        book_id: bookId,
        minutes: +duration,
        pages: pages ? Number(pages) : null,
        note: note.trim() || null,
      });
      notifyOk(`Sesión de ${duration} min guardada.`);
      onSaved();
    } catch (err) {
      notifyGrokError(err);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto overscroll-contain bg-black/70 p-4 backdrop-blur-sm"
      style={{
        paddingTop: "max(2.5rem, calc(env(safe-area-inset-top, 0px) + 2rem))",
        paddingBottom: "max(1.5rem, calc(env(safe-area-inset-bottom, 0px) + 1rem))",
      }}
      onClick={onClose}
    >
      <div className="card w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-2xl text-cream">
          {manual ? "Mi lectura de hoy" : `Sesión de ${minutes} min`}
        </h2>
        <p className="mt-1 text-sm text-muted">Registra cuánto avanzaste.</p>
        {manual && (
          <label className="mt-3 block text-sm text-cream/90">
            Minutos de lectura
            <input
              className="input mt-1"
              type="number"
              min="1"
              inputMode="numeric"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
            />
          </label>
        )}
        <input
          min="0"
          inputMode="numeric"
          className="input mt-4"
          type="number"
          placeholder="Páginas leídas (opcional)"
          value={pages}
          onChange={(e) => setPages(e.target.value)}
        />
        <textarea
          className="input mt-3 min-h-[70px] resize-y"
          placeholder="¿Qué pensaste? (opcional)"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        <div className="mt-5 flex justify-end gap-3">
          <button type="button" onClick={onClose} className="btn-ghost">
            Descartar
          </button>
          <button
            type="button"
            disabled={
              !validDuration ||
              (pages !== "" && (!Number.isSafeInteger(+pages) || +pages < 0))
            }
            onClick={save}
            className="btn-gold"
          >
            Guardar sesión
          </button>
        </div>
      </div>
    </div>
  );
}
