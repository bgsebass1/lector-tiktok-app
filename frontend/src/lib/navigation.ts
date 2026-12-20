import { useCallback, useEffect } from "react";
import { useLocation, useNavigate, useNavigationType } from "react-router-dom";
import {
  getActiveBodyLockCount,
  getRouteTitle,
  isPrimaryTabRoute,
  isReadingPositionRoute,
  lockBodyScroll,
  normalizePath,
  resolveParentRoute,
} from "./navigationCore";

export {
  getRouteTitle,
  isPrimaryTabRoute,
  isReadingPositionRoute,
  lockBodyScroll,
  normalizePath,
  resolveParentRoute,
};

let internalNavCount = 0;

/** ¿Existe una entrada anterior real dentro de la sesión de Pliego? */
export function canGoBackInApp(): boolean {
  if (typeof window === "undefined") return false;
  const idx = (window.history.state as { idx?: unknown } | null)?.idx;
  if (typeof idx === "number" && idx > 0) return true;
  return internalNavCount > 0;
}

/**
 * Hook de retorno seguro para móvil y modo standalone en iOS.
 * Si hay historial dentro de Pliego, retrocede conservando la posición previa;
 * si no lo hay (entrada directa / PWA recién abierta), navega a la ruta padre lógica.
 */
export function useSafeBack(explicitFallback?: string) {
  const navigate = useNavigate();
  const location = useLocation();

  return useCallback(() => {
    if (canGoBackInApp()) {
      navigate(-1);
    } else {
      const target = explicitFallback ?? resolveParentRoute(location.pathname);
      navigate(target, { replace: true });
    }
  }, [explicitFallback, location.pathname, navigate]);
}

/** Hook que bloquea el desplazamiento de fondo mientras un panel/modal está abierto y garantiza su liberación. */
export function useBodyScrollLock(locked: boolean): void {
  useEffect(() => {
    if (!locked) return;
    return lockBodyScroll();
  }, [locked]);
}

/* ---------- Persistencia de posición de lectura y restauración de scroll ---------- */

const SCROLL_STORAGE_KEY = "pliego.scroll.v1";
const MAX_STORED_ENTRIES = 60;

type ScrollMap = Record<string, number>;

function readScrollMap(): ScrollMap {
  if (typeof sessionStorage === "undefined") return {};
  try {
    const raw = sessionStorage.getItem(SCROLL_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? (parsed as ScrollMap) : {};
  } catch {
    return {};
  }
}

function writeScrollMap(map: ScrollMap): void {
  if (typeof sessionStorage === "undefined") return;
  try {
    const keys = Object.keys(map);
    if (keys.length > MAX_STORED_ENTRIES) {
      const trimmed: ScrollMap = {};
      for (const k of keys.slice(keys.length - MAX_STORED_ENTRIES)) {
        trimmed[k] = map[k];
      }
      sessionStorage.setItem(SCROLL_STORAGE_KEY, JSON.stringify(trimmed));
      return;
    }
    sessionStorage.setItem(SCROLL_STORAGE_KEY, JSON.stringify(map));
  } catch {
    /* sessionStorage puede estar restringido en modo privado estricto */
  }
}

/**
 * Componente global de navegación:
 *  - Registra desplazamientos por entrada de historial (`location.key`) y rutas de lectura.
 *  - Al retroceder (`POP`), restaura la posición exacta incluso tras hidratar datos asíncronos.
 *  - Al avanzar (`PUSH`), sube al inicio salvo que exista un objetivo profundo (`/citas/:id`, `?subrayado=`).
 */
export function ScrollManager() {
  const location = useLocation();
  const navType = useNavigationType();

  useEffect(() => {
    if (navType === "PUSH") {
      internalNavCount += 1;
    } else if (navType === "POP" && internalNavCount > 0) {
      internalNavCount -= 1;
    }
  }, [location.key, navType]);

  useEffect(() => {
    const entryKey = `key:${location.key}`;
    const pathKey = `path:${normalizePath(location.pathname)}`;
    let rafId = 0;

    const persist = () => {
      rafId = 0;
      if (getActiveBodyLockCount() > 0) return;
      const y = Math.max(0, Math.round(window.scrollY));
      const map = readScrollMap();
      map[entryKey] = y;
      if (isReadingPositionRoute(location.pathname)) {
        map[pathKey] = y;
      }
      writeScrollMap(map);
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(persist);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
    };
  }, [location.key, location.pathname]);

  useEffect(() => {
    const hasDeepTarget =
      /^\/citas\/\d+$/.test(normalizePath(location.pathname)) ||
      location.search.includes("cita=") ||
      location.search.includes("subrayado=") ||
      Boolean(location.hash);

    if (hasDeepTarget) return;

    const map = readScrollMap();
    const entryKey = `key:${location.key}`;
    const pathKey = `path:${normalizePath(location.pathname)}`;

    const targetY =
      navType === "POP"
        ? (map[entryKey] ?? (isReadingPositionRoute(location.pathname) ? map[pathKey] : 0) ?? 0)
        : 0;

    if (targetY <= 0) {
      window.scrollTo({ top: 0, left: 0, behavior: "auto" });
      return;
    }

    let cancelled = false;
    let attempts = 0;
    const cancel = () => {
      cancelled = true;
    };

    window.addEventListener("touchstart", cancel, { passive: true, once: true });
    window.addEventListener("wheel", cancel, { passive: true, once: true });

    const tryRestore = () => {
      if (cancelled) return;
      window.scrollTo({ top: targetY, left: 0, behavior: "auto" });
      attempts += 1;
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      if (attempts < 8 && maxScroll < targetY && Math.abs(window.scrollY - targetY) > 24) {
        window.setTimeout(tryRestore, 60);
      }
    };

    const id = window.requestAnimationFrame(tryRestore);
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(id);
      window.removeEventListener("touchstart", cancel);
      window.removeEventListener("wheel", cancel);
    };
  }, [location.hash, location.key, location.pathname, location.search, navType]);

  return null;
}
