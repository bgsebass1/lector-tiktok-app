/** Utilidades para detectar el modo PWA (standalone), capacidades móviles y plataforma. */

/** ¿La app corre instalada (standalone / fullscreen), no dentro de una pestaña del navegador? */
export const isStandalone = (): boolean => {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia?.("(display-mode: standalone)").matches === true ||
    window.matchMedia?.("(display-mode: fullscreen)").matches === true ||
    // iOS Safari expone navigator.standalone cuando se abre desde la pantalla de inicio.
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
};

/**
 * ¿El dispositivo es iOS / iPadOS (iPhone, iPad, iPod)?
 * Incluye iPadOS 13+, que reporta "Macintosh" en userAgent con pantalla táctil.
 */
export const isIOS = (): boolean => {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  if (/iPad|iPhone|iPod/.test(ua)) return true;
  return /Macintosh/.test(ua) && typeof navigator.maxTouchPoints === "number" && navigator.maxTouchPoints > 1;
};

/** ¿El dispositivo es Android? */
export const isAndroid = (): boolean => {
  if (typeof navigator === "undefined") return false;
  return /Android/i.test(navigator.userAgent || "");
};
