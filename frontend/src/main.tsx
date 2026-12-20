import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.tsx";
import "./index.css";
import { initTheme } from "./lib/theme";

// Aplicamos el tema guardado antes de renderizar (evita parpadeo).
initTheme();

import { openSession, currentAuth, request } from "./lib/api";
function LibraryGate() {
  const [ready, setReady] = React.useState(false);
  const [message, setMessage] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const [visible, setVisible] = React.useState(false);
  const [busy, setBusy] = React.useState(true);
  const [attempt, retry] = React.useReducer(n => n + 1, 0);
  React.useEffect(() => {
    setBusy(true);
    let active = true;
    const lock = () => { setReady(false); setMessage(""); };
    const storage = (e: StorageEvent) => {
      if ((!e.key || e.key === "pliego.deviceSession") && !currentAuth()) lock();
    };
    window.addEventListener("pliego-locked", lock);
    window.addEventListener("storage", storage);
    const saved = currentAuth();
    request("/api/access").then(() => { if (active) setReady(true); })
      .catch(() => { if (active && saved && !currentAuth()) setMessage("Tu sesión caducó. Vuelve a entrar."); })
      .finally(() => { if (active) setBusy(false); });
    return () => {
      active = false;
      window.removeEventListener("pliego-locked", lock);
      window.removeEventListener("storage", storage);
    };
  }, [attempt]);
  if (ready) return <App />;
  if (busy || currentAuth()) return (
    <main className="grid min-h-[100dvh] place-items-center bg-carbon p-6 text-center text-cream">
      <div>
        <img src="/logo.svg" alt="" className="mx-auto h-16 w-16" />
        <h1 className="my-4 font-serif text-4xl">Pliego</h1>
        {busy ? <p role="status">Abriendo biblioteca…</p> : <>
          <p role="status">No se pudo conectar con tu biblioteca. Tu sesión sigue guardada.</p>
          <button className="btn-gold mt-4" onClick={retry}>Reintentar</button>
        </>}
      </div>
    </main>
  );
  return (
    <main className="library-login grid min-h-[100dvh] place-items-center px-6 py-12">
      <form className="w-full max-w-sm" onSubmit={async e => {
        e.preventDefault();
        if (sending) return;
        const data = new FormData(e.currentTarget);
        const password = String(data.get("password") ?? "");
        if (!password.trim()) {
          setMessage("Escribe la contraseña de tu biblioteca.");
          return;
        }
        setSending(true);
        setMessage("");
        try {
          await openSession(password.trim(), data.has("remember"));
          setReady(true);
        } catch (err) {
          setMessage(err instanceof TypeError ? "No se pudo conectar. Revisa tu conexión e inténtalo de nuevo." :
            err instanceof Error ? err.message : "No se pudo abrir Pliego.");
        } finally { setSending(false); }
      }}>
        <div className="mb-10 text-center">
          <img src="/logo.svg" alt="" className="mx-auto h-20 w-20" />
          <h1 className="mt-2 font-serif text-6xl tracking-tight">Pliego</h1>
          <p className="mt-3 text-sm text-cream/70">Tu biblioteca personal</p>
        </div>
        <input type="text" className="sr-only" autoComplete="username" name="username" value="Pliego" readOnly />
        <label htmlFor="library-key" className="text-sm font-medium">Contraseña</label>
        <div className="mt-2 flex items-center rounded-2xl border border-cream/20 bg-surface focus-within:border-gold">
          <input required id="library-key" type={visible ? "text" : "password"} autoComplete="current-password"
            autoCapitalize="none" spellCheck={false} name="password" placeholder="Tu contraseña"
            className="min-w-0 flex-1 bg-transparent p-4 text-base outline-none"
            onInput={() => setMessage("")} />
          <button type="button" className="p-4 text-sm text-gold" aria-pressed={visible}
            onClick={() => setVisible(!visible)}>{visible ? "Ocultar" : "Mostrar"}</button>
        </div>
        {message && <p role="alert" className="mt-3 text-sm text-cream">{message}</p>}
        <label className="my-4 flex min-h-11 items-center justify-between gap-3 text-sm">
          Mantener mi sesión iniciada
          <input type="checkbox" name="remember" defaultChecked className="library-switch" />
        </label>
        <button disabled={sending} className="btn-gold w-full !rounded-2xl !py-4">
          {sending ? "Abriendo…" : "Abrir mi biblioteca"}
        </button>
      </form>
    </main>
  );
}

// Montamos la app dentro de <BrowserRouter> para tener navegación por rutas.
ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <LibraryGate />
    </BrowserRouter>
  </React.StrictMode>
);

// Registro del service worker (PWA). Solo en producción: en desarrollo
// interferiría con el HMR de Vite. La instalación real ("Añadir a pantalla de
// inicio") requiere HTTPS o localhost — se verifica en el build/deploy.
if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("/sw.js")
      .catch((err) => console.warn("No se pudo registrar el service worker:", err));
  });
}
