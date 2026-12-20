import { NavLink, useLocation } from "react-router-dom";
import { bottomNav } from "../../lib/nav";
import { isPrimaryTabRoute } from "../../lib/navigation";

const paths: Record<string, string> = {
  "/": "M3 10 12 3l9 7v11h-6v-7H9v7H3Z",
  "/libros": "M3 4h5v16H3z M8 4h5v16H8z M14 5l4-1 4 15-4 1z",
  "/crear": "M4 16 17 3l4 4L8 20l-5 1z M14 6l4 4",
  "/estudio": "M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5Q16 3 12 6v14",
};

/** Bottom navigation fija para móvil. Oculta en desktop. Respeta safe-area-inset-bottom. */
export default function BottomNav({
  onMore,
  drawerOpen = false,
}: {
  onMore: () => void;
  drawerOpen?: boolean;
}) {
  const location = useLocation();
  const inMoreSection = drawerOpen || !isPrimaryTabRoute(location.pathname);

  return (
    <nav
      aria-label="Navegación principal"
      className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-border bg-carbon/95 backdrop-blur-md md:hidden"
      style={{
        paddingBottom: "env(safe-area-inset-bottom, 0px)",
        paddingLeft: "env(safe-area-inset-left, 0px)",
        paddingRight: "env(safe-area-inset-right, 0px)",
      }}
    >
      {bottomNav.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          className={({ isActive }) =>
            `flex h-16 min-h-[44px] select-none flex-col items-center justify-center gap-1 text-[11px] transition active:scale-95 ${
              isActive && !drawerOpen ? "font-medium text-gold" : "text-cream/65"
            }`
          }
        >
          <svg
            aria-hidden
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinejoin="round"
          >
            <path d={paths[item.to]} />
          </svg>
          <span>{item.label}</span>
        </NavLink>
      ))}
      <button
        type="button"
        onClick={onMore}
        aria-expanded={drawerOpen}
        aria-label="Más secciones"
        className={`flex h-16 min-h-[44px] select-none flex-col items-center justify-center gap-1 text-[11px] transition active:scale-95 ${
          inMoreSection ? "font-medium text-gold" : "text-cream/65"
        }`}
      >
        <svg
          aria-hidden
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="currentColor"
        >
          <circle cx="5" cy="12" r="1.8" />
          <circle cx="12" cy="12" r="1.8" />
          <circle cx="19" cy="12" r="1.8" />
        </svg>
        <span>Más</span>
      </button>
    </nav>
  );
}
