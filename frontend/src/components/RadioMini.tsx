import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useRadio } from "../lib/radio";

/** Mini-controles flotantes de la radio (persisten en toda la app y respetan safe-area-inset-bottom). */
export default function RadioMini() {
  const { current, playing, toggle, stop } = useRadio();
  const navigate = useNavigate();

  // Barra espaciadora = play/pausa (salvo escribiendo en un campo).
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const t = e.target as HTMLElement;
      if (e.code !== "Space" || !current) return;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      e.preventDefault();
      toggle();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [current, toggle]);

  if (!current) return null;

  return (
    <div className="mobile-floating-bottom fixed right-3 z-40 flex items-center gap-1 rounded-full border border-border bg-surface/95 px-2 py-1 shadow-xl backdrop-blur-md">
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? "Pausar radio" : "Reproducir radio"}
        className="flex h-10 w-10 items-center justify-center rounded-full text-base text-cream transition active:scale-95 hover:text-gold"
        title={playing ? "Pausar (espacio)" : "Reproducir (espacio)"}
      >
        {playing ? "⏸" : "▶"}
      </button>
      <button
        type="button"
        onClick={() => navigate("/radio")}
        className="max-w-[130px] truncate px-1.5 py-2 text-sm text-cream transition hover:text-gold"
      >
        {current.emoji} {current.name}
      </button>
      <button
        type="button"
        onClick={stop}
        aria-label="Apagar radio"
        className="flex h-10 w-10 items-center justify-center rounded-full text-muted transition active:scale-95 hover:text-rose-400"
        title="Apagar"
      >
        ✕
      </button>
    </div>
  );
}
