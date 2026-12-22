import { useState, type FormEvent } from "react";
import { api, type BookConsultation, type WishItem } from "../lib/api";

export default function BookConsult({ items, onAdded }: { items: WishItem[]; onAdded: (item: WishItem) => void }) {
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [result, setResult] = useState<BookConsultation | null>(null);
  const [busy, setBusy] = useState<"consult" | "save" | null>(null);
  const [error, setError] = useState("");
  async function consult(e: FormEvent) {
    e.preventDefault();
    if (!title.trim() || busy) return;
    setBusy("consult");
    setResult(null);
    setError("");
    try { setResult(await api.consultBook(title.trim(), author.trim())); }
    catch (err) { setError(err instanceof Error ? err.message : "No se pudo consultar el libro."); }
    finally { setBusy(null); }
  }
  const book = result && !("clarify" in result) ? result : null;
  const listed = book && items.some(i => i.title.toLowerCase() === book.title.toLowerCase() && i.author.toLowerCase() === book.author.toLowerCase());
  async function save() {
    if (!book || busy || listed) return;
    setBusy("save");
    setError("");
    try { onAdded(await api.addWish({ title: book.title, author: book.author, reason: book.reason, source: "ia" })); }
    catch (err) { setError(err instanceof Error ? err.message : "No se pudo añadir a la lista."); }
    finally { setBusy(null); }
  }
  return <section className="card mb-6 p-4 sm:p-6" aria-labelledby="consult-heading">
    <h2 id="consult-heading" className="text-2xl text-cream">¿Me gustará este libro?</h2>
    <form onSubmit={consult} className="mt-4 grid gap-3 sm:grid-cols-2">
      <label className="text-sm text-muted">Título
        <input className="input mt-1" required maxLength={250} value={title} disabled={!!busy}
          onChange={e => { setTitle(e.target.value); setResult(null); setError(""); }} />
      </label>
      <label className="text-sm text-muted">Autor (opcional)
        <input className="input mt-1" maxLength={200} value={author} disabled={!!busy}
          onChange={e => { setAuthor(e.target.value); setResult(null); setError(""); }} />
      </label>
      <button className="btn-ghost sm:justify-self-start" disabled={!!busy || !title.trim()}>
        {busy === "consult" ? "Consultando…" : "Consultar sin spoilers"}
      </button>
    </form>
    {error && <p role="alert" className="mt-3 text-cream">{error}</p>}
    <div aria-live="polite">
      {result && "clarify" in result && <p className="mt-4 text-cream">{result.clarify}</p>}
      {book && <article className="mt-5 space-y-3 border-t border-border pt-4">
        <header><h3 className="text-2xl text-cream">{book.title}</h3><p className="text-sm text-muted">{book.author}</p></header>
        <p className="font-serif text-lg leading-relaxed">{book.premise}</p>
        <div><h4 className="font-medium text-gold">{({ "Sí": "Te lo recomiendo", "No": "Probablemente no sea para ti", "Con reservas": "Te lo recomiendo con reservas", "Sin datos": "Aún faltan pistas sobre tus gustos" })[book.verdict]}</h4>
          <p className="mt-1 text-sm leading-relaxed text-cream/85">{book.reason}</p></div>
        <button className="btn-gold" disabled={!!busy || !!listed} onClick={save}>{listed ? "En tu lista" : busy === "save" ? "Guardando…" : "Añadir a Quiero leer"}</button>
      </article>}
    </div>
  </section>;
}
