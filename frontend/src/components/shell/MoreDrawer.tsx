import { useEffect, useRef } from "react";
import { NavLink } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { drawerSections } from "../../lib/nav";
import { useBodyScrollLock } from "../../lib/navigation";

const EASE = [0.16, 1, 0.3, 1] as const;

/**
 * Drawer lateral "Más" (móvil): desliza desde la derecha con todas las secciones.
 * Respeta safe-area-inset-top/bottom/right, bloquea el scroll del fondo de forma segura
 * y permite cerrarlo deslizando hacia la derecha.
 */
export default function MoreDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const listRef = useRef<HTMLDivElement>(null);

  useBodyScrollLock(open);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    if (open) window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  // Centra suavemente la opción activa cuando se abre el menú.
  useEffect(() => {
    if (!open) return;
    const id = window.requestAnimationFrame(() => {
      const active = listRef.current?.querySelector('[aria-current="page"]');
      if (active instanceof HTMLElement) {
        active.scrollIntoView({ block: "nearest" });
      }
    });
    return () => window.cancelAnimationFrame(id);
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Menú de secciones">
          <motion.div
            className="absolute inset-0 bg-black/65 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={onClose}
          />
          <motion.aside
            className="absolute inset-y-0 right-0 flex w-80 max-w-[86vw] flex-col border-l border-border bg-carbon shadow-2xl"
            style={{
              paddingRight: "env(safe-area-inset-right, 0px)",
            }}
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.28, ease: EASE }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={{ left: 0, right: 0.45 }}
            onDragEnd={(_, info) => {
              if (info.offset.x > 72 || info.velocity.x > 420) {
                onClose();
              }
            }}
          >
            <div
              className="flex items-center justify-between border-b border-border px-5 pb-3.5"
              style={{ paddingTop: "calc(env(safe-area-inset-top, 0px) + 0.875rem)" }}
            >
              <span className="font-serif text-xl font-semibold text-cream">Más en Pliego</span>
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar menú"
                className="flex h-11 w-11 items-center justify-center rounded-full text-muted transition active:scale-95 active:bg-surface hover:text-cream"
              >
                ✕
              </button>
            </div>
            <div
              ref={listRef}
              className="flex-1 overflow-y-auto overscroll-contain px-3 pt-3"
              style={{ paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 1.5rem)" }}
            >
              {drawerSections.map((section) => (
                <div key={section.title} className="mb-4">
                  <p className="px-3 pb-1.5 pt-2 text-[11px] font-medium uppercase tracking-wider text-muted">
                    {section.title}
                  </p>
                  <ul className="space-y-0.5">
                    {section.items.map((item) => (
                      <li key={item.to}>
                        <NavLink
                          to={item.to}
                          onClick={onClose}
                          className={({ isActive }) =>
                            `flex min-h-[44px] items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition active:scale-[0.99] ${
                              isActive ? "bg-surface font-medium text-gold" : "text-cream hover:bg-surface/60"
                            }`
                          }
                        >
                          <span className="w-5 text-center text-base" aria-hidden>
                            {item.icon}
                          </span>
                          <span className="truncate">{item.label}</span>
                        </NavLink>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
