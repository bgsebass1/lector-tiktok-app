/**
 * Punto de entrada del backend.
 *
 * Levanta un servidor Express con CORS habilitado, inicializa la base de datos
 * SQLite y monta las tres familias de rutas: libros, ideas (Grok) y tiktok.
 */
import "dotenv/config"; // carga las variables de backend/.env
import { timingSafeEqual, createHash } from "node:crypto";
import { checkSession, issueSession, revokeSession, sessionSchema } from "./services/deviceSessions.js";
import { db, hosted, locked } from "./db.js";
import express from "express";
import cors from "cors";

import { initDb, backupDaily } from "./db.js";
import { booksRouter } from "./routes/books.js";
import { grokRouter } from "./routes/grok.js";
import { tiktokRouter } from "./routes/tiktok.js";
import { scriptsRouter } from "./routes/scripts.js";
import { studioRouter } from "./routes/studio.js";
import { quotesRouter } from "./routes/quotes.js";
import { wordsRouter } from "./routes/words.js";
import { pipelineRouter } from "./routes/pipeline.js";
import { seriesRouter } from "./routes/series.js";
import { inspirationRouter } from "./routes/inspiration.js";
import { backupRouter } from "./routes/backup.js";
import { searchRouter } from "./routes/search.js";
import { dialoguesRouter } from "./routes/dialogues.js";
import { flashcardsRouter } from "./routes/flashcards.js";
import { resourcesRouter } from "./routes/resources.js";
import { timelineRouter } from "./routes/timeline.js";
import { readingRouter } from "./routes/reading.js";
import { writingsRouter } from "./routes/writings.js";
import { wishlistRouter } from "./routes/wishlist.js";
import { constelacionRouter } from "./routes/constelacion.js";
import { shuffleRouter } from "./routes/shuffle.js";
import { notesRouter } from "./routes/notes.js";
import { oracleRouter } from "./routes/oracle.js";
import { creativeRouter } from "./routes/creative.js";
import { emotionMapRouter } from "./routes/emotionmap.js";
import { influencesRouter } from "./routes/influences.js";
import { courseRouter } from "./routes/course.js";
import { narrativesRouter } from "./routes/narratives.js";

const app = express();
const PORT = Number(process.env.PORT ?? 3001);

// Middlewares globales.
app.use(cors()); // permite que el frontend (otro puerto) consuma la API
const digest = (value: string) => createHash("sha256").update(value).digest();
if (hosted && !locked) db.exec(sessionSchema);
app.post("/api/session", express.json({ limit: "4kb" }));
app.use(async (req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  if (req.path === "/api/health" && req.method === "GET") {
    res.json({status: "ok", locked, auth: hosted});
    return;
  }
  if (!hosted) { next(); return; }
  if (locked) {
    res.status(503).json({error:"Biblioteca protegida. Configura PLIEGO_PASSWORD en Railway (mínimo 16 caracteres)."});
    return;
  }
  const header = req.get("authorization") || "";
  const password = process.env.PLIEGO_PASSWORD!;
  const login = req.path === "/api/session" && req.method === "POST";
  const supplied = login && typeof req.body?.password === "string" ? req.body.password : null;
  const owner = supplied === null
    ? timingSafeEqual(digest(header), digest("Bearer " + password))
    : timingSafeEqual(digest(supplied), digest(password));
  try {
    if (login && owner) {
      res.json(await issueSession(db, password));
      return;
    }
    if (await checkSession(db, header, password, req.path === "/api/access")) {
      if (req.path === "/api/session" && req.method === "DELETE") {
        await revokeSession(db, header, password);
        res.json({ ok: true });
        return;
      }
      if (req.path !== "/api/session") { next(); return; }
    }
  } catch (err) { next(err); return; }
  if (!owner) {
    res.status(401).json({error: login ? "Contraseña incorrecta." : "Necesitas la contraseña de Pliego."});
    return;
  }
  next();
});
app.get("/api/access", (_req, res) => { res.json({ok:true}); });
app.use(express.json({ limit: "25mb" })); // JSON en req.body (límite alto para restaurar backups)

// Creamos las tablas si no existen.
initDb();

// Backup diario de la base de datos (conserva los últimos 30).
backupDaily();

// Rutas de la aplicación.
app.use("/api/books", booksRouter);
app.use("/api/grok", grokRouter);
app.use("/api/tiktok", tiktokRouter);
app.use("/api/scripts", scriptsRouter);
app.use("/api/studio", studioRouter);
app.use("/api/quotes", quotesRouter);
app.use("/api/words", wordsRouter);
app.use("/api/pipeline", pipelineRouter);
app.use("/api/series", seriesRouter);
app.use("/api/inspiration", inspirationRouter);
app.use("/api", backupRouter); // expone /api/backup y /api/restore
app.use("/api/search", searchRouter);
app.use("/api/dialogues", dialoguesRouter);
app.use("/api/flashcards", flashcardsRouter);
app.use("/api/resources", resourcesRouter);
app.use("/api/timeline", timelineRouter);
app.use("/api/reading", readingRouter);
app.use("/api/writings", writingsRouter);
app.use("/api/wishlist", wishlistRouter);
app.use("/api/constelacion", constelacionRouter);
app.use("/api/shuffle", shuffleRouter);
app.use("/api/notes", notesRouter);
app.use("/api/oracle", oracleRouter);
app.use("/api/creative", creativeRouter);
app.use("/api/emotionmap", emotionMapRouter);
app.use("/api/influences", influencesRouter);
app.use("/api/course", courseRouter);
app.use("/api/narratives", narrativesRouter);


app.listen(PORT, () => {
  console.log(`🚀 Backend escuchando en http://localhost:${PORT}`);
});
