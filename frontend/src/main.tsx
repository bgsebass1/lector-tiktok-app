import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.tsx";
import "./index.css";
import { initTheme } from "./lib/theme";

// Aplicamos el tema guardado antes de renderizar (evita parpadeo).
initTheme();

import { request } from "./lib/api";
function LibraryGate() {
  const [ready, setReady] = React.useState(false);
  const [message, setMessage] = React.useState("Abriendo biblioteca…");
  const verify = async () => {
    try {
      await request("/api/access");
      setReady(true);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "No se pudo abrir Pliego");
    }
  };
  React.useEffect(() => { void verify(); }, []);
  if (ready) return <App />;
  return <main style={{minHeight:"100dvh",background:"#191c19",color:"#f4efde",display:"grid",placeItems:"center",padding:24}}>
    <form style={{width:"100%",maxWidth:360}} onSubmit={e=>{
      e.preventDefault();
      sessionStorage.setItem("pliego.auth", String(new FormData(e.currentTarget).get("password") || "").trim());
      void verify();
    }}>
      <h1 style={{font:"48px Georgia, serif"}}>Pliego</h1>
      <p role="status" style={{margin:"18px 0"}}>{message}</p>
      <input type="password" autoComplete="current-password" name="password" aria-label="Contraseña" placeholder="Contraseña" style={{padding:14,width:"100%",borderRadius:8,color:"#151715",background:"white"}} />
      <button style={{background:"#dfca98",color:"#191c19",width:"100%",marginTop:12,padding:14,borderRadius:8}}>Abrir mi biblioteca</button>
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
