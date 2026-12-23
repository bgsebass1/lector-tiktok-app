import type { ReadingCard } from "../lib/readingCard";

export function ReadingCardView({ card, onShare }: { card: ReadingCard; onShare: () => void }) {
  const max = Math.max(1, ...(card.days ?? []).map(day => day.minutes));
  const total = (card.books ?? []).reduce((sum, book) => sum + book.minutes, 0);
  return <article className="rounded-2xl border border-border bg-surface p-4 text-cream sm:p-5">
    <div className="flex items-start gap-3">
      {card.cover && <img src={card.cover} alt="" className="w-12 shrink-0 rounded object-cover" />}
      <div className="min-w-0 flex-1">
        <p className="text-xs text-gold">{card.label}</p>
        <p className="mt-1 whitespace-pre-wrap break-words font-serif text-xl">{card.title}</p>
        {card.footer && <p className="mt-1 text-sm text-muted">{card.footer}</p>}
      </div>
    </div>
    {card.metrics && <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-2 border-t border-border pt-3">
      {card.metrics.map(([value, label]) => <div key={label}><dt className="text-xs text-muted">{label}</dt><dd className="font-mono text-xl text-cream">{value}</dd></div>)}
    </dl>}
    {card.progress && <div className="mt-3 text-xs text-muted">
      <progress aria-label="Progreso de esta sesión" className="mb-1 h-2 w-full accent-gold" max={card.progress.total} value={card.progress.end} />
      Página {card.progress.end} de {card.progress.total}
    </div>}
    {card.days && <ol className="mt-5 grid grid-cols-7 gap-1 text-center text-xs">
      {card.days.map(day => <li key={day.name}><div className="mx-auto flex h-12 w-3 items-end rounded bg-carbon">
        <div className="w-full rounded bg-gold" style={{ height: (100 * day.minutes / max) + "%" }} /></div>
        <div className="mt-1">{day.minutes}′</div><span className="text-muted">{day.name}</span></li>)}
    </ol>}
    {!!card.books?.length && <ul className="mt-4 divide-y divide-border">
      {card.books.map((book, index) => <li key={index} className="flex items-center gap-2 py-2 text-sm">
        {book.cover && <img src={book.cover} alt="" className="h-8 w-6 rounded-sm object-cover" />}
        <span className="min-w-0 flex-1 break-words">{book.title}</span>
        <span className="shrink-0 text-muted">{book.minutes} min · {total > 0 ? Math.round(book.minutes * 100 / total) : 0} %</span>
      </li>)}</ul>}
    <button className="mt-3 min-h-11 text-sm text-gold" onClick={onShare}>Compartir tarjeta</button>
  </article>;
}
