import { useEffect, useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import Sidebar from "./Sidebar";
import MobileHeader from "./MobileHeader";
import BottomNav from "./BottomNav";
import MoreDrawer from "./MoreDrawer";

/**
 * Shell responsive de la app (A1).
 *  - Desktop (≥768px): sidebar fija a la izquierda.
 *  - Móvil: header compacto arriba (con safe-area-inset-top y retorno contextual)
 *           + bottom-nav (con safe-area-inset-bottom) + drawer "Más".
 */
export default function AppShell({
  children,
  onOpenSearch,
}: {
  children: ReactNode;
  onOpenSearch: () => void;
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const location = useLocation();

  // Cierra el drawer automáticamente si cambia la ruta (p. ej. gesto atrás en iOS).
  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  return (
    <div className="min-h-[100dvh] md:flex">
      <Sidebar />
      <div className="flex min-h-[100dvh] min-w-0 flex-1 flex-col">
        <MobileHeader onOpenSearch={onOpenSearch} />
        <main
          className="min-w-0 flex-1 px-4 py-6 pb-[calc(5.75rem+env(safe-area-inset-bottom,0px))] md:px-8 md:py-8 md:pb-8"
          style={{
            paddingLeft: "max(1rem, calc(env(safe-area-inset-left, 0px) + 1rem))",
            paddingRight: "max(1rem, calc(env(safe-area-inset-right, 0px) + 1rem))",
          }}
        >
          {children}
        </main>
      </div>
      <BottomNav drawerOpen={drawerOpen} onMore={() => setDrawerOpen((v) => !v)} />
      <MoreDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </div>
  );
}
