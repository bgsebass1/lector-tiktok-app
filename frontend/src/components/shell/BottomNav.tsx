import { NavLink } from "react-router-dom";
import { bottomNav } from "../../lib/nav";

const paths: Record<string, string> = {
  "/": "M3 10 12 3l9 7v11h-6v-7H9v7H3Z",
  "/libros": "M3 4h5v16H3z M8 4h5v16H8z M14 5l4-1 4 15-4 1z",
  "/crear": "M4 16 17 3l4 4L8 20l-5 1z M14 6l4 4",
  "/estudio": "M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5Q16 3 12 6v14",
};

/** Bottom navigation fija para móvil. Oculta en desktop. */
export default function BottomNav({ onMore }: { onMore: () => void }) {
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-border bg-carbon/95 backdrop-blur md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      {bottomNav.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          className={({ isActive }) =>
            `flex h-16 flex-col items-center justify-center gap-1.5 text-[11px] transition ${
              isActive ? "font-medium text-gold" : "text-cream/65"
            }`
          }
        >
          <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round">
            <path d={paths[item.to]} />
          </svg>
          {item.label}
        </NavLink>
      ))}
      <button onClick={onMore} className="flex h-16 flex-col items-center justify-center gap-1.5 text-[11px] text-muted">
        <span className="text-xl leading-none" aria-hidden>⋯</span>
        Más
      </button>
    </nav>
  );
}
