/**
 * Configuración de la base de datos SQLite (better-sqlite3).
 *
 * better-sqlite3 es síncrono: cada consulta devuelve el resultado directamente,
 * sin promesas ni callbacks. Es perfecto para una app local de un solo usuario.
 *
 * PERSISTENCIA SEGURA (A2): la base de datos vive en ~/.pliego/data.db, FUERA de
 * la carpeta del proyecto, para que sobreviva a borrados/reinstalaciones del repo.
 * Al arrancar:
 *   - Si existe la BD antigua del proyecto (backend/lector.db) y aún no hay
 *     data.db, se migra automáticamente (copia consistente vía VACUUM INTO).
 *   - Se crea un backup diario en ~/.pliego/backups/ y se conservan los 30 más
 *     recientes.
 */
import { copyFileSync, mkdtempSync, linkSync } from "node:fs";
import { tmpdir } from "node:os";
import Database from "better-sqlite3";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { existsSync, mkdirSync, readdirSync, statSync, rmSync } from "node:fs";

const __dirname = dirname(fileURLToPath(import.meta.url));

/**
 * Carpeta de datos persistente.
 *  - En local: ~/.pliego
 *  - En Railway/servidor: se define PLIEGO_DATA_DIR apuntando a un volumen
 *    persistente (ej. /data) para que la BD sobreviva a cada despliegue.
 */
export const DATA_DIR = process.env.PLIEGO_DATA_DIR || join(homedir(), ".pliego");
export const BACKUPS_DIR = join(DATA_DIR, "backups");
const DB_PATH = join(DATA_DIR, "data.db");

/** Ruta antigua dentro del proyecto (para migrar una sola vez). */
const LEGACY_DB = join(__dirname, "..", "lector.db");

/** Escapa una ruta para usarla dentro de una sentencia SQL ('...'). */
const sqlPath = (p: string) => p.replace(/\\/g, "/").replace(/'/g, "''");

// In production, never silently replace a missing library with a new database.
export const hosted = Boolean(process.env.RAILWAY_PROJECT_ID || process.env.RAILWAY_VOLUME_MOUNT_PATH || process.env.RAILWAY_ENVIRONMENT);
export const locked = hosted && (process.env.PLIEGO_PASSWORD || "").length < 16;
let activePath = DB_PATH;
if (hosted) {
  if (!process.env.PLIEGO_DATA_DIR || !existsSync(DB_PATH)) {
    const copies = existsSync(BACKUPS_DIR) ? readdirSync(BACKUPS_DIR).filter(x => /^data-.*\.db$/.test(x)).length : 0;
    throw new Error("No se encontró data.db. Copias disponibles: " + copies + ". Sin cambios.");
  }
  const dir = mkdtempSync(join(tmpdir(), "pliego-"));
  const temp = join(dir, "check.db");
  for (const suffix of ["", "-wal", "-journal"]) {
    if (existsSync(DB_PATH + suffix)) copyFileSync(DB_PATH + suffix, temp + suffix);
  }
  const check = new Database(temp, { fileMustExist: true });
  try {
    if (check.pragma("integrity_check", { simple: true }) !== "ok") throw new Error("SQLite: error de integridad");
    const books = check.prepare("SELECT count(*) AS n FROM books").get() as { n: number };
    const copies = existsSync(BACKUPS_DIR) ? readdirSync(BACKUPS_DIR).filter(x => /^data-.*\.db$/.test(x)).length : 0;
    console.log("SQLite OK. Libros:", books.n, "Copias locales:", copies);
    if (locked) activePath = temp;
    else {
      const dest = join(DATA_DIR, "pre-recovery-v1.db");
      // Retain a consistent copy outside the normal rotation, before schema changes.
      if (!existsSync(dest)) {
        const staging = join(DATA_DIR, ".pre-recovery-" + Date.now() + ".db");
        check.exec("VACUUM INTO '" + sqlPath(staging) + "'");
        linkSync(staging, dest);
        rmSync(staging);
      }
    }
  } finally {
    check.close();
    if (!locked) rmSync(dir, {recursive:true, force:true});
  }
}
if (!locked) mkdirSync(DATA_DIR, { recursive: true });
if (!locked) mkdirSync(BACKUPS_DIR, { recursive: true });

// Migración única: BD antigua del proyecto -> ~/.pliego/data.db
if (!existsSync(DB_PATH) && existsSync(LEGACY_DB)) {
  try {
    const legacy = new Database(LEGACY_DB);
    legacy.exec(`VACUUM INTO '${sqlPath(DB_PATH)}'`);
    legacy.close();
    console.log("📦 Migrada la BD antigua (lector.db) → ~/.pliego/data.db");
  } catch (e) {
    console.warn("⚠️ No se pudo migrar la BD antigua:", e);
  }
}

// Abrimos (o creamos) la base de datos en la ubicación persistente.
export const db = new Database(activePath, {fileMustExist: hosted});

// WAL mejora el rendimiento en lecturas/escrituras concurrentes.
db.pragma("journal_mode = WAL");

/**
 * Crea un backup diario (uno por día) y conserva solo los 30 más recientes.
 * Se llama al iniciar el servidor.
 */
export function backupDaily(): void {
  if (locked) return;
  try {
    const today = new Date().toISOString().slice(0, 10);
    const dest = join(BACKUPS_DIR, `data-${today}.db`);
    if (!existsSync(dest)) {
      db.exec(`VACUUM INTO '${sqlPath(dest)}'`);
      console.log(`💾 Backup diario: ${dest}`);
    }
    const backups = readdirSync(BACKUPS_DIR)
      .filter((f) => f.startsWith("data-") && f.endsWith(".db"))
      .map((f) => ({ f, t: statSync(join(BACKUPS_DIR, f)).mtimeMs }))
      .sort((a, b) => b.t - a.t);
    for (const { f } of backups.slice(30)) {
      rmSync(join(BACKUPS_DIR, f), { force: true });
    }
  } catch (e) {
    console.warn("⚠️ No se pudo crear el backup diario:", e);
  }
}

/**
 * Crea las tablas si no existen todavía.
 * Se llama una sola vez al iniciar el servidor.
 */
export function initDb(): void {
  // Activamos las llaves foráneas (SQLite las desactiva por defecto).
  db.pragma("foreign_keys = ON");

  db.exec(`
    /* ---- Núcleo original ---- */
    CREATE TABLE IF NOT EXISTS books (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      author TEXT NOT NULL,
      year INTEGER,
      cover_url TEXT,
      rating INTEGER,
      notes TEXT,
      themes TEXT,
      read_date TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS ideas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      topic TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS book_recommendations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      author TEXT NOT NULL,
      reason TEXT,
      based_on_books TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    /* ---- Módulo 1: Studio de guiones (con versionado) ---- */
    CREATE TABLE IF NOT EXISTS scripts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      topic TEXT,
      book_ref TEXT,
      duration TEXT,
      tone TEXT,
      blocks TEXT,            -- JSON con los bloques [{label, timestamp, content}]
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT
    );

    -- Cada cambio guardado de un guion queda como una versión histórica.
    CREATE TABLE IF NOT EXISTS script_versions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      script_id INTEGER NOT NULL,
      blocks TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (script_id) REFERENCES scripts(id) ON DELETE CASCADE
    );

    /* ---- Módulo 3: Banco de citas ---- */
    CREATE TABLE IF NOT EXISTS quotes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      book_id INTEGER,
      text TEXT NOT NULL,
      page INTEGER,
      tags TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE SET NULL
    );

    /* ---- Módulo 4: Etimologías y palabras ---- */
    CREATE TABLE IF NOT EXISTS words (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      word TEXT NOT NULL UNIQUE,
      etymology TEXT,
      story TEXT,
      video_ideas TEXT,
      status TEXT DEFAULT 'pendiente',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    /* ---- Módulo 5: Calendario editorial (kanban) ---- */
    CREATE TABLE IF NOT EXISTS content_pipeline (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT,
      status TEXT DEFAULT 'idea',
      script_id INTEGER,
      scheduled_date TEXT,
      notes TEXT,
      tags TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT
    );

    /* ---- Módulo 6: Series y formatos recurrentes ---- */
    CREATE TABLE IF NOT EXISTS series (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      hashtag TEXT,
      template TEXT,
      frequency TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS series_episodes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      series_id INTEGER NOT NULL,
      episode_number INTEGER,
      title TEXT,
      script TEXT,
      status TEXT DEFAULT 'idea',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (series_id) REFERENCES series(id) ON DELETE CASCADE
    );

    /* ---- Módulo 7: Banco de inspiración ---- */
    CREATE TABLE IF NOT EXISTS inspiration (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL,
      content TEXT NOT NULL,
      description TEXT,
      tags TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    /* ---- Módulo: Diálogos con autores ---- */
    CREATE TABLE IF NOT EXISTS dialogues (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      author_id TEXT NOT NULL,
      author_name TEXT NOT NULL,
      messages TEXT NOT NULL,        -- JSON [{ role: 'user'|'author', content }]
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT
    );

    /* ---- Módulo: Flashcards (repaso espaciado SM-2) ---- */
    CREATE TABLE IF NOT EXISTS flashcards (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      book_id INTEGER,
      deck TEXT NOT NULL DEFAULT 'General',
      front TEXT NOT NULL,
      back TEXT NOT NULL,
      interval_days INTEGER NOT NULL DEFAULT 0,
      ease_factor REAL NOT NULL DEFAULT 2.5,
      reps INTEGER NOT NULL DEFAULT 0,
      due_date TEXT,                 -- ISO (YYYY-MM-DD); NULL = nueva (vence hoy)
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE SET NULL
    );

    /* ---- Módulo: Recursos B-roll (banco de material visual) ---- */
    CREATE TABLE IF NOT EXISTS resources (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL,            -- video | imagen | url | captura
      title TEXT NOT NULL,
      url_or_path TEXT NOT NULL,
      description TEXT,
      tags TEXT,
      mood TEXT,
      thumbnail TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    /* ---- Módulo: Timeline intelectual (eventos personalizados) ---- */
    CREATE TABLE IF NOT EXISTS timeline_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      year INTEGER NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      kind TEXT NOT NULL DEFAULT 'evento',   -- evento | autor | idea | hito
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    /* ---- Módulo: Sesiones de lectura ---- */
    CREATE TABLE IF NOT EXISTS reading_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      book_id INTEGER,
      minutes INTEGER NOT NULL DEFAULT 0,
      pages INTEGER,
      note TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE SET NULL
    );

    /* ---- Módulo: Highlights / anotaciones de lectura ---- */
    CREATE TABLE IF NOT EXISTS reading_checkpoints (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      book_id INTEGER NOT NULL REFERENCES books(id) ON DELETE CASCADE,
      previous_id INTEGER NOT NULL,
      request_key TEXT NOT NULL UNIQUE,
      start_page INTEGER NOT NULL,
      end_page INTEGER NOT NULL,
      total_pages INTEGER NOT NULL,
      finished INTEGER NOT NULL DEFAULT 0,
      minutes INTEGER,
      note TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(book_id, previous_id)
    );

    CREATE TABLE IF NOT EXISTS highlights (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      book_id INTEGER,
      text TEXT NOT NULL,
      note TEXT,
      page INTEGER,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE SET NULL
    );

    /* ---- Módulo: Escribir (escritura libre) ---- */
    CREATE TABLE IF NOT EXISTS writings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL DEFAULT 'Sin título',
      content TEXT NOT NULL DEFAULT '',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT
    );

    /* ---- Módulo: Quiero leer (lista de deseos / TBR) ---- */
    CREATE TABLE IF NOT EXISTS wishlist (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      author TEXT NOT NULL,
      reason TEXT,
      cover_url TEXT,
      priority INTEGER NOT NULL DEFAULT 0,
      source TEXT NOT NULL DEFAULT 'manual',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    /* ---- Módulo: Taller de escritura de 60 días ---- */
    CREATE TABLE IF NOT EXISTS course_days (
      day INTEGER PRIMARY KEY,
      theory TEXT,
      exercise TEXT,
      criteria TEXT,          -- checklist de autoevaluación (JSON array)
      user_text TEXT,
      score REAL,             -- promedio de las 5 destrezas
      score_detail TEXT,      -- {claridad, observacion, originalidad, profundidad, estilo} (JSON)
      score_reason TEXT,      -- veredicto + fuerte + mejora (JSON)
      generated_at TEXT,
      updated_at TEXT
    );

    /* ---- Módulo: Mapa emocional de lecturas (G3) ---- */
    CREATE TABLE IF NOT EXISTS book_moods (
      book_id INTEGER PRIMARY KEY,
      x REAL NOT NULL DEFAULT 0,
      y REAL NOT NULL DEFAULT 0,
      FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE
    );

    /* ---- Módulo: Árbol de influencias (G5) ---- */
    CREATE TABLE IF NOT EXISTS influences (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      parent_id INTEGER,
      note TEXT,
      key_works TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    /* ---- Módulo: El Oráculo literario (G1) ---- */
    CREATE TABLE IF NOT EXISTS oracle_consultations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      question TEXT NOT NULL,
      quote_text TEXT NOT NULL,
      quote_author TEXT,
      interpretation TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    /* ---- Módulo: Banco de ideas (notas categorizadas + IA) ---- */
    CREATE TABLE IF NOT EXISTS notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL DEFAULT '',
      content TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT 'otro',
      score REAL,            -- nota global (promedio de criterios)
      score_reason TEXT,     -- veredicto + fuerte + mejora (JSON)
      score_detail TEXT,     -- criterios por separado (JSON)
      structured TEXT,       -- versión reestructurada por IA
      research TEXT,         -- sugerencias de investigación por IA
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT
    );

    /* ---- Módulo: Narrativas ramificadas (árbol de beats) ---- */
    CREATE TABLE IF NOT EXISTS narratives (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      logline TEXT,          -- premisa / sinopsis breve
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT
    );

    CREATE TABLE IF NOT EXISTS narrative_beats (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      narrative_id INTEGER NOT NULL,
      parent_id INTEGER,     -- null = beat raíz de la narrativa
      title TEXT NOT NULL,
      body TEXT NOT NULL DEFAULT '',
      position INTEGER NOT NULL DEFAULT 0, -- orden entre hermanos
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (narrative_id) REFERENCES narratives(id) ON DELETE CASCADE
    );
  `);

  console.log("✅ Base de datos lista (~/.pliego/data.db).");
}
