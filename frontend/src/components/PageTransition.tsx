import { motion } from "framer-motion";
import type { ReactNode } from "react";

/**
 * Envoltorio de transición de página.
 * Usamos transición de opacidad pura sin `transform` vertical (`y`) para que los
 * modales y vistas `position: fixed` dentro de cada página se anclen siempre al
 * viewport real del iPhone (un ancestro con `transform` rompe `position: fixed` en WebKit).
 */
export default function PageTransition({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
      className="min-w-0"
    >
      {children}
    </motion.div>
  );
}
