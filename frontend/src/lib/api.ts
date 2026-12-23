/**
 * Cliente de API: tipos compartidos + funciones para hablar con el backend.
 *
 * Gracias al proxy de Vite, podemos usar rutas relativas ("/api/...") tanto en
 * desarrollo como al hacer build.
 */

/* ---------- Tipos ---------- */

export interface Book {
  id: number;
  title: string;
  author: string;
  year: number | null;
  cover_url: string | null;
  rating: number | null;
  notes: string | null;
  themes: string | null;
  read_date: string | null;
  created_at: string;
}

/** Datos para crear/editar un libro (sin id ni created_at). */
export interface BookInput {
  title: string;
  author: string;
  year?: number | null;
  cover_url?: string | null;
  rating?: number | null;
  notes?: string | null;
  themes?: string | null;
  read_date?: string | null;
}

/** Opción de carátula devuelta por Open Library. */
export interface CoverOption {
  coverId: number;
  title: string;
  author: string;
  year: number | null;
  coverM: string;
  coverL: string;
}

/** Recomendación de libro generada por Grok. */
export interface BookRecommendation {
  title: string;
  author: string;
  reason: string;
}

export type BookConsultation = { clarify: string } | {
  title: string; author: string; premise: string; verdict: "Sí" | "No" | "Con reservas" | "Sin datos"; reason: string;
};

/** Una idea de video. */
export interface VideoIdea {
  titulo: string;
  hook: string;
  estructura: string;
  hashtags: string[];
}

/** Una generación de ideas guardada. */
export interface SavedIdeas {
  id: number;
  topic: string;
  created_at: string;
  ideas: VideoIdea[];
}

/** Estadísticas del dashboard de TikTok. */
export interface TikTokStats {
  followers: number;
  totalViews: number;
  engagementRate: number;
  followerSeries: Array<{ date: string; followers: number }>;
  videos: Array<{
    id: number;
    thumbnail: string;
    caption: string;
    views: number;
    likes: number;
    comments: number;
  }>;
}

/* ---------- Tipos del estudio (Parte B) ---------- */

export interface ScriptBlock {
  label: string;
  timestamp: string;
  content: string;
}

export interface Script {
  id: number;
  title: string;
  topic: string | null;
  book_ref: string | null;
  duration: string | null;
  tone: string | null;
  blocks: ScriptBlock[];
  created_at: string;
  updated_at: string | null;
  versions?: Array<{ id: number; blocks: ScriptBlock[]; created_at: string }>;
}

export interface HookItem {
  style: string;
  text: string;
}

export interface Quote {
  id: number;
  book_id: number | null;
  text: string;
  page: number | null;
  tags: string | null;
  created_at: string;
  book_title: string | null;
  book_author: string | null;
}

export interface QuoteVideoIdea {
  titulo: string;
  angulo: string;
  estructura: string;
}

export interface Word {
  id: number;
  word: string;
  etymology: string | null;
  story: string | null;
  video_ideas: string[];
  status: string;
  created_at: string;
}

export interface PipelineCard {
  id: number;
  title: string;
  category: string | null;
  status: string;
  script_id: number | null;
  scheduled_date: string | null;
  notes: string | null;
  tags: string | null;
  created_at: string;
  updated_at: string | null;
}

export interface Series {
  id: number;
  name: string;
  description: string | null;
  hashtag: string | null;
  template: string | null;
  frequency: string | null;
  created_at: string;
  episode_count: number;
}

export interface SeriesEpisode {
  id: number;
  series_id: number;
  episode_number: number;
  title: string;
  script: string;
  status: string;
  created_at: string;
}

export interface InspirationItem {
  id: number;
  type: string;
  content: string;
  description: string | null;
  tags: string | null;
  created_at: string;
}

export interface CaptionPack {
  captions: { corta: string; media: string; larga: string };
  hashtags: { mainstream: string[]; nicho: string[]; longtail: string[] };
  onScreenTexts: string[];
  thumbnails: string[];
}

export interface RepurposePack {
  twitterThread: string[];
  instagramCarousel: { titulo: string; cuerpo: string }[];
  linkedin: string;
  newsletter: string;
  reelsCaption: string;
}

export interface SearchResult {
  type:
    | "libro"
    | "cita"
    | "palabra"
    | "idea"
    | "guion"
    | "escrito"
    | "highlight"
    | "flashcard"
    | "dialogo"
    | "recurso"
    | "evento"
    | "deseo"
    | "nota";
  id: number;
  title: string;
  subtitle?: string;
  to: string;
}

/** Analytics avanzado de TikTok. */
export interface TikTokAnalytics {
  overview: {
    followers: number;
    totalViews: number;
    engagementRate: number;
    followerSeries: Array<{ date: string; followers: number }>;
    comparison: {
      views: { current: number; previous: number };
      followers: { current: number; previous: number };
      engagement: { current: number; previous: number };
    };
  };
  topVideos: Array<{
    id: number;
    thumbnail: string;
    caption: string;
    views: number;
    likes: number;
    comments: number;
    shares: number;
    retention: number;
    topic: string;
  }>;
  demographics: {
    age: Array<{ range: string; percent: number }>;
    gender: Array<{ label: string; percent: number }>;
    countries: Array<{ country: string; percent: number }>;
  };
  postingTimes: Array<{ day: number; hour: number; score: number }>;
  engagementByTopic: Array<{ topic: string; avgEngagement: number; videos: number }>;
}

/* ---------- Diálogos con autores ---------- */

/** Autor con el que se puede dialogar (campos públicos). */
export interface Author {
  id: string;
  name: string;
  era: string;
  blurb: string;
  accent: string;
}

/** Un mensaje del chat: del lector o del autor. */
export interface DialogueMessage {
  role: "user" | "author";
  content: string;
}

/** Resumen de una conversación guardada. */
export interface SavedDialogue {
  id: number;
  author_id: string;
  author_name: string;
  created_at: string;
  count: number;
  preview: string;
}

/** Conversación completa. */
export interface DialogueDetail {
  id: number;
  author_id: string;
  author_name: string;
  messages: DialogueMessage[];
  created_at: string;
  updated_at: string | null;
}

/* ---------- Flashcards ---------- */

export interface Flashcard {
  id: number;
  book_id: number | null;
  deck: string;
  front: string;
  back: string;
  interval_days: number;
  ease_factor: number;
  reps: number;
  due_date: string | null;
  created_at: string;
}

export interface DeckStat {
  deck: string;
  total: number;
  due: number;
}

export interface FlashcardStats {
  total: number;
  due: number;
  mastered: number;
  decks: DeckStat[];
}

/* ---------- Recursos B-roll ---------- */

export interface Resource {
  id: number;
  type: string;
  title: string;
  url_or_path: string;
  description: string | null;
  tags: string | null;
  mood: string | null;
  thumbnail: string | null;
  created_at: string;
}

export interface ResourceInput {
  type: string;
  title: string;
  url_or_path: string;
  description?: string | null;
  tags?: string | null;
  mood?: string | null;
  thumbnail?: string | null;
}

/* ---------- Timeline intelectual ---------- */

export interface TimelineEntry {
  kind: string; // "libro" | "evento" | "autor" | "idea" | "hito"
  id: number;
  year: number;
  title: string;
  subtitle: string | null;
  cover: string | null;
  isEvent: boolean;
}

export interface TimelineUndated {
  kind: string;
  id: number;
  title: string;
  subtitle: string | null;
  cover: string | null;
}

export interface TimelineData {
  entries: TimelineEntry[];
  undated: TimelineUndated[];
}

export interface TimelineEventInput {
  year: number;
  title: string;
  description?: string;
  kind?: string;
}

/* ---------- Lectura: sesiones + highlights ---------- */

export interface ReadingProgress {
  id: number;
  book_id: number;
  start_page: number;
  end_page: number;
  total_pages: number;
  finished: number;
  minutes: number | null;
  created_at: string;
}

export interface ReadingSession {
  start_page?: number | null;
  end_page?: number | null;
  total_pages?: number | null;
  finished?: number;
  id: number;
  book_id: number | null;
  book_title: string | null;
  minutes: number;
  pages: number | null;
  note: string | null;
  created_at: string;
}

export interface ReadingStats {
  totalMinutes: number;
  totalSessions: number;
  booksTouched: number;
  streak: number;
}

export interface Highlight {
  id: number;
  book_id: number | null;
  book_title: string | null;
  text: string;
  note: string | null;
  page: number | null;
  created_at: string;
}

/* ---------- Parte G — Fase G1 ---------- */

export interface OracleConsultation {
  id: number;
  question: string;
  quote_text: string;
  quote_author: string | null;
  interpretation: string;
  created_at: string;
}

export interface MoodResult {
  retomar: { title: string; author: string; reason: string };
  descubrir: { title: string; author: string; reason: string };
  cita: { text: string; author: string };
  video: string;
  radio: string;
}

/* ---------- Parte G — Fase G3 ---------- */

export interface EmotionBook {
  id: number;
  title: string;
  author: string;
  year: number | null;
  rating: number | null;
  cover_url: string | null;
  x: number;
  y: number;
  placed: number; // 0/1
}

export interface InflNode {
  id: number;
  name: string;
  parent_id: number | null;
  note: string | null;
  key_works: string | null;
  created_at: string;
}

/* ---------- Narrativas ramificadas ---------- */

export interface Narrative {
  id: number;
  title: string;
  logline: string | null;
  created_at: string;
  updated_at: string | null;
}

export interface Beat {
  id: number;
  narrative_id: number;
  parent_id: number | null;
  title: string;
  body: string;
  position: number;
  created_at: string;
}

/* ---------- Taller de escritura (60 días) ---------- */

export interface CourseDayMeta {
  day: number;
  week: number;
  weekTitle: string;
  title: string;
  brief: string;
  skills: string[];
  project?: boolean;
  generated: boolean;
  done: boolean;
  score: number | null;
}
export interface CourseOverview {
  days: CourseDayMeta[];
  weekTitles: Record<number, string>;
  done: number;
  current: number;
  total: number;
}
export interface CourseDayFull {
  meta: { day: number; week: number; weekTitle: string; title: string; brief: string; skills: string[]; project?: boolean };
  theory: string | null;
  exercise: string | null;
  criteria: string[] | null;
  user_text: string;
  score: number | null;
  score_detail: Record<string, number> | null;
  score_reason: { veredicto: string; fuerte: string; mejora: string } | null;
}

/* ---------- Banco de ideas ---------- */

export interface Note {
  id: number;
  title: string;
  content: string;
  category: string;
  score: number | null;
  score_reason: string | null; // JSON: { veredicto, fuerte, mejora }
  score_detail: string | null; // JSON: { originalidad, claridad, factibilidad, potencial, profundidad }
  structured: string | null;
  research: string | null;
  created_at: string;
  updated_at: string | null;
}

/* ---------- Backup / restore ---------- */

export interface BackupFile {
  exported_at: string;
  app: string;
  version: number;
  data: Record<string, unknown[]>;
}

/* ---------- Shuffle creativo ---------- */

export interface ShuffleDraw {
  book: { id: number; title: string; author: string } | null;
  quote: { id: number; text: string; source: string | null } | null;
  word: { id: number; word: string; etymology: string | null } | null;
  idea: { id: number; topic: string } | null;
}

/* ---------- Constelación ---------- */

export interface GraphNode {
  id: string;
  type: "libro" | "tema";
  label: string;
  bookId?: number;
  degree: number;
}
export interface GraphLink {
  source: string;
  target: string;
  kind: "tema" | "autor";
}
export interface GraphData {
  nodes: GraphNode[];
  links: GraphLink[];
}

/* ---------- Quiero leer (lista de deseos) ---------- */

export interface WishItem {
  id: number;
  title: string;
  author: string;
  reason: string | null;
  cover_url: string | null;
  priority: number;
  source: string;
  created_at: string;
}

/* ---------- Escribir ---------- */

export interface Writing {
  id: number;
  title: string;
  content: string;
  created_at: string;
  updated_at: string | null;
}

export interface WritingSummary {
  id: number;
  title: string;
  snippet: string;
  created_at: string;
  updated_at: string | null;
}

/* ---------- Helper genérico ---------- */

/**
 * Base de la API.
 *  - En producción (Vercel) se define VITE_API_URL con el dominio del backend
 *    en Railway, p. ej. "https://pliego-backend.up.railway.app".
 *  - En local queda vacío: se usan rutas relativas (/api/...) y el proxy de Vite.
 */
const API_BASE = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");

const deviceKey = "pliego.deviceSession";

export function currentAuth(): string | null {
  const token = sessionStorage.getItem(deviceKey) || localStorage.getItem(deviceKey);
  if (token) return "Session " + token;
  const legacy = sessionStorage.getItem("pliego.auth");
  return legacy ? "Bearer " + legacy : null;
}

function clearAuth() {
  localStorage.removeItem(deviceKey);
  sessionStorage.removeItem(deviceKey);
  sessionStorage.removeItem("pliego.auth");
  window.dispatchEvent(new Event("pliego-locked"));
}

export async function openSession(password: string, remember: boolean) {
  const { token } = await request<{ token: string }>("/api/session", {
    method: "POST", body: JSON.stringify({ password }),
  });
  if (!token) throw new Error("No se pudo iniciar la sesión.");
  const storage = remember ? localStorage : sessionStorage;
  storage.setItem(deviceKey, token);
  (remember ? sessionStorage : localStorage).removeItem(deviceKey);
  sessionStorage.removeItem("pliego.auth");
}

export async function closeSession() {
  if (currentAuth()?.startsWith("Session ")) {
    await request("/api/session", { method: "DELETE" });
  }
  clearAuth();
}

/** Hace una petición y lanza un error legible si la respuesta no es 2xx. */
export async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const headers = new Headers(options?.headers);
  if (!headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  const auth = currentAuth();
  if (auth && !headers.has("Authorization")) headers.set("Authorization", auth);
  const res = await fetch(API_BASE + url, { cache: "no-store", ...options, headers });

  if (!res.ok) {
    if (res.status === 401 && (url === "/api/access" || url === "/api/session") && auth && headers.get("Authorization") === auth && currentAuth() === auth) clearAuth();
    if (url === "/api/session" && options?.method === "POST" && res.status === 401) {
      throw new Error("La contraseña no coincide. Comprueba la clave guardada en tu iPhone o escríbela de nuevo.");
    }
    let message = `Error ${res.status}`;
    try {
      const body = await res.json();
      if (body?.error) message = body.error;
      // Si la API trae un código (ej: de Grok), lo mostramos para depurar.
      if (body?.code) message += ` [${body.code}]`;
    } catch {
      /* la respuesta no era JSON */
    }
    throw new Error(message);
  }

  return res.json() as Promise<T>;
}

/* ---------- Libros ---------- */

export const api = {
  // --- Libros ---
  listBooks: () => request<Book[]>("/api/books"),

  getBook: (id: number) => request<Book>(`/api/books/${id}`),

  searchCovers: (title: string, author: string) =>
    request<CoverOption[]>(
      `/api/books/search?title=${encodeURIComponent(title)}&author=${encodeURIComponent(author)}`
    ),

  createBook: (data: BookInput) =>
    request<Book>("/api/books", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateBook: (id: number, data: BookInput) =>
    request<Book>(`/api/books/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  deleteBook: (id: number) =>
    request<{ ok: boolean }>(`/api/books/${id}`, { method: "DELETE" }),

  recommendBooks: () =>
    request<BookRecommendation[]>("/api/books/recommend", { method: "POST" }),

  // --- Ideas (Grok) ---
  generateIdeas: (topic: string) =>
    request<{ id: number; topic: string; ideas: VideoIdea[] }>(
      "/api/grok/ideas",
      { method: "POST", body: JSON.stringify({ topic }) }
    ),

  listIdeas: () => request<SavedIdeas[]>("/api/grok/ideas"),

  // --- Diálogos con autores ---
  listAuthors: () => request<Author[]>("/api/dialogues/authors"),

  dialogueReply: (authorId: string, history: DialogueMessage[], message: string) =>
    request<{ reply: string }>("/api/dialogues/reply", {
      method: "POST",
      body: JSON.stringify({ authorId, history, message }),
    }),

  listDialogues: () => request<SavedDialogue[]>("/api/dialogues"),

  getDialogue: (id: number) => request<DialogueDetail>(`/api/dialogues/${id}`),

  saveDialogue: (authorId: string, authorName: string, messages: DialogueMessage[]) =>
    request<{ id: number }>("/api/dialogues", {
      method: "POST",
      body: JSON.stringify({ authorId, authorName, messages }),
    }),

  updateDialogue: (id: number, messages: DialogueMessage[]) =>
    request<{ ok: boolean }>(`/api/dialogues/${id}`, {
      method: "PUT",
      body: JSON.stringify({ messages }),
    }),

  deleteDialogue: (id: number) =>
    request<{ ok: boolean }>(`/api/dialogues/${id}`, { method: "DELETE" }),

  // --- Flashcards ---
  listFlashcards: () => request<Flashcard[]>("/api/flashcards"),

  dueFlashcards: () => request<Flashcard[]>("/api/flashcards/due"),

  flashcardStats: () => request<FlashcardStats>("/api/flashcards/stats"),

  createFlashcard: (data: { front: string; back: string; deck?: string; book_id?: number | null }) =>
    request<Flashcard>("/api/flashcards", { method: "POST", body: JSON.stringify(data) }),

  generateFlashcards: (bookId: number) =>
    request<{ created: number; deck: string }>("/api/flashcards/generate-from-book", {
      method: "POST",
      body: JSON.stringify({ bookId }),
    }),

  reviewFlashcard: (id: number, quality: "dificil" | "bien" | "facil") =>
    request<{ id: number }>(`/api/flashcards/${id}/review`, {
      method: "PATCH",
      body: JSON.stringify({ quality }),
    }),

  deleteFlashcard: (id: number) =>
    request<{ ok: boolean }>(`/api/flashcards/${id}`, { method: "DELETE" }),

  // --- Recursos B-roll ---
  listResources: () => request<Resource[]>("/api/resources"),

  createResource: (data: ResourceInput) =>
    request<Resource>("/api/resources", { method: "POST", body: JSON.stringify(data) }),

  deleteResource: (id: number) =>
    request<{ ok: boolean }>(`/api/resources/${id}`, { method: "DELETE" }),

  // --- Timeline intelectual ---
  getTimeline: () => request<TimelineData>("/api/timeline"),

  addTimelineEvent: (data: TimelineEventInput) =>
    request<{ id: number }>("/api/timeline/events", { method: "POST", body: JSON.stringify(data) }),

  deleteTimelineEvent: (id: number) =>
    request<{ ok: boolean }>(`/api/timeline/events/${id}`, { method: "DELETE" }),

  // --- Lectura: sesiones + highlights ---
  readingStats: () => request<ReadingStats>("/api/reading/stats"),

  readingHeatmap: () => request<Array<{ d: string; m: number }>>("/api/reading/heatmap"),

  // --- Shuffle creativo ---
  shuffle: () => request<ShuffleDraw>("/api/shuffle"),

  shuffleSpark: (draw: ShuffleDraw) =>
    request<{ spark: string }>("/api/shuffle/spark", { method: "POST", body: JSON.stringify(draw) }),

  // --- Constelación ---
  getConstelacion: () => request<GraphData>("/api/constelacion"),

  // --- Quiero leer ---
  consultBook: (title: string, author: string) =>
    request<BookConsultation>("/api/wishlist/consult", { method: "POST", body: JSON.stringify({ title, author }) }),

  listWishlist: () => request<WishItem[]>("/api/wishlist"),

  addWish: (data: { title: string; author: string; reason?: string; cover_url?: string; source?: string }) =>
    request<WishItem>("/api/wishlist", { method: "POST", body: JSON.stringify(data) }),

  moveWish: (id: number, dir: "up" | "down") =>
    request<{ ok: boolean }>(`/api/wishlist/${id}/move?dir=${dir}`, { method: "POST" }),

  promoteWish: (id: number) =>
    request<Book>(`/api/wishlist/${id}/promote`, { method: "POST" }),

  deleteWish: (id: number) =>
    request<{ ok: boolean }>(`/api/wishlist/${id}`, { method: "DELETE" }),

  // --- Escribir ---
  listWritings: () => request<WritingSummary[]>("/api/writings"),

  getWriting: (id: number) => request<Writing>(`/api/writings/${id}`),

  createWriting: (data?: { title?: string; content?: string }) =>
    request<Writing>("/api/writings", { method: "POST", body: JSON.stringify(data ?? {}) }),

  updateWriting: (id: number, data: { title?: string; content?: string }) =>
    request<Writing>(`/api/writings/${id}`, { method: "PUT", body: JSON.stringify(data) }),

  deleteWriting: (id: number) =>
    request<{ ok: boolean }>(`/api/writings/${id}`, { method: "DELETE" }),

  readingProgress: (bookId?: number) => request<ReadingProgress[]>(`/api/reading/progress${bookId ? `?bookId=${bookId}` : ""}`),
  saveProgress: (data: {
    book_id: number; previous_id: number; request_key: string; start_page: number;
    end_page: number; total_pages: number; finished: boolean; minutes: number | null; note: string | null;
  }) => request<ReadingProgress>("/api/reading/progress", { method: "POST", body: JSON.stringify(data) }),

  listSessions: (bookId?: number) =>
    request<ReadingSession[]>(`/api/reading/sessions${bookId ? `?bookId=${bookId}` : ""}`),

  createSession: (data: { book_id: number | null; minutes: number; pages?: number | null; note?: string | null }) =>
    request<ReadingSession>("/api/reading/sessions", { method: "POST", body: JSON.stringify(data) }),

  deleteSession: (id: number) =>
    request<{ ok: boolean }>(`/api/reading/sessions/${id}`, { method: "DELETE" }),

  listHighlights: (bookId?: number) =>
    request<Highlight[]>(`/api/reading/highlights${bookId ? `?bookId=${bookId}` : ""}`),

  createHighlight: (data: { book_id: number | null; text: string; note?: string | null; page?: number | null }) =>
    request<Highlight>("/api/reading/highlights", { method: "POST", body: JSON.stringify(data) }),

  deleteHighlight: (id: number) =>
    request<{ ok: boolean }>(`/api/reading/highlights/${id}`, { method: "DELETE" }),

  // --- TikTok ---
  getTikTokStats: () => request<TikTokStats>("/api/tiktok/stats"),
  getTikTokAnalytics: () => request<TikTokAnalytics>("/api/tiktok/analytics"),
  analyzeTikTok: () =>
    request<{ insights: string[] }>("/api/tiktok/analyze", { method: "POST" }),

  // --- Módulo 1: Guiones ---
  listScripts: () => request<Script[]>("/api/scripts"),
  getScript: (id: number) => request<Script>(`/api/scripts/${id}`),
  generateScript: (data: {
    topic: string;
    bookRef?: string;
    duration: string;
    tone: string;
  }) =>
    request<{ blocks: ScriptBlock[] }>("/api/scripts/generate", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  createScript: (data: Partial<Script>) =>
    request<Script>("/api/scripts", { method: "POST", body: JSON.stringify(data) }),
  updateScript: (id: number, data: Partial<Script>) =>
    request<Script>(`/api/scripts/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteScript: (id: number) =>
    request<{ ok: boolean }>(`/api/scripts/${id}`, { method: "DELETE" }),
  rewriteBlock: (fullScript: ScriptBlock[], blockIndex: number, instruction?: string) =>
    request<{ content: string }>("/api/scripts/rewrite-block", {
      method: "POST",
      body: JSON.stringify({ fullScript, blockIndex, instruction }),
    }),
  transformScript: (blocks: ScriptBlock[], mode: "viral" | "deep" | "shorter") =>
    request<{ blocks: ScriptBlock[] }>("/api/scripts/transform", {
      method: "POST",
      body: JSON.stringify({ blocks, mode }),
    }),

  // --- Módulo 2: Hooks ---
  generateHooks: (topic: string) =>
    request<{ hooks: HookItem[] }>("/api/studio/hooks", {
      method: "POST",
      body: JSON.stringify({ topic }),
    }),
  moreHooks: (hook: string, topic: string) =>
    request<{ hooks: HookItem[] }>("/api/studio/hooks/more", {
      method: "POST",
      body: JSON.stringify({ hook, topic }),
    }),

  // --- Módulo 8: Captions ---
  generateCaptions: (script: string) =>
    request<CaptionPack>("/api/studio/captions", {
      method: "POST",
      body: JSON.stringify({ script }),
    }),

  // --- Módulo 9: Repurpose ---
  repurpose: (script: string) =>
    request<RepurposePack>("/api/studio/repurpose", {
      method: "POST",
      body: JSON.stringify({ script }),
    }),

  // --- Módulo 3: Citas ---
  listQuotes: () => request<Quote[]>("/api/quotes"),
  createQuote: (data: { book_id?: number | null; text: string; page?: number | null; tags?: string | null }) =>
    request<Quote>("/api/quotes", { method: "POST", body: JSON.stringify(data) }),
  updateQuote: (id: number, data: Partial<Quote>) =>
    request<Quote>(`/api/quotes/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteQuote: (id: number) =>
    request<{ ok: boolean }>(`/api/quotes/${id}`, { method: "DELETE" }),
  quoteToVideo: (id: number) =>
    request<{ ideas: QuoteVideoIdea[] }>(`/api/quotes/${id}/to-video`, { method: "POST" }),

  // --- Módulo 4: Palabras ---
  listWords: () => request<Word[]>("/api/words"),
  analyzeWord: (word: string) =>
    request<Word>("/api/words/analyze", { method: "POST", body: JSON.stringify({ word }) }),
  setWordStatus: (id: number, status: string) =>
    request<{ ok: boolean; status: string }>(`/api/words/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
  deleteWord: (id: number) =>
    request<{ ok: boolean }>(`/api/words/${id}`, { method: "DELETE" }),

  // --- Módulo 5: Pipeline (kanban) ---
  listPipeline: () => request<PipelineCard[]>("/api/pipeline"),
  createCard: (data: Partial<PipelineCard>) =>
    request<PipelineCard>("/api/pipeline", { method: "POST", body: JSON.stringify(data) }),
  updateCard: (id: number, data: Partial<PipelineCard>) =>
    request<PipelineCard>(`/api/pipeline/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteCard: (id: number) =>
    request<{ ok: boolean }>(`/api/pipeline/${id}`, { method: "DELETE" }),

  // --- Módulo 6: Series ---
  listSeries: () => request<Series[]>("/api/series"),
  createSeries: (data: Partial<Series>) =>
    request<Series>("/api/series", { method: "POST", body: JSON.stringify(data) }),
  deleteSeries: (id: number) =>
    request<{ ok: boolean }>(`/api/series/${id}`, { method: "DELETE" }),
  listEpisodes: (seriesId: number) =>
    request<SeriesEpisode[]>(`/api/series/${seriesId}/episodes`),
  nextEpisode: (seriesId: number, topic: string) =>
    request<SeriesEpisode>(`/api/series/${seriesId}/next`, {
      method: "POST",
      body: JSON.stringify({ topic }),
    }),

  // --- Módulo 7: Inspiración ---
  listInspiration: () => request<InspirationItem[]>("/api/inspiration"),
  createInspiration: (data: Partial<InspirationItem>) =>
    request<InspirationItem>("/api/inspiration", { method: "POST", body: JSON.stringify(data) }),
  deleteInspiration: (id: number) =>
    request<{ ok: boolean }>(`/api/inspiration/${id}`, { method: "DELETE" }),
  inspireFrom: (id: number) =>
    request<{ ideas: Array<{ titulo: string; conexion: string }> }>(
      `/api/inspiration/${id}/ideas`,
      { method: "POST" }
    ),

  // --- Transversal: búsqueda global ---
  search: (q: string) => request<SearchResult[]>(`/api/search?q=${encodeURIComponent(q)}`),

  // --- Oráculo (G1) ---
  oracleConsult: (question: string) =>
    request<OracleConsultation>("/api/oracle/consult", { method: "POST", body: JSON.stringify({ question }) }),
  listOracle: () => request<OracleConsultation[]>("/api/oracle"),
  deleteOracle: (id: number) => request<{ ok: boolean }>(`/api/oracle/${id}`, { method: "DELETE" }),

  // --- Mood reading (G13) ---
  mood: (mood: string) => request<MoodResult>("/api/creative/mood", { method: "POST", body: JSON.stringify({ mood }) }),

  // --- Recetario de hooks (G15) ---
  adaptHook: (formula: string, topic: string) =>
    request<{ text: string }>("/api/creative/hook", { method: "POST", body: JSON.stringify({ formula, topic }) }),

  // --- Palabra inmersiva (G7) ---
  wordQuote: (word: string) =>
    request<{ text: string }>("/api/creative/word-quote", { method: "POST", body: JSON.stringify({ word }) }),

  // --- Fase G2 ---
  cadaver: (fragment: string) =>
    request<{ text: string }>("/api/creative/cadaver", { method: "POST", body: JSON.stringify({ fragment }) }),
  toScript: (text: string) =>
    request<{ script: string }>("/api/creative/to-script", { method: "POST", body: JSON.stringify({ text }) }),
  highlightAnalyze: (text: string) =>
    request<{ subrayados: string[]; conceptos: string[]; idea_video: string; conexiones: string[] }>(
      "/api/creative/highlight-analyze",
      { method: "POST", body: JSON.stringify({ text }) }
    ),
  dialogueCross: (aId: string, bId: string, topic: string, transcript: string, speaker: "a" | "b") =>
    request<{ reply: string }>("/api/dialogues/cross", {
      method: "POST",
      body: JSON.stringify({ aId, bId, topic, transcript, speaker }),
    }),

  // --- Mapa emocional (G3) ---
  emotionMap: () => request<EmotionBook[]>("/api/emotionmap"),
  setBookMood: (bookId: number, x: number, y: number) =>
    request<{ ok: boolean }>(`/api/emotionmap/${bookId}`, { method: "PUT", body: JSON.stringify({ x, y }) }),

  // --- Árbol de influencias (G5) ---
  listInfluences: () => request<InflNode[]>("/api/influences"),
  addInfluence: (data: { name: string; parent_id?: number | null; note?: string; key_works?: string }) =>
    request<InflNode>("/api/influences", { method: "POST", body: JSON.stringify(data) }),
  deleteInfluence: (id: number) => request<{ ok: boolean }>(`/api/influences/${id}`, { method: "DELETE" }),
  expandInfluence: (id: number) => request<InflNode[]>(`/api/influences/${id}/expand`, { method: "POST" }),

  // --- Narrativas ramificadas ---
  listNarratives: () => request<Narrative[]>("/api/narratives"),
  createNarrative: (data: { title: string; logline?: string }) =>
    request<Narrative>("/api/narratives", { method: "POST", body: JSON.stringify(data) }),
  getNarrative: (id: number) => request<{ narrative: Narrative; beats: Beat[] }>(`/api/narratives/${id}`),
  updateNarrative: (id: number, data: { title?: string; logline?: string }) =>
    request<Narrative>(`/api/narratives/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteNarrative: (id: number) => request<{ ok: boolean }>(`/api/narratives/${id}`, { method: "DELETE" }),
  addBeat: (narrativeId: number, data: { title: string; body?: string; parent_id?: number | null }) =>
    request<Beat>(`/api/narratives/${narrativeId}/beats`, { method: "POST", body: JSON.stringify(data) }),
  updateBeat: (beatId: number, data: { title?: string; body?: string }) =>
    request<Beat>(`/api/narratives/beats/${beatId}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteBeat: (beatId: number) =>
    request<{ ok: boolean }>(`/api/narratives/beats/${beatId}`, { method: "DELETE" }),
  branchBeat: (beatId: number) =>
    request<Beat[]>(`/api/narratives/beats/${beatId}/branch`, { method: "POST" }),
  importNarrative: (text: string, filename?: string) =>
    request<{ narrative: Narrative; beats: Beat[] }>("/api/narratives/import", {
      method: "POST",
      body: JSON.stringify({ text, filename }),
    }),

  // --- Métricas poéticas (G12) ---
  poetics: (text: string) =>
    request<{ sabor: string; ritmo: string; densidad: string; sugerencias: string[] }>(
      "/api/creative/poetics",
      { method: "POST", body: JSON.stringify({ text }) }
    ),

  // --- Debate (G17) ---
  debateStart: (thesis: string) =>
    request<{ debatientes: Array<{ name: string; postura: string; apertura: string }> }>(
      "/api/creative/debate-start",
      { method: "POST", body: JSON.stringify({ thesis }) }
    ),
  debateFeedback: (thesis: string, transcript: string) =>
    request<{ text: string }>("/api/creative/debate-feedback", { method: "POST", body: JSON.stringify({ thesis, transcript }) }),

  // --- Nicho map (G18) ---
  nichoNext: (nicho: string) =>
    request<{ text: string }>("/api/creative/nicho-next", { method: "POST", body: JSON.stringify({ nicho }) }),

  // --- Taller de escritura ---
  courseOverview: () => request<CourseOverview>("/api/course"),
  courseDay: (day: number) => request<CourseDayFull>(`/api/course/${day}`),
  courseGenerate: (day: number, feedback?: string) =>
    request<{ theory: string; exercise: string; criteria: string[] }>(`/api/course/${day}/generate`, {
      method: "POST",
      body: JSON.stringify({ feedback: feedback ?? "" }),
    }),
  courseSaveText: (day: number, text: string) =>
    request<{ ok: boolean }>(`/api/course/${day}/text`, { method: "POST", body: JSON.stringify({ text }) }),
  courseEvaluate: (day: number) =>
    request<{ score: number; score_detail: Record<string, number>; score_reason: { veredicto: string; fuerte: string; mejora: string } }>(
      `/api/course/${day}/evaluate`,
      { method: "POST" }
    ),

  // --- Banco de ideas ---
  listNotes: (category?: string) =>
    request<Note[]>(`/api/notes${category ? `?category=${encodeURIComponent(category)}` : ""}`),

  createNote: (data: { title: string; content: string; category: string }) =>
    request<Note>("/api/notes", { method: "POST", body: JSON.stringify(data) }),

  updateNote: (id: number, data: { title?: string; content?: string; category?: string }) =>
    request<Note>(`/api/notes/${id}`, { method: "PUT", body: JSON.stringify(data) }),

  deleteNote: (id: number) =>
    request<{ ok: boolean }>(`/api/notes/${id}`, { method: "DELETE" }),

  rateNote: (id: number) => request<Note>(`/api/notes/${id}/rate`, { method: "POST" }),
  structureNote: (id: number) => request<Note>(`/api/notes/${id}/structure`, { method: "POST" }),
  researchNote: (id: number) => request<Note>(`/api/notes/${id}/research`, { method: "POST" }),

  // --- Backup / restore ---
  getBackup: () => request<BackupFile>("/api/backup"),

  restore: (data: Record<string, unknown[]>) =>
    request<{ ok: boolean }>("/api/restore", { method: "POST", body: JSON.stringify({ data }) }),
};
