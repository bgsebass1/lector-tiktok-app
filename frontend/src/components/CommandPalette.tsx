import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { api, type SearchResult } from "../lib/api";
import { useBodyScrollLock } from "../lib/navigation";

interface Props {
  open: boolean;
  onClose: () => void;
}

/** Etiqueta + emoji por tipo de resultado. */
const TYPE_META: Record<SearchResult["type"], { label: string; icon: string }> = {
  libro: { label: "Libros", icon: "📚" },
  cita: { label: "Citas", icon: "❝" },
  palabra: { label: "Palabras", icon: "🔤" },
  idea: { label: "Ideas", icon: "✨" },
  guion: { label: "Guiones", icon: "🎬" },
  escrito: { label: "Escritos", icon: "✍️" },
  highlight: { label: "Subrayados", icon: "🖍️" },
  flashcard: { label: "Flashcards", icon: "🃏" },
  dialogo: { label: "Diálogos", icon: "🗣️" },
  recurso: { label: "Recursos", icon: "🎞️" },
  evento: { label: "Timeline", icon: "📜" },
  deseo: { label: "Quiero leer", icon: "🔖" },
  nota: { label: "Banco de ideas", icon: "🧠" },
};

/**
 * Paleta de comandos / búsqueda global (mejora transversal 1).
 * Se abre con Cmd+K o desde la lupa móvil. Adaptada al teclado virtual de iOS.
 */
export default function CommandPalette({ open, onClose }: Props) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useBodyScrollLock(open);

  // Al abrir, enfocamos el input y limpiamos.
  useEffect(() => {
    if (open) {
      setQ("");
      setResults([]);
      const id = window.setTimeout(() => inputRef.current?.focus(), 40);
      return () => window.clearTimeout(id);
    }
  }, [open]);

  // Búsqueda con debounce de 250ms.
  useEffect(() => {
    if (!q.trim()) {
      setResults([]);
      return;
    }
    const id = setTimeout(() => {
      api.search(q).then(setResults).catch(() => setResults([]));
    }, 250);
    return () => clearTimeout(id);
  }, [q]);

  // Cerrar con Escape.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    if (open) window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  function go(r: SearchResult) {
    // Si el resultado es una cita con ID, navegamos directo a su enlace profundo.
    const dest = r.type === "cita" && r.id ? `/citas/${r.id}` : r.to;
    navigate(dest);
    onClose();
  }

  // Agrupamos por tipo.
  const grouped = results.reduce<Record<string, SearchResult[]>>((acc, r) => {
    (acc[r.type] ??= []).push(r);
    return acc;
  }, {});

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[60] flex items-start justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-4 sm:pt-[10vh]"
          style={{
            paddingTop: "max(0.75rem, calc(env(safe-area-inset-top, 0px) + 0.75rem))",
            paddingBottom: "max(0.75rem, env(safe-area-inset-bottom, 0px))",
          }}
          onClick={onClose}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            className="card flex max-h-[82dvh] w-full max-w-xl flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
            initial={{ scale: 0.97, y: -8 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.97, y: -8 }}
          >
            <div className="flex items-center gap-2 pr-3">
              <input
                ref={inputRef}
                type="search"
                enterKeyHint="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Buscar libros, citas, palabras, ideas…"
                className="min-w-0 flex-1 bg-transparent px-4 py-3.5 text-base text-cream placeholder:text-muted focus:outline-none sm:px-5 sm:py-4 sm:text-lg"
              />
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar búsqueda"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm text-muted transition hover:text-cream"
              >
                ✕
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain border-t border-border">
              {q && results.length === 0 && (
                <p className="px-5 py-6 text-sm text-muted">Sin resultados para “{q}”.</p>
              )}

              {Object.entries(grouped).map(([type, items]) => {
                const meta = TYPE_META[type as SearchResult["type"]];
                return (
                  <div key={type} className="py-2">
                    <p className="px-5 py-1 text-xs uppercase tracking-wide text-muted">
                      {meta.icon} {meta.label}
                    </p>
                    {items.map((r) => (
                      <button
                        type="button"
                        key={`${r.type}-${r.id}`}
                        onClick={() => go(r)}
                        className="flex min-h-[44px] w-full flex-col justify-center px-5 py-2.5 text-left transition active:bg-carbon hover:bg-carbon sm:block"
                      >
                        <span className="text-cream">{r.title}</span>
                        {r.subtitle && (
                          <span className="text-xs text-muted sm:ml-2 sm:text-sm">{r.subtitle}</span>
                        )}
                      </button>
                    ))}
                  </div>
                );
              })}
            </div>

            <div className="hidden border-t border-border px-5 py-2 text-right font-mono text-xs text-muted sm:block">
              esc para cerrar
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
