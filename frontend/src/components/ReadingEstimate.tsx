import { useState } from "react";
import type { ReadingSession } from "../lib/api";

export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!hours) return `${rest} min`;
  return rest ? `${hours} h ${rest} min` : `${hours} h`;
}

export function readingPace(sessions: ReadingSession[]): number | null {
  let pages = 0;
  let minutes = 0;
  for (const session of sessions) {
    if (session.pages != null && session.pages > 0 && session.minutes > 0) {
      pages += session.pages;
      minutes += session.minutes;
    }
  }
  return minutes > 0 ? pages * 60 / minutes : null;
}

function estimateMinutes(current: string, last: string, pace: number): number | null {
  if (current.trim() === "" || last.trim() === "") return null;
  const start = Number(current);
  const end = Number(last);
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || end < 1 || end < start) return null;
  if (start === end) return 0;
  if (!Number.isFinite(pace) || pace <= 0) return null;
  const minutes = Math.ceil((end - start) * 60 / pace);
  return Number.isSafeInteger(minutes) ? minutes : null;
}

export default function ReadingEstimate({ sessions }: { sessions: ReadingSession[] }) {
  const [current, setCurrent] = useState("");
  const [last, setLast] = useState("");
  const [paceOverride, setPaceOverride] = useState<string | null>(null);
  const measured = readingPace(sessions);
  const pace = paceOverride ?? (measured === null ? "30" : String(Number(measured.toPrecision(3))));
  const minutes = estimateMinutes(current, last, Number(pace));
  const inverted = current !== "" && last !== "" && Number(last) < Number(current);

  return (
    <section className="card mb-6 p-4 sm:p-6">
      <h2 className="text-2xl text-cream">Calcular tiempo de lectura</h2>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <label className="min-w-0 text-sm text-cream">Última página leída
          <input className="input mt-1 w-full" type="number" inputMode="numeric" min="0" step="1" placeholder="Ej. 31" value={current} onChange={(e) => setCurrent(e.target.value)} />
        </label>
        <label className="min-w-0 text-sm text-cream">Última página del libro
          <input className="input mt-1 w-full" type="number" inputMode="numeric" min="1" step="1" placeholder="Ej. 237" value={last} onChange={(e) => setLast(e.target.value)} />
        </label>
      </div>
      <label className="mt-4 block text-sm text-cream">Tu ritmo (páginas por hora)
        <input className="input mt-1 w-full" type="number" min="0" step="any" inputMode="decimal" value={pace} onChange={(e) => setPaceOverride(e.target.value)} />
      </label>
      <p className="mt-1 text-xs text-muted">
        {paceOverride !== null ? "Ritmo elegido por ti." : measured === null ? "Usamos 30 como ejemplo. Puedes ajustar el ritmo." : "Calculado con tus sesiones que tienen páginas y minutos."}
      </p>
      <p aria-live="polite" className="mt-4 font-serif text-lg text-gold">
        {inverted ? "Revisa las páginas. La última del libro debe ser igual o mayor que la leída." :
          minutes === null ? "Introduce las páginas y un ritmo válido para ver cuánto te queda." :
          minutes === 0 ? "Ya llegaste al final del libro." :
          `Te quedan ${Number(last) - Number(current)} páginas · ${formatDuration(minutes)} de lectura aprox.`}
      </p>
    </section>
  );
}
