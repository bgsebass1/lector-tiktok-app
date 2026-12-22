import { useEffect, useRef, type ReactNode } from "react";

/** El diálogo nativo mantiene el foco dentro de la ficha y lo devuelve al cerrar. */
export default function LibrarySheet({ children, label, onClose }: {
  children: ReactNode; label: string; onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = overflow;
    };
  }, []);
  return <dialog ref={ref} aria-label={label} className="library-sheet" onCancel={e => { e.preventDefault(); onClose(); }}
    onClick={e => {
      if (e.target !== e.currentTarget) return;
      const bounds = e.currentTarget.getBoundingClientRect();
      if (e.clientX < bounds.left || e.clientX > bounds.right || e.clientY < bounds.top || e.clientY > bounds.bottom) onClose();
    }}>
    {children}
  </dialog>;
}
