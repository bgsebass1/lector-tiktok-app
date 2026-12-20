import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import QuoteShareSheet from "../components/QuoteShareSheet";
import type { ShareableQuote } from "../lib/shareEngine";
import { api, type Quote, type Book, type QuoteVideoIdea } from "../lib/api";
import { notifyOk, notifyGrokError } from "../lib/notify";
import GrokLoading from "../components/GrokLoading";
import { useBodyScrollLock } from "../lib/navigation";

/**
 * BANCO DE CITAS (Módulo 3).
 * Grid tipo Pinterest, búsqueda, enlaces profundos (/citas/:id),
 * conversión a video con IA y estudio de compartición inspirado en Apple Music.
 */
export default function Citas() {
  const { id: routeQuoteId } = useParams<{ id?: string }>();
  const [searchParams] = useSearchParams();
  const focusedId = useMemo(() => {
    const raw = routeQuoteId ?? searchParams.get("cita");
    const n = raw ? Number(raw) : NaN;
    return Number.isSafeInteger(n) && n > 0 ? n : null;
  }, [routeQuoteId, searchParams]);

  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [highlightedId, setHighlightedId] = useState<number | null>(null);
  const scrolledToRef = useRef<number | null>(null);

  // Cita seleccionada para compartir en el estudio visual.
  const [sharingQuote, setSharingQuote] = useState<ShareableQuote | null>(null);
  // Cita seleccionada para imprimir (PDF A4).
  const [printing, setPrinting] = useState<Quote | null>(null);

  // Ideas de video generadas a partir de una cita.
  const [videoIdeas, setVideoIdeas] = useState<{ quote: Quote; ideas: QuoteVideoIdea[] } | null>(null);
  const [loadingIdeas, setLoadingIdeas] = useState(false);

  useBodyScrollLock(Boolean(showAdd || printing || loadingIdeas || videoIdeas));

  function load() {
    api.listQuotes().then(setQuotes).catch(() => {});
  }

  useEffect(() => {
    load();
    api.listBooks().then(setBooks).catch(() => {});
  }, []);

  // Si entramos por un enlace profundo (/citas/:id), desplazamos suavemente hacia la cita y la resaltamos.
  useEffect(() => {
    if (!focusedId || quotes.length === 0) return;
    if (scrolledToRef.current === focusedId) return;

    const exists = quotes.some((q) => q.id === focusedId);
    if (!exists) return;

    setSearch("");
    setHighlightedId(focusedId);
    scrolledToRef.current = focusedId;

    const raf = window.requestAnimationFrame(() => {
      const el = document.getElementById(`cita-${focusedId}`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
    });

    const timer = window.setTimeout(() => {
      setHighlightedId((prev) => (prev === focusedId ? null : prev));
    }, 4500);

    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [focusedId, quotes]);

  // Filtro por texto/autor/libro/tags.
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return quotes;
    return quotes.filter(
      (c) =>
        c.text.toLowerCase().includes(q) ||
        (c.book_author ?? "").toLowerCase().includes(q) ||
        (c.book_title ?? "").toLowerCase().includes(q) ||
        (c.tags ?? "").toLowerCase().includes(q)
    );
  }, [quotes, search]);

  function openShare(q: Quote) {
    const book = books.find((b) => b.id === q.book_id);
    setSharingQuote({
      quoteId: q.id,
      bookId: q.book_id,
      text: q.text,
      author: q.book_author ?? book?.author ?? null,
      bookTitle: q.book_title ?? book?.title ?? null,
      page: q.page,
      coverUrl: book?.cover_url ?? null,
    });
  }

  async function toVideo(quote: Quote) {
    setVideoIdeas(null);
    setLoadingIdeas(true);
    try {
      const { ideas } = await api.quoteToVideo(quote.id);
      setVideoIdeas({ quote, ideas });
    } catch (err) {
      notifyGrokError(err, () => toVideo(quote));
    } finally {
      setLoadingIdeas(false);
    }
  }

  async function remove(id: number) {
    if (!confirm("¿Borrar esta cita?")) return;
    await api.deleteQuote(id);
    load();
  }

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-4xl text-cream">Banco de citas</h1>
          <p className="mt-1 text-muted">{quotes.length} citas guardadas</p>
        </div>
        <div className="flex w-full gap-2 sm:w-auto">
          <input
            type="search"
            className="input min-w-0 flex-1 sm:w-56"
            placeholder="Buscar cita, autor…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button type="button" onClick={() => setShowAdd(true)} className="btn-gold shrink-0">
            + Cita
          </button>
        </div>
      </div>

      {/* Grid Pinterest (columnas con CSS columns) */}
      {filtered.length === 0 ? (
        <p className="text-muted">No hay citas todavía.</p>
      ) : (
        <div className="columns-1 gap-4 sm:columns-2 lg:columns-3">
          {filtered.map((q) => {
            const isFocused = highlightedId === q.id;
            return (
              <article
                key={q.id}
                id={`cita-${q.id}`}
                className={`card mb-4 break-inside-avoid p-5 transition-shadow duration-500 ${
                  isFocused ? "ring-2 ring-gold shadow-lg shadow-gold/10" : ""
                }`}
              >
                <p className="font-serif text-xl italic leading-relaxed text-cream">“{q.text}”</p>
                <div className="mt-3 text-sm text-muted">
                  {q.book_author && <span>— {q.book_author}</span>}
                  {q.book_title && <span className="italic"> · {q.book_title}</span>}
                  {q.page != null && <span className="font-mono"> · p. {q.page}</span>}
                </div>
                {q.tags && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {q.tags
                      .split(",")
                      .map((t) => t.trim())
                      .filter(Boolean)
                      .map((t) => (
                        <span
                          key={t}
                          className="rounded-full border border-border px-2.5 py-0.5 text-xs text-muted"
                        >
                          {t}
                        </span>
                      ))}
                  </div>
                )}
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openShare(q)}
                    className="btn-ghost inline-flex min-h-[38px] items-center gap-1.5 !px-3.5 !py-1.5 text-xs font-medium"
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
                    onClick={() => toVideo(q)}
                    className="btn-ghost min-h-[38px] !px-3 !py-1.5 text-xs"
                  >
                    🎬 A video
                  </button>
                  <button
                    type="button"
                    onClick={() => setPrinting(q)}
                    className="btn-ghost min-h-[38px] !px-3 !py-1.5 text-xs"
                  >
                    🖨️ Imprimir
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(q.id)}
                    className="ml-auto min-h-[38px] rounded-lg px-2.5 text-xs text-muted transition hover:text-red-400"
                  >
                    Borrar
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Estudio visual de compartir estilo Apple Music */}
      <QuoteShareSheet quote={sharingQuote} onClose={() => setSharingQuote(null)} />

      {/* Modales / paneles */}
      {showAdd && (
        <AddQuoteModal
          books={books}
          onClose={() => setShowAdd(false)}
          onSaved={() => {
            setShowAdd(false);
            load();
          }}
        />
      )}
      {printing && <PrintModal quote={printing} onClose={() => setPrinting(null)} />}

      {/* Panel de ideas de video */}
      {(loadingIdeas || videoIdeas) && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto overscroll-contain bg-black/70 p-4 backdrop-blur-sm"
          style={{
            paddingTop: "max(1rem, calc(env(safe-area-inset-top, 0px) + 1rem))",
            paddingBottom: "max(1rem, calc(env(safe-area-inset-bottom, 0px) + 1rem))",
          }}
          onClick={() => setVideoIdeas(null)}
        >
          <div className="card my-6 w-full max-w-2xl p-6" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-2xl text-cream">Ideas de video desde la cita</h2>
            {loadingIdeas ? (
              <GrokLoading />
            ) : (
              <div className="mt-4 space-y-3">
                {videoIdeas?.ideas.map((idea, i) => (
                  <div key={i} className="card p-4">
                    <p className="font-serif text-lg text-gold">{idea.titulo}</p>
                    <p className="mt-1 text-sm text-muted">{idea.angulo}</p>
                    <p className="mt-2 text-sm text-cream/90">{idea.estructura}</p>
                  </div>
                ))}
                <button type="button" onClick={() => setVideoIdeas(null)} className="btn-ghost">
                  Cerrar
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- Modal: agregar cita ---------- */

function AddQuoteModal({
  books,
  onClose,
  onSaved,
}: {
  books: Book[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [text, setText] = useState("");
  const [bookId, setBookId] = useState("");
  const [page, setPage] = useState("");
  const [tags, setTags] = useState("");

  async function save() {
    if (!text.trim()) return notifyGrokError(new Error("Escribe la cita."));
    try {
      await api.createQuote({
        text: text.trim(),
        book_id: bookId ? Number(bookId) : null,
        page: page ? Number(page) : null,
        tags: tags.trim() || null,
      });
      notifyOk("Cita guardada.");
      onSaved();
    } catch (err) {
      notifyGrokError(err);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto overscroll-contain bg-black/70 p-4 backdrop-blur-sm"
      style={{
        paddingTop: "max(2rem, calc(env(safe-area-inset-top, 0px) + 2rem))",
        paddingBottom: "max(1.5rem, calc(env(safe-area-inset-bottom, 0px) + 1.5rem))",
      }}
      onClick={onClose}
    >
      <div className="card w-full max-w-lg p-6" onClick={(e) => e.stopPropagation()}>
        <h2 className="mb-4 text-2xl text-cream">Nueva cita</h2>
        <textarea
          className="input min-h-[120px] resize-y font-serif text-lg"
          placeholder="El texto de la cita…"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <select className="input" value={bookId} onChange={(e) => setBookId(e.target.value)}>
            <option value="">Libro (opcional)</option>
            {books.map((b) => (
              <option key={b.id} value={b.id}>
                {b.title}
              </option>
            ))}
          </select>
          <input
            className="input"
            type="number"
            inputMode="numeric"
            placeholder="Página"
            value={page}
            onChange={(e) => setPage(e.target.value)}
          />
        </div>
        <input
          className="input mt-3"
          placeholder="Tags (tema, emoción, longitud)"
          value={tags}
          onChange={(e) => setTags(e.target.value)}
        />
        <div className="mt-5 flex justify-end gap-3">
          <button type="button" onClick={onClose} className="btn-ghost">
            Cancelar
          </button>
          <button type="button" onClick={save} className="btn-gold">
            Guardar
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------- Print-on-demand A4 (G19) ---------- */

const DESIGNS = ["minimalista", "manuscrito", "brutalista", "cartel"] as const;
type Design = (typeof DESIGNS)[number];

function PrintModal({ quote, onClose }: { quote: Quote; onClose: () => void }) {
  const [design, setDesign] = useState<Design>("minimalista");
  const author = quote.book_author ?? "";

  const styles: Record<
    Design,
    { page: React.CSSProperties; quote: React.CSSProperties; author: React.CSSProperties }
  > = {
    minimalista: {
      page: { background: "#fff", color: "#111", justifyContent: "center", textAlign: "center", padding: "10%" },
      quote: { fontFamily: "Cormorant Garamond, serif", fontStyle: "italic", fontSize: "3.4vw", lineHeight: 1.4 },
      author: { marginTop: "4%", fontFamily: "Inter, sans-serif", fontSize: "1.4vw", color: "#888" },
    },
    manuscrito: {
      page: { background: "#f4ecd8", color: "#3a2f1d", justifyContent: "center", textAlign: "center", padding: "12%", border: "2vw double #c9b68a", boxSizing: "border-box" },
      quote: { fontFamily: "Cormorant Garamond, serif", fontStyle: "italic", fontSize: "3.2vw", lineHeight: 1.5 },
      author: { marginTop: "5%", fontFamily: "Cormorant Garamond, serif", fontSize: "1.6vw", color: "#8a7a5c" },
    },
    brutalista: {
      page: { background: "#fff", color: "#000", justifyContent: "flex-start", textAlign: "left", padding: "8%" },
      quote: { fontFamily: "Inter, sans-serif", fontWeight: 800, fontSize: "5vw", lineHeight: 1.05, textTransform: "uppercase" },
      author: { marginTop: "6%", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: "1.6vw" },
    },
    cartel: {
      page: { background: "radial-gradient(circle at 30% 20%, #1a1a1a, #0a0a0a)", color: "#f5f0e1", justifyContent: "flex-end", textAlign: "left", padding: "10%" },
      quote: { fontFamily: "Playfair Display, serif", fontSize: "4vw", lineHeight: 1.2, color: "#f5f0e1" },
      author: { marginTop: "5%", fontFamily: "Inter, sans-serif", fontSize: "1.6vw", color: "#d4af37", letterSpacing: "0.2em", textTransform: "uppercase" },
    },
  };
  const s = styles[design];

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-start justify-center overflow-y-auto overscroll-contain bg-black/80 p-4 backdrop-blur-sm"
      style={{
        paddingTop: "max(1.5rem, calc(env(safe-area-inset-top, 0px) + 1rem))",
        paddingBottom: "max(1.5rem, calc(env(safe-area-inset-bottom, 0px) + 1rem))",
      }}
      onClick={onClose}
    >
      <div className="card w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-2xl text-cream">Imprimir cita</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar impresión"
            className="flex h-10 w-10 items-center justify-center rounded-full text-muted hover:text-cream"
          >
            ✕
          </button>
        </div>
        <div className="mb-4 flex flex-wrap gap-2">
          {DESIGNS.map((d) => (
            <button
              type="button"
              key={d}
              onClick={() => setDesign(d)}
              className={`min-h-[38px] rounded-full border px-3.5 py-1 text-sm capitalize ${
                design === d ? "border-gold text-gold" : "border-border text-muted"
              }`}
            >
              {d}
            </button>
          ))}
        </div>
        {/* Vista previa A4 (ratio 1:1.414) */}
        <div className="mx-auto w-full max-w-[280px]">
          <div className="aspect-[1/1.414] w-full overflow-hidden rounded shadow-lg">
            <div style={{ ...s.page, width: "100%", height: "100%", display: "flex", flexDirection: "column" }}>
              <div style={s.quote}>“{quote.text}”</div>
              {author && <div style={s.author}>— {author}</div>}
            </div>
          </div>
        </div>
        <button type="button" onClick={() => window.print()} className="btn-gold mt-4 w-full">
          🖨️ Imprimir / Guardar PDF
        </button>
      </div>

      {/* Página imprimible real (A4) */}
      <div
        className="print-area"
        style={{ ...s.page, width: "100%", minHeight: "100vh", display: "flex", flexDirection: "column" }}
      >
        <div
          style={{
            ...s.quote,
            fontSize:
              design === "brutalista"
                ? "9vw"
                : design === "minimalista" || design === "manuscrito"
                  ? "6vw"
                  : "7vw",
          }}
        >
          “{quote.text}”
        </div>
        {author && <div style={{ ...s.author, fontSize: "2.6vw" }}>— {author}</div>}
      </div>
    </div>
  );
}
