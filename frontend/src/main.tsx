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
  const [message, setMessage] = React.useState("Abriendo biblioteca…");
  const [busy, setBusy] = React.useState(true);
  const [attempt, retry] = React.useReducer(n => n + 1, 0);
  React.useEffect(() => {
    setBusy(true);
    let active = true;
    const lock = () => { setReady(false); setMessage("Escribe tu contraseña para abrir Pliego."); };
    const storage = (e: StorageEvent) => {
      if ((!e.key || e.key === "pliego.deviceSession") && !currentAuth()) lock();
    };
    window.addEventListener("pliego-locked", lock);
    window.addEventListener("storage", storage);
    request("/api/access").then(() => { if (active) setReady(true); })
      .catch(e => { if (active) setMessage(e.message); })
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
  return <main style={{minHeight:"100dvh",background:"#191c19",color:"#f4efde",display:"grid",placeItems:"center",padding:24}}>
    <form style={{width:"100%",maxWidth:360}} onSubmit={async e=>{
      e.preventDefault();
      if (busy) return;
      const data = new FormData(e.currentTarget);
      setBusy(true);
      try {
        await openSession(String(data.get("password") || "").trim(), data.has("remember"));
        await request("/api/access");
        setReady(true);
      } catch (err) {
        setMessage(err instanceof Error ? err.message : "No se pudo abrir Pliego.");
      } finally { setBusy(false); }
    }}>
      <h1 style={{font:"48px Georgia, serif"}}>Pliego</h1>
      <p role="status" style={{margin:"18px 0"}}>{message}</p>
      <input type="text" className="sr-only" autoComplete="username" name="username" value="Pliego" readOnly />
      <input required type="password" autoComplete="current-password" name="password" aria-label="Contraseña" placeholder="Contraseña" style={{padding:14,width:"100%",borderRadius:8,color:"#151715",background:"white"}} />
      <label style={{display:"flex",alignItems:"center",gap:10,marginTop:16}}>
        <input type="checkbox" name="remember" defaultChecked /> Mantener mi sesión iniciada en este dispositivo
      </label>
      <button disabled={busy} style={{background:"#dfca98",color:"#191c19",width:"100%",marginTop:12,padding:14,borderRadius:8}}>Abrir mi biblioteca</button>
    </form>
  </main>;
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
