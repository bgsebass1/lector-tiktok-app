import { ReadingCardView } from "../components/ReadingCardView";
import ReadingEstimate from "../components/ReadingEstimate";
import ReadingShare from "../components/ReadingShare";
import { sessionCard, weekCard, type ReadingCard } from "../lib/readingCard";
import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { api, type Book, type ReadingProgress, type ReadingStats, type ReadingSession } from "../lib/api";
import ReadingHeatmap from "../components/ReadingHeatmap";

/** Formatea minutos como "Xh Ym". */
export function fmtMin(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? `${h}h ${m}m` : `${m}m`;
}

/**
 * LEER — hub de sesiones de lectura.
 * Stats globales + elegir libro para leer + sesiones recientes.
 */
export default function Leer() {
  const [books, setBooks] = useState<Book[]>([]);
  const [stats, setStats] = useState<ReadingStats | null>(null);
  const [sessions, setSessions] = useState<ReadingSession[]>([]);
  const [sharing, setSharing] = useState<ReadingCard | null>(null);
  const navigate = useNavigate();
  const [query] = useSearchParams();
  const [progress, setProgress] = useState<ReadingProgress[]>([]);
  const active = progress.filter(p => !p.finished);
  const week = weekCard(sessions, books);

  useEffect(() => {
    api.readingProgress().then(setProgress).catch(() => {});
    api.listBooks().then(setBooks).catch(() => {});
    api.readingStats().then(setStats).catch(() => {});
    api.listSessions().then(setSessions).catch(() => {});
  }, []);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-4xl text-cream">Leer</h1>
        <p className="mt-1 text-muted">Cronometra tu lectura y guarda lo que descubres.</p>
      </div>

      {sharing && <ReadingShare card={sharing} onClose={() => setSharing(null)} />}

      <details key={query.toString()} open={query.has("calcular")} className="my-4"><summary className="cursor-pointer py-2 text-gold">Calcular tiempo de lectura</summary><ReadingEstimate sessions={sessions} /></details>
      {!!active.length && <section className="mb-5"><h2 className="mb-2 text-2xl text-cream">Seguir leyendo</h2>
        <div className="grid gap-2 sm:grid-cols-2">{active.map(p => {
          const book = books.find(b => b.id === p.book_id);
          return book && <button key={p.book_id} onClick={() => navigate(`/leer/${p.book_id}`)} className="card flex items-center gap-3 p-3 text-left">
            {book.cover_url && <img className="h-14 w-10 rounded object-cover" src={book.cover_url} alt="" />}
            <span className="min-w-0 flex-1"><span className="block font-serif text-lg text-cream">{book.title}</span>
              <span className="text-sm text-gold">Página {p.end_page} de {p.total_pages} →</span></span>
          </button>;
        })}</div></section>}
      {/* Elegir libro */}
      <details open={!active.length} className="mb-4"><summary className="mb-3 cursor-pointer text-2xl text-cream">Elige un libro</summary>
      {books.length === 0 ? (
        <p className="text-muted">Agrega libros en la sección Libros para empezar a leer.</p>
      ) : (
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {books.map((b) => (
            <button key={b.id} onClick={() => navigate(`/leer/${b.id}`)} className="card overflow-hidden text-left transition hover:border-gold">
              <div className="flex aspect-[2/3] items-center justify-center bg-surface">
                {b.cover_url ? (
                  <img src={b.cover_url} alt={b.title} className="h-full w-full object-cover" />
                ) : (
                  <span className="text-3xl">📖</span>
                )}
              </div>
              <div className="p-2 text-xs text-cream"><span className="block truncate">{b.title}</span>
                {progress.find(p => p.book_id === b.id)?.finished === 1 && <span className="text-gold">Terminado ✓</span>}</div>
            </button>
          ))}
        </div>
      )}

      </details>
      <section className="my-6"><h2 className="mb-3 text-2xl text-cream">Tus últimos siete días</h2>
        <ReadingCardView card={week} onShare={() => setSharing(week)} /></section>

      {/* Stats */}
      <div className="mb-6 grid grid-cols-3 gap-3">
        <Stat label="Tiempo total" value={stats ? fmtMin(stats.totalMinutes) : "—"} />
        <Stat label="Sesiones" value={stats?.totalSessions ?? 0} />
        <Stat label="Libros" value={stats?.booksTouched ?? 0} />
      </div>

      {/* Heatmap anual */}
      <div className="mb-8">
        <h2 className="mb-3 text-2xl text-cream">Tu año de lectura</h2>
        <div className="card p-4">
          <ReadingHeatmap />
        </div>
      </div>

      {/* Sesiones recientes */}
      {sessions.length > 0 && (
        <div className="mt-10">
          <h2 className="mb-3 text-2xl text-cream">Sesiones recientes</h2>
          <div className="space-y-2">
            {sessions.slice(0, 8).map((s) => (
              <div key={s.id} className="card flex flex-wrap items-center justify-between gap-3 p-3 text-sm">
                <span className="text-cream">{s.book_title ?? "Lectura"}</span>
                <span className="text-muted">
                  {fmtMin(s.minutes)}{s.pages ? ` · ${s.pages} pp` : ""} · {s.created_at.slice(0, 10)}
                </span>
                <button className="btn-ghost" onClick={() => setSharing(sessionCard(s, books.find(b => b.id === s.book_id)?.cover_url))}>Compartir sesión</button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="card p-4 text-center">
      <div className="font-serif text-2xl text-cream">{value}</div>
      <div className="mt-1 text-xs uppercase tracking-wide text-muted">{label}</div>
    </div>
  );
}
