import LibrarySheet from "./LibrarySheet";
import { useEffect, useState } from "react";
import { api, type Book, type BookInput, type CoverOption } from "../lib/api";

interface Props {
  /** Si se pasa, el modal edita ese libro en vez de crear uno nuevo. */
  book?: Book;
  onClose: () => void;
  /** Se llama tras guardar con éxito (para refrescar la lista). */
  onSaved: () => void;
}

/**
 * Modal para agregar o editar un libro.
 *
 * Flujo de "agregar":
 *  1. Escribes título + autor y pulsas "Buscar carátulas".
 *  2. Open Library devuelve opciones; eliges una con click.
 *  3. Completas año, rating, temas, fecha y notas.
 *  4. Guardas.
 */
export default function AddBookModal({ book, onClose, onSaved }: Props) {
  const isEditing = Boolean(book);

  const key = `pliego.book.form.${book?.id ?? "new"}`;
  const initial = { title: book?.title ?? "", author: book?.author ?? "", year: String(book?.year ?? ""),
    coverUrl: book?.cover_url ?? null, rating: String(book?.rating ?? ""), themes: book?.themes ?? "",
    readDate: book?.read_date ?? "", notes: book?.notes ?? "" };
  const [form, setForm] = useState(() => {
    try {
      const draft = JSON.parse(sessionStorage.getItem(key) ?? "null");
      if (draft && draft.base === JSON.stringify(initial) && draft.fields &&
          Object.keys(initial).every(k => typeof draft.fields[k] === "string" || (k === "coverUrl" && draft.fields[k] === null))) {
        return draft.fields as typeof initial;
      }
    } catch { /* El formulario funciona sin almacenamiento local. */ }
    return initial;
  });
  const { title, author, year, coverUrl, rating, themes, readDate, notes } = form;
  const base = JSON.stringify(initial);
  useEffect(() => {
    try {
      if (JSON.stringify(form) === base) sessionStorage.removeItem(key);
      else sessionStorage.setItem(key, JSON.stringify({ base, fields: form }));
    } catch { /* Almacenamiento opcional. */ }
  }, [key, base, form]);
  function field<K extends keyof typeof initial>(name: K, value: typeof initial[K]) {
    setForm(prev => ({ ...prev, [name]: value }));
  }
  function clearDraft() {
    try { sessionStorage.removeItem(key); } catch { /* Almacenamiento opcional. */ }
  }

  // Estado de la búsqueda de carátulas.
  const [covers, setCovers] = useState<CoverOption[]>([]);
  const [searching, setSearching] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /** Busca carátulas en Open Library. */
  async function handleSearch() {
    if (!title.trim()) {
      setError("Escribe al menos el título para buscar.");
      return;
    }
    setError(null);
    setSearching(true);
    try {
      const results = await api.searchCovers(title.trim(), author.trim());
      setCovers(results);
      if (results.length === 0) {
        setError("No se encontraron carátulas. Puedes guardar el libro igual.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al buscar.");
    } finally {
      setSearching(false);
    }
  }

  /** Al elegir una carátula, también autocompletamos año si está vacío. */
  function selectCover(option: CoverOption) {
    field("coverUrl", option.coverL);
    if (!year && option.year) field("year", String(option.year));
  }

  /** Guarda (crea o actualiza) el libro. */
  async function handleSave() {
    if (!title.trim() || !author.trim()) {
      setError("El título y el autor son obligatorios.");
      return;
    }
    setError(null);
    setSaving(true);

    const payload: BookInput = {
      title: title.trim(),
      author: author.trim(),
      year: year ? Number(year) : null,
      cover_url: coverUrl,
      rating: rating ? Number(rating) : null,
      themes: themes.trim() || null,
      read_date: readDate || null,
      notes: notes.trim() || null,
    };

    try {
      if (isEditing && book) {
        await api.updateBook(book.id, payload);
      } else {
        await api.createBook(payload);
      }
      clearDraft();
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al guardar.");
      setSaving(false);
    }
  }

  function close() {
    if (saving) return;
    if (isEditing && JSON.stringify(form) !== base) {
      void handleSave();
    } else {
      onClose();
    }
  }

  return (
    <LibrarySheet label={isEditing ? "Editar libro" : "Agregar libro"} onClose={close}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-2xl text-cream">
            {isEditing ? "Editar libro" : "Agregar libro"}
          </h2>
          <button onClick={close} disabled={saving} aria-label={isEditing ? "Guardar y cerrar formulario" : "Cerrar formulario"} className="h-11 w-11 text-muted hover:text-cream">
            ✕
          </button>
        </div>

        <fieldset disabled={saving} className="min-w-0">
        {/* Título + autor + buscar */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <input
            className="input"
            placeholder="Título"
            value={title}
            onChange={(e) => field("title", e.target.value)}
          />
          <input
            className="input"
            placeholder="Autor"
            value={author}
            onChange={(e) => field("author", e.target.value)}
          />
        </div>
        <button
          onClick={handleSearch}
          disabled={searching}
          className="btn-ghost mt-3"
        >
          {searching ? "Buscando…" : "🔍 Buscar carátulas"}
        </button>

        {/* Galería de carátulas encontradas */}
        {covers.length > 0 && (
          <div className="mt-4">
            <p className="mb-2 text-sm text-muted">
              Elige una carátula (click):
            </p>
            <div className="grid grid-cols-4 gap-3 sm:grid-cols-6">
              {covers.map((c) => (
                <button
                  key={c.coverId}
                  onClick={() => selectCover(c)}
                  className={`overflow-hidden rounded-md border-2 transition ${
                    coverUrl === c.coverL
                      ? "border-gold"
                      : "border-transparent hover:border-muted"
                  }`}
                >
                  <img
                    src={c.coverM}
                    alt={c.title}
                    className="aspect-[2/3] w-full object-cover"
                    loading="lazy"
                  />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Vista previa de la carátula elegida */}
        {coverUrl && (
          <div className="mt-4 flex items-center gap-3">
            <img
              src={coverUrl}
              alt="Carátula elegida"
              className="h-24 rounded-md border border-border object-cover"
            />
            <button
              onClick={() => field("coverUrl", null)}
              className="text-sm text-muted hover:text-cream"
            >
              Quitar carátula
            </button>
          </div>
        )}

        {/* Detalles: año, rating, fecha, temas, notas */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs text-muted">Año</label>
            <input
              className="input"
              type="number"
              placeholder="1949"
              value={year}
              onChange={(e) => field("year", e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-muted">Rating (1-10)</label>
            <input
              className="input"
              type="number"
              min={1}
              max={10}
              placeholder="8"
              value={rating}
              onChange={(e) => field("rating", e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-muted">
              Fecha de lectura
            </label>
            <input
              className="input"
              type="date"
              value={readDate}
              onChange={(e) => field("readDate", e.target.value)}
            />
          </div>
        </div>

        <div className="mt-3">
          <label className="mb-1 block text-xs text-muted">
            Temas / etiquetas (separados por comas)
          </label>
          <input
            className="input"
            placeholder="filosofía, lenguaje, lógica"
            value={themes}
            onChange={(e) => field("themes", e.target.value)}
          />
        </div>

        <div className="mt-3">
          <label className="mb-1 block text-xs text-muted">Notas</label>
          <textarea
            className="input min-h-[90px] resize-y"
            placeholder="Qué me pareció, ideas para un video, citas…"
            value={notes}
            onChange={(e) => field("notes", e.target.value)}
          />
        </div>

        </fieldset>
        {error && <p className="mt-3 text-sm text-red-400">{error}</p>}

        {/* Acciones */}
        <div className="mt-5 flex justify-end gap-3">
          <button onClick={() => { clearDraft(); onClose(); }} disabled={saving} className="btn-ghost">
            Cancelar
          </button>
          <button onClick={handleSave} disabled={saving} className="btn-gold">
            {saving ? "Guardando…" : isEditing ? "Guardar cambios" : "Guardar libro"}
          </button>
        </div>
    </LibrarySheet>
  );
}
