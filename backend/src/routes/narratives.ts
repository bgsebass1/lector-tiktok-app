/**
 * NARRATIVAS RAMIFICADAS — desarrolla varias historias y ramifica cada idea.
 *  GET    /api/narratives                 -> lista de narrativas (proyectos)
 *  POST   /api/narratives                 -> crea { title, logline? }
 *  GET    /api/narratives/:id             -> { narrative, beats[] }
 *  PUT    /api/narratives/:id             -> edita { title?, logline? }
 *  DELETE /api/narratives/:id             -> borra la narrativa y todos sus beats
 *  POST   /api/narratives/:id/beats       -> añade { title, body?, parent_id? }
 *  PUT    /api/narratives/beats/:beatId   -> edita { title?, body? }
 *  DELETE /api/narratives/beats/:beatId   -> borra el beat y sus descendientes
 *  POST   /api/narratives/beats/:beatId/branch -> la IA propone 2-3 ramas hijas
 */
import { Router, type Request, type Response } from "express";
import { db } from "../db.js";
import { grokJson } from "../services/grok.service.js";
import { CHANNEL_CONTEXT } from "../services/grok.service.js";
import { sendGrokError } from "./grok.js";

export const narrativesRouter = Router();

interface NarrativeRow {
  id: number;
  title: string;
  logline: string | null;
  created_at: string;
  updated_at: string | null;
}

interface BeatRow {
  id: number;
  narrative_id: number;
  parent_id: number | null;
  title: string;
  body: string;
  position: number;
  created_at: string;
}

/* ---------- Narrativas (proyectos) ---------- */

narrativesRouter.get("/", (_req: Request, res: Response) => {
  res.json(db.prepare("SELECT * FROM narratives ORDER BY updated_at DESC, created_at DESC").all());
});

narrativesRouter.post("/", (req: Request, res: Response) => {
  const title = String(req.body?.title ?? "").trim();
  if (!title) return res.status(400).json({ error: "Falta el título de la narrativa." });
  const logline = req.body?.logline != null ? String(req.body.logline).trim() : null;
  const r = db
    .prepare("INSERT INTO narratives (title, logline, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)")
    .run(title, logline);
  return res.status(201).json(db.prepare("SELECT * FROM narratives WHERE id = ?").get(r.lastInsertRowid));
});

/* ---------- Beats (nodos del árbol) ----------
 * Nota: estas rutas literales `/beats/...` van ANTES de `/:id` para que el
 * parámetro dinámico no las capture. */

narrativesRouter.put("/beats/:beatId", (req: Request, res: Response) => {
  const beat = db.prepare("SELECT * FROM narrative_beats WHERE id = ?").get(req.params.beatId) as BeatRow | undefined;
  if (!beat) return res.status(404).json({ error: "Beat no encontrado." });
  const title = req.body?.title != null ? String(req.body.title).trim() : beat.title;
  const body = req.body?.body != null ? String(req.body.body) : beat.body;
  db.prepare("UPDATE narrative_beats SET title = ?, body = ? WHERE id = ?").run(title || beat.title, body, beat.id);
  touch(beat.narrative_id);
  return res.json(db.prepare("SELECT * FROM narrative_beats WHERE id = ?").get(beat.id));
});

narrativesRouter.delete("/beats/:beatId", (req: Request, res: Response) => {
  const beat = db.prepare("SELECT * FROM narrative_beats WHERE id = ?").get(req.params.beatId) as BeatRow | undefined;
  if (!beat) return res.status(404).json({ error: "Beat no encontrado." });
  deleteBeatTree(beat.narrative_id, beat.id);
  touch(beat.narrative_id);
  return res.json({ ok: true });
});

interface BranchResult {
  ramas: Array<{ title: string; body: string }>;
}
narrativesRouter.post("/beats/:beatId/branch", async (req: Request, res: Response) => {
  const beat = db.prepare("SELECT * FROM narrative_beats WHERE id = ?").get(req.params.beatId) as BeatRow | undefined;
  if (!beat) return res.status(404).json({ error: "Beat no encontrado." });
  const narrative = db.prepare("SELECT * FROM narratives WHERE id = ?").get(beat.narrative_id) as NarrativeRow | undefined;

  // Cadena de beats desde la raíz hasta este, para dar contexto a la IA.
  const path = beatPath(beat);

  const systemPrompt =
    "Eres un desarrollador de historias y guionista. Ayudas a ramificar una narrativa: " +
    "dado un punto de la trama, propones 3 continuaciones DISTINTAS y sorprendentes que podrían " +
    "seguir a partir de ahí (no finales cerrados, sino caminos que abren posibilidades). " +
    "Devuelves solo JSON válido. " +
    CHANNEL_CONTEXT;
  const userPrompt = `Narrativa: "${narrative?.title ?? "sin título"}"${narrative?.logline ? `\nPremisa: ${narrative.logline}` : ""}

Camino de la trama hasta el punto actual:
${path.map((p, i) => `${i + 1}. ${p.title}${p.body ? ` — ${p.body.slice(0, 200)}` : ""}`).join("\n")}

Propón 3 ramas posibles que continúen DESDE el último punto ("${beat.title}").
Cada rama debe tener un título corto (una frase) y un cuerpo de 2-3 frases que desarrolle esa dirección.
Devuelve SOLO:
{ "ramas": [ { "title": "…", "body": "…" } ] }`;

  try {
    const r = await grokJson<BranchResult>(systemPrompt, userPrompt);
    const base = maxChildPosition(beat.narrative_id, beat.id);
    const insert = db.prepare(
      "INSERT INTO narrative_beats (narrative_id, parent_id, title, body, position) VALUES (?, ?, ?, ?, ?)"
    );
    (r.ramas ?? []).slice(0, 3).forEach((rama, i) => {
      if (rama?.title) insert.run(beat.narrative_id, beat.id, String(rama.title).trim(), String(rama.body ?? ""), base + 1 + i);
    });
    touch(beat.narrative_id);
    return res.json(allBeats(beat.narrative_id));
  } catch (err) {
    return sendGrokError(res, err);
  }
});

/* ---------- Importar desde un PDF (la IA lo desmenuza) ---------- */

const MAX_PDF_CHARS = 14000; // recorte para no exceder el contexto/tiempo de la IA

interface ImportBeat {
  title: string;
  body?: string;
  children?: ImportBeat[];
}
interface ImportResult {
  title: string;
  logline: string;
  beats: ImportBeat[];
}

narrativesRouter.post("/import", async (req: Request, res: Response) => {
  const raw = String(req.body?.text ?? "").trim();
  if (!raw) return res.status(400).json({ error: "No se recibió texto del PDF." });
  const filename = req.body?.filename != null ? String(req.body.filename).trim() : "";

  // Recortamos con marca para que el modelo sepa que puede estar truncado.
  const text =
    raw.length > MAX_PDF_CHARS ? raw.slice(0, MAX_PDF_CHARS) + "\n\n[…texto recortado…]" : raw;

  const systemPrompt =
    "Eres un analista de historias y guionista. Recibes el texto de un documento (PDF) y lo " +
    "DESMENUZAS en una estructura narrativa ramificable: un título, una premisa en una frase (logline) " +
    "y una lista ordenada de beats (los momentos clave de la trama). Cada beat puede tener sub-beats " +
    "(children) para desarrollar detalles o escenas. Sé fiel al contenido del documento; no inventes " +
    "una historia distinta. Devuelves SOLO JSON válido. " +
    CHANNEL_CONTEXT;
  const userPrompt = `Documento${filename ? ` ("${filename}")` : ""} a desmenuzar:
"""
${text}
"""

Analiza el documento y devuelve su estructura narrativa. Usa entre 4 y 8 beats principales;
añade children solo cuando aporten (máximo 2 niveles de profundidad). Cada body: 1-3 frases.
Devuelve SOLO:
{
  "title": "título sugerido",
  "logline": "premisa en una frase",
  "beats": [
    { "title": "…", "body": "…", "children": [ { "title": "…", "body": "…" } ] }
  ]
}`;

  let parsed: ImportResult;
  try {
    parsed = await grokJson<ImportResult>(systemPrompt, userPrompt);
  } catch (err) {
    return sendGrokError(res, err);
  }

  const title = String(parsed?.title ?? "").trim() || filename.replace(/\.pdf$/i, "") || "Narrativa importada";
  const logline = parsed?.logline != null ? String(parsed.logline).trim() : null;
  const nr = db
    .prepare("INSERT INTO narratives (title, logline, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)")
    .run(title, logline);
  const narrativeId = Number(nr.lastInsertRowid);

  const insert = db.prepare(
    "INSERT INTO narrative_beats (narrative_id, parent_id, title, body, position) VALUES (?, ?, ?, ?, ?)"
  );
  const insertTree = (beats: ImportBeat[] | undefined, parentId: number | null) => {
    (beats ?? []).forEach((b, i) => {
      if (!b?.title) return;
      const r = insert.run(narrativeId, parentId, String(b.title).trim(), String(b.body ?? ""), i + 1);
      if (Array.isArray(b.children) && b.children.length) {
        insertTree(b.children, Number(r.lastInsertRowid));
      }
    });
  };
  insertTree(parsed?.beats, null);

  const narrative = db.prepare("SELECT * FROM narratives WHERE id = ?").get(narrativeId) as NarrativeRow;
  return res.status(201).json({ narrative, beats: allBeats(narrativeId) });
});

/* ---------- Narrativa concreta ---------- */

narrativesRouter.get("/:id", (req: Request, res: Response) => {
  const narrative = db.prepare("SELECT * FROM narratives WHERE id = ?").get(req.params.id) as NarrativeRow | undefined;
  if (!narrative) return res.status(404).json({ error: "Narrativa no encontrada." });
  return res.json({ narrative, beats: allBeats(narrative.id) });
});

narrativesRouter.put("/:id", (req: Request, res: Response) => {
  const ex = db.prepare("SELECT * FROM narratives WHERE id = ?").get(req.params.id) as NarrativeRow | undefined;
  if (!ex) return res.status(404).json({ error: "Narrativa no encontrada." });
  const title = req.body?.title != null ? String(req.body.title).trim() : ex.title;
  const logline = req.body?.logline != null ? String(req.body.logline).trim() : ex.logline;
  db.prepare("UPDATE narratives SET title = ?, logline = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(
    title || ex.title,
    logline,
    ex.id
  );
  return res.json(db.prepare("SELECT * FROM narratives WHERE id = ?").get(ex.id));
});

narrativesRouter.delete("/:id", (req: Request, res: Response) => {
  const r = db.prepare("DELETE FROM narratives WHERE id = ?").run(req.params.id);
  if (r.changes === 0) return res.status(404).json({ error: "Narrativa no encontrada." });
  db.prepare("DELETE FROM narrative_beats WHERE narrative_id = ?").run(req.params.id);
  return res.json({ ok: true });
});

narrativesRouter.post("/:id/beats", (req: Request, res: Response) => {
  const narrative = db.prepare("SELECT * FROM narratives WHERE id = ?").get(req.params.id) as NarrativeRow | undefined;
  if (!narrative) return res.status(404).json({ error: "Narrativa no encontrada." });
  const title = String(req.body?.title ?? "").trim();
  if (!title) return res.status(400).json({ error: "Falta el título del beat." });
  const parent_id = req.body?.parent_id != null ? Number(req.body.parent_id) : null;
  if (parent_id != null) {
    const parent = db.prepare("SELECT id FROM narrative_beats WHERE id = ? AND narrative_id = ?").get(parent_id, narrative.id);
    if (!parent) return res.status(400).json({ error: "El beat padre no existe en esta narrativa." });
  }
  const position = maxChildPosition(narrative.id, parent_id) + 1;
  const r = db
    .prepare("INSERT INTO narrative_beats (narrative_id, parent_id, title, body, position) VALUES (?, ?, ?, ?, ?)")
    .run(narrative.id, parent_id, title, String(req.body?.body ?? ""), position);
  touch(narrative.id);
  return res.status(201).json(db.prepare("SELECT * FROM narrative_beats WHERE id = ?").get(r.lastInsertRowid));
});

/* ---------- Helpers ---------- */

function allBeats(narrativeId: number): BeatRow[] {
  return db
    .prepare("SELECT * FROM narrative_beats WHERE narrative_id = ? ORDER BY position, created_at")
    .all(narrativeId) as BeatRow[];
}

function maxChildPosition(narrativeId: number, parentId: number | null): number {
  const row = db
    .prepare(
      parentId == null
        ? "SELECT MAX(position) AS m FROM narrative_beats WHERE narrative_id = ? AND parent_id IS NULL"
        : "SELECT MAX(position) AS m FROM narrative_beats WHERE narrative_id = ? AND parent_id = ?"
    )
    .get(...(parentId == null ? [narrativeId] : [narrativeId, parentId])) as { m: number | null };
  return row?.m ?? 0;
}

/** Cadena desde la raíz hasta el beat dado (inclusive). */
function beatPath(beat: BeatRow): BeatRow[] {
  const chain: BeatRow[] = [beat];
  let current = beat;
  while (current.parent_id != null) {
    const parent = db.prepare("SELECT * FROM narrative_beats WHERE id = ?").get(current.parent_id) as BeatRow | undefined;
    if (!parent) break;
    chain.unshift(parent);
    current = parent;
  }
  return chain;
}

/** Borra un beat y todos sus descendientes dentro de la narrativa. */
function deleteBeatTree(narrativeId: number, rootId: number) {
  const all = db
    .prepare("SELECT id, parent_id FROM narrative_beats WHERE narrative_id = ?")
    .all(narrativeId) as Array<{ id: number; parent_id: number | null }>;
  const toDelete = new Set<number>([rootId]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const n of all) {
      if (n.parent_id != null && toDelete.has(n.parent_id) && !toDelete.has(n.id)) {
        toDelete.add(n.id);
        grew = true;
      }
    }
  }
  const del = db.prepare("DELETE FROM narrative_beats WHERE id = ?");
  for (const id of toDelete) del.run(id);
}

function touch(narrativeId: number) {
  db.prepare("UPDATE narratives SET updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(narrativeId);
}
