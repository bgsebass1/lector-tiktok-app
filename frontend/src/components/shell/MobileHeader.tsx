import { NavLink, useLocation } from "react-router-dom";
import { getRouteTitle, isPrimaryTabRoute, useSafeBack } from "../../lib/navigation";

/**
 * Header compacto para móvil (retorno contextual en modo standalone + logo + búsqueda + perfil).
 * Oculto en desktop. Respeta safe-area-inset-top/left/right en iPhone.
 */
export default function MobileHeader({ onOpenSearch }: { onOpenSearch: () => void }) {
  const location = useLocation();
  const goBack = useSafeBack();
  const showBack = !isPrimaryTabRoute(location.pathname);
  const routeTitle = showBack ? getRouteTitle(location.pathname) : null;

  return (
    <header
      className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-border bg-carbon/90 py-2.5 backdrop-blur-md md:hidden"
      style={{
        paddingTop: "calc(env(safe-area-inset-top, 0px) + 0.625rem)",
        paddingLeft: "max(1rem, calc(env(safe-area-inset-left, 0px) + 0.75rem))",
        paddingRight: "max(1rem, calc(env(safe-area-inset-right, 0px) + 0.75rem))",
      }}
    >
      <div className="flex min-w-0 items-center gap-1.5">
        {showBack && (
          <button
            type="button"
            onClick={goBack}
            aria-label="Volver a la pantalla anterior"
            className="-ml-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-cream transition active:scale-95 active:bg-surface hover:text-gold"
          >
            <svg
              aria-hidden
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m15 18-6-6 6-6" />
            </svg>
          </button>
        )}
        <NavLink to="/" className="flex min-w-0 items-center gap-2 py-1">
          <img src="/logo.svg" alt="" className="h-7 w-7 shrink-0" />
          <span className="font-serif text-xl font-semibold text-cream">Pliego</span>
          {routeTitle && (
            <span className="truncate border-l border-border pl-2 text-xs font-medium tracking-wide text-muted">
              {routeTitle}
            </span>
          )}
        </NavLink>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={onOpenSearch}
          aria-label="Buscar"
          className="flex h-11 w-11 items-center justify-center rounded-full bg-surface text-cream transition active:scale-95 hover:border-gold hover:text-gold"
        >
          <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <circle cx="10" cy="10" r="7" />
            <path d="m15 15 6 6" />
          </svg>
        </button>
        <NavLink
          to="/settings"
          aria-label="Perfil y ajustes"
          className={({ isActive }) =>
            `flex h-11 w-11 items-center justify-center rounded-full bg-surface font-serif transition active:scale-95 ${
              isActive ? "ring-1 ring-gold text-gold" : "text-gold"
            }`
          }
        >
          S
        </NavLink>
      </div>
    </header>
  );
}
