/**
 * Rutas de LECTURA: sesiones (cronómetro) + highlights (anotaciones).
 *
 *  GET    /api/reading/stats                 -> { totalMinutes, totalSessions, booksTouched }
 *  GET    /api/reading/sessions[?bookId=]    -> sesiones (con título del libro)
 *  POST   /api/reading/sessions              -> guarda una sesión
 *  DELETE /api/reading/sessions/:id          -> borra una sesión
 *  GET    /api/reading/highlights[?bookId=]  -> highlights (con título del libro)
 *  POST   /api/reading/highlights            -> guarda un highlight
 *  DELETE /api/reading/highlights/:id        -> borra un highlight
 */
import { Router, type Request, type Response } from "express";
import { db } from "../db.js";

export const readingRouter = Router();

// A checkpoint with a duration is also a session. Negative IDs keep these
// entries distinct from existing timer sessions, including in older clients.
const sessionRows = `(
  SELECT id, book_id, minutes, pages, note, created_at,
         NULL AS start_page, NULL AS end_page, NULL AS total_pages, 0 AS finished
    FROM reading_sessions
  UNION ALL
  SELECT -id, book_id, minutes, end_page - start_page, note, created_at,
         start_page, end_page, total_pages, finished
    FROM reading_checkpoints WHERE minutes IS NOT NULL
)`;

readingRouter.get("/progress", (req: Request, res: Response) => {
  if (req.query.bookId != null) {
    return res.json(db.prepare("SELECT * FROM reading_checkpoints WHERE book_id = ? ORDER BY id DESC").all(Number(req.query.bookId)));
  }
  const rows = db.prepare(`
    SELECT * FROM reading_checkpoints WHERE id IN
      (SELECT MAX(id) FROM reading_checkpoints GROUP BY book_id)
    ORDER BY id DESC`).all();
  return res.json(rows);
});

readingRouter.post("/progress", (req: Request, res: Response) => {
  const { book_id, previous_id, request_key, start_page, end_page, total_pages,
    finished, minutes = null, note = null } = req.body ?? {};
  if (![book_id, previous_id, start_page, end_page, total_pages].every(Number.isSafeInteger) ||
      book_id < 1 || previous_id < 0 || start_page < 0 || end_page < start_page ||
      total_pages < 1 || end_page > total_pages || typeof finished !== "boolean" ||
      (finished && end_page !== total_pages) ||
      (minutes !== null && (!Number.isSafeInteger(minutes) || minutes <= 0)) ||
      (note !== null && typeof note !== "string") ||
      typeof request_key !== "string" || !/^[a-zA-Z0-9-]{16,64}$/.test(request_key)) {
    return res.status(400).json({ error: "Revisa el rango de páginas y los minutos de lectura." });
  }
  // Validate and append in one statement. A stale tab cannot overwrite a newer update.
  db.prepare(`INSERT INTO reading_checkpoints
      (book_id, previous_id, request_key, start_page, end_page, total_pages, finished, minutes, note)
    SELECT ?, ?, ?, ?, ?, ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM books WHERE id = ?)
      AND ? = COALESCE((SELECT MAX(id) FROM reading_checkpoints WHERE book_id = ?), 0)
      AND NOT EXISTS (SELECT 1 FROM reading_checkpoints WHERE book_id = ? AND id = ? AND (finished = 1 OR end_page <> ?))
    ON CONFLICT DO NOTHING`).run(book_id, previous_id, request_key, start_page, end_page,
      total_pages, Number(finished), minutes, note, book_id, previous_id, book_id, book_id, previous_id, start_page);
  const row = db.prepare("SELECT * FROM reading_checkpoints WHERE book_id = ? AND request_key = ?").get(book_id, request_key);
  if (!row) return res.status(409).json({ error: "La lectura cambió. Actualiza la página para ver el último progreso." });
  return res.json(row);
});

/* ---------- Stats ---------- */
readingRouter.get("/stats", (_req: Request, res: Response) => {
  const row = db
    .prepare(
      `SELECT COALESCE(SUM(minutes),0) totalMinutes, COUNT(*) totalSessions, COUNT(DISTINCT book_id) booksTouched FROM ${sessionRows}`
    )
    .get() as { totalMinutes: number; totalSessions: number; booksTouched: number };

  // Racha: días consecutivos (hasta hoy o ayer) con al menos una sesión.
  const dates = (
    db.prepare(`SELECT DISTINCT date(created_at) d FROM ${sessionRows} ORDER BY d DESC`).all() as Array<{ d: string }>
  ).map((r) => r.d);
  const streak = computeStreak(dates);

  res.json({ ...row, streak });
});

/**
 * Cuenta días consecutivos terminando hoy o ayer (tolera no haber leído aún hoy).
 * Usa fechas UTC para coincidir con date(created_at) de SQLite (que es UTC).
 */
function computeStreak(datesDesc: string[]): number {
  if (datesDesc.length === 0) return 0;
  const set = new Set(datesDesc);
  const fmt = (dt: Date) => dt.toISOString().slice(0, 10);

  const cursor = new Date();
  cursor.setUTCHours(0, 0, 0, 0);
  // Empezamos hoy; si hoy no hay, probamos ayer (la racha sigue viva).
  if (!set.has(fmt(cursor))) cursor.setUTCDate(cursor.getUTCDate() - 1);

  let streak = 0;
  while (set.has(fmt(cursor))) {
    streak++;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

/* ---------- Heatmap anual ---------- */
readingRouter.get("/heatmap", (_req: Request, res: Response) => {
  const rows = db
    .prepare(`SELECT date(created_at) d, SUM(minutes) m FROM ${sessionRows} GROUP BY date(created_at)`)
    .all() as Array<{ d: string; m: number }>;
  res.json(rows);
});

/* ---------- Sesiones ---------- */
readingRouter.get("/sessions", (req: Request, res: Response) => {
  const bookId = req.query.bookId ? Number(req.query.bookId) : null;
  const sql =
    `SELECT s.*, b.title AS book_title FROM ${sessionRows} s LEFT JOIN books b ON b.id = s.book_id` +
    (bookId ? " WHERE s.book_id = ?" : "") +
    " ORDER BY s.created_at DESC";
  const rows = bookId ? db.prepare(sql).all(bookId) : db.prepare(sql).all();
  res.json(rows);
});

readingRouter.post("/sessions", (req: Request, res: Response) => {
  const { book_id, minutes, pages, note } = req.body ?? {};
  const m = Number(minutes);
  if (!Number.isFinite(m) || m < 0) return res.status(400).json({ error: "Minutos inválidos." });
  const result = db
    .prepare("INSERT INTO reading_sessions (book_id, minutes, pages, note) VALUES (?, ?, ?, ?)")
    .run(book_id ?? null, Math.round(m), pages ? Number(pages) : null, note?.trim() || null);
  const created = db
    .prepare("SELECT s.*, b.title AS book_title FROM reading_sessions s LEFT JOIN books b ON b.id = s.book_id WHERE s.id = ?")
    .get(result.lastInsertRowid);
  return res.status(201).json(created);
});

readingRouter.delete("/sessions/:id", (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const result = id < 0
    ? db.prepare("UPDATE reading_checkpoints SET minutes = NULL WHERE id = ? AND minutes IS NOT NULL").run(-id)
    : db.prepare("DELETE FROM reading_sessions WHERE id = ?").run(id);
  if (result.changes === 0) return res.status(404).json({ error: "Sesión no encontrada." });
  return res.json({ ok: true });
});

/* ---------- Highlights ---------- */
readingRouter.get("/highlights", (req: Request, res: Response) => {
  const bookId = req.query.bookId ? Number(req.query.bookId) : null;
  const sql =
    "SELECT h.*, b.title AS book_title FROM highlights h LEFT JOIN books b ON b.id = h.book_id" +
    (bookId ? " WHERE h.book_id = ?" : "") +
    " ORDER BY h.created_at DESC";
  const rows = bookId ? db.prepare(sql).all(bookId) : db.prepare(sql).all();
  res.json(rows);
});

readingRouter.post("/highlights", (req: Request, res: Response) => {
  const { book_id, text, note, page } = req.body ?? {};
  if (!String(text ?? "").trim()) return res.status(400).json({ error: "El subrayado no puede estar vacío." });
  const result = db
    .prepare("INSERT INTO highlights (book_id, text, note, page) VALUES (?, ?, ?, ?)")
    .run(book_id ?? null, String(text).trim(), note?.trim() || null, page ? Number(page) : null);
  const created = db
    .prepare("SELECT h.*, b.title AS book_title FROM highlights h LEFT JOIN books b ON b.id = h.book_id WHERE h.id = ?")
    .get(result.lastInsertRowid);
  return res.status(201).json(created);
});

readingRouter.delete("/highlights/:id", (req: Request, res: Response) => {
  const result = db.prepare("DELETE FROM highlights WHERE id = ?").run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: "Highlight no encontrado." });
  return res.json({ ok: true });
});
