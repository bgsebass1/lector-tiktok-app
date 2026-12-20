import { bottomNav, drawerSections } from "./nav.ts";

/** Rutas raíz principales de la barra inferior móvil. */
const PRIMARY_ROOTS = new Set(["/", "/libros", "/crear", "/estudio"]);

/** Mapa de títulos conocidos a partir de la configuración central de navegación. */
const KNOWN_TITLES: Record<string, string> = (() => {
  const map: Record<string, string> = {
    "/settings": "Configuración",
    "/settings/apariencia": "Apariencia",
    "/settings/sonidos": "Sonidos",
    "/settings/backup": "Respaldo",
    "/settings/atajos": "Atajos",
    "/branding": "Identidad",
    "/ideas": "Ideas",
    "/dialogos/nuevo": "Diálogo",
    "/flashcards/estudiar": "Estudiar",
    "/flashcards/nueva": "Flashcards",
    "/calendario/mes": "Calendario",
  };
  for (const item of bottomNav) map[item.to] = item.label;
  for (const section of drawerSections) {
    for (const item of section.items) map[item.to] = item.label;
  }
  return map;
})();

/** Normaliza una ruta eliminando barra final redundante (salvo "/"). */
export function normalizePath(pathname: string): string {
  if (!pathname || pathname === "/") return "/";
  return pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
}

/** Indica si la ruta actual corresponde a una de las pestañas principales del BottomNav. */
export function isPrimaryTabRoute(pathname: string): boolean {
  const clean = normalizePath(pathname);
  if (PRIMARY_ROOTS.has(clean)) return true;
  if (clean.startsWith("/crear/")) return true;
  return false;
}

/**
 * Determina la ruta padre lógica cuando la app se abre directamente en una subpágina
 * (p. ej. enlace profundo o PWA instalada en pantalla de inicio sin historial previo).
 */
export function resolveParentRoute(pathname: string): string {
  const clean = normalizePath(pathname);
  if (PRIMARY_ROOTS.has(clean)) return "/";

  if (clean.startsWith("/leer/")) return "/leer";
  if (clean.startsWith("/libros/")) return "/libros";
  if (clean.startsWith("/citas/")) return "/citas";
  if (clean.startsWith("/palabras/")) return "/palabras";
  if (clean.startsWith("/escribir/")) return "/escribir";
  if (clean.startsWith("/narrativas/")) return "/narrativas";
  if (clean.startsWith("/taller/")) return "/taller";
  if (clean.startsWith("/crear/")) return "/crear";
  if (clean.startsWith("/calendario/")) return "/calendario";
  if (clean.startsWith("/settings/")) return "/settings";
  if (clean === "/dialogos/nuevo" || clean === "/dialogos/cruce" || clean.startsWith("/dialogos/")) {
    return "/dialogos";
  }
  if (clean.startsWith("/flashcards/")) return "/flashcards";
  if (clean === "/flashcards" || clean === "/dialogos" || clean === "/timeline") {
    return "/estudio";
  }

  return "/";
}

/** Obtiene un título contextual breve para mostrar en el encabezado móvil en vistas secundarias. */
export function getRouteTitle(pathname: string): string | null {
  const clean = normalizePath(pathname);
  if (KNOWN_TITLES[clean]) return KNOWN_TITLES[clean];
  if (clean.startsWith("/leer/")) return "Lectura";
  if (clean.startsWith("/citas/")) return "Citas";
  if (clean.startsWith("/palabras/")) return "Palabras";
  if (clean.startsWith("/escribir/")) return "Escribir";
  if (clean.startsWith("/narrativas/")) return "Narrativa";
  if (clean.startsWith("/taller/")) return "Taller";
  if (clean.startsWith("/dialogos/")) return "Diálogo";
  if (clean.startsWith("/libros/")) return "Libro";
  return null;
}

/** Rutas donde conservar la posición de lectura incluso al volver por menú resulta útil. */
export function isReadingPositionRoute(pathname: string): boolean {
  const clean = normalizePath(pathname);
  return (
    clean === "/citas" ||
    clean === "/libros" ||
    clean === "/leer" ||
    clean.startsWith("/leer/") ||
    clean === "/palabras" ||
    clean === "/escribir" ||
    clean.startsWith("/escribir/")
  );
}

/* ---------- Bloqueo seguro y con conteo de referencias del scroll del body ---------- */

let activeLocks = 0;
let savedOverflow = "";
let savedOverscroll = "";

export function getActiveBodyLockCount(): number {
  return activeLocks;
}

export function lockBodyScroll(targetBody?: { style: { overflow: string; overscrollBehavior: string } }): () => void {
  const body = targetBody ?? (typeof document !== "undefined" ? document.body : undefined);
  if (!body) return () => {};

  if (activeLocks === 0) {
    savedOverflow = body.style.overflow;
    savedOverscroll = body.style.overscrollBehavior;
    body.style.overflow = "hidden";
    body.style.overscrollBehavior = "contain";
  }
  activeLocks += 1;

  let released = false;
  return () => {
    if (released) return;
    released = true;
    activeLocks = Math.max(0, activeLocks - 1);
    if (activeLocks === 0) {
      body.style.overflow = savedOverflow;
      body.style.overscrollBehavior = savedOverscroll;
    }
  };
}
