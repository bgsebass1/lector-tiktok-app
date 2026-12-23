import type { Book, ReadingProgress, ReadingSession } from "./api";

export interface ReadingCard {
  label: string;
  title: string;
  footer: string;
  cover?: string | null;
  progress?: { end: number; total: number };
  books?: { title: string; minutes: number; cover?: string | null }[];
  metrics?: [string, string][];
  days?: { name: string; minutes: number }[];
}

function localDate(value: string) {
  // SQLite stores UTC without a timezone suffix.
  return new Date(/^\d{4}-\d\d-\d\d \d\d:/.test(value) ? value.replace(" ", "T") + "Z" : value);
}

function dateLabel(value: Date) {
  return value.toLocaleDateString("es", { day: "numeric", month: "short" });
}

export function quoteCard(q: { text: string; page: number | null; created_at: string; book_title: string | null }, author?: string | null, cover?: string | null): ReadingCard {
  return {
    label: "Subrayado · " + dateLabel(localDate(q.created_at)),
    title: "«" + q.text + "»",
    footer: [q.book_title, author, q.page != null && "pág. " + q.page].filter(Boolean).join(" · "),
    cover,
  };
}

export function sessionCard(s: ReadingSession, cover?: string | null): ReadingCard {
  const metrics: [string, string][] = [[String(s.minutes), "Minutos"]];
  if (s.pages != null) {
    metrics.push([String(s.pages), "Páginas"]);
    if (s.minutes > 0) metrics.push([String(Math.round(s.pages * 60 / s.minutes)), "Pág./hora"]);
  }
  const date = localDate(s.created_at);
  const progress = s.end_page != null && s.total_pages ? { end: s.end_page, total: s.total_pages } : undefined;
  return { label: (s.finished ? "Libro terminado" : "Sesión") + " · " + dateLabel(date) + " · " +
      date.toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" }),
    title: s.book_title || "Lectura", cover, metrics, progress,
    footer: progress && s.start_page != null ? `De la página ${s.start_page} a la ${progress.end}` : "" };

}

export function checkpointCard(p: ReadingProgress, book: Book): ReadingCard {
  const card = sessionCard({ ...p, id: -p.id, book_title: book.title, minutes: p.minutes ?? 0,
    pages: p.end_page - p.start_page, note: null }, book.cover_url);
  if (p.minutes === null) {
    card.label = (p.finished ? "Libro terminado" : "Avance de lectura") + " · " + dateLabel(localDate(p.created_at));
    card.metrics = undefined;
  }
  return card;
}

export function dayCard(sessions: ReadingSession[], selected: ReadingSession, cover?: string | null): ReadingCard {
  const date = localDate(selected.created_at);
  const rows = sessions.filter(row => row.book_id === selected.book_id &&
    localDate(row.created_at).toDateString() === date.toDateString());
  const minutes = rows.reduce((sum, row) => sum + row.minutes, 0);
  const pages = rows.every(row => row.pages != null)
    ? rows.reduce((sum, row) => sum + (row.pages ?? 0), 0) : null;
  const card = sessionCard({ ...selected, minutes, pages }, cover);
  return { ...card, progress: undefined, label: "Lectura del día · " + dateLabel(date),
    footer: rows.length === 1 ? "1 sesión" : rows.length + " sesiones" };
}

export function weekCard(sessions: ReadingSession[], library: Book[], today = new Date()): ReadingCard {
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(today);
    date.setDate(date.getDate() - 6 + i);
    return { date, name: date.toLocaleDateString("es", { weekday: "short" }), minutes: 0 };
  });
  const books = new Map<number | null, { title: string; minutes: number; cover?: string | null }>();
  for (const s of sessions) {
    const day = days.find(d => d.date.toDateString() === localDate(s.created_at).toDateString());
    if (!day) continue;
    day.minutes += s.minutes;
    const title = s.book_title || "Lectura sin libro";
    const book = books.get(s.book_id) ?? { title, minutes: 0, cover: library.find(b => b.id === s.book_id)?.cover_url };
    book.minutes += s.minutes;
    books.set(s.book_id, book);
  }
  const total = days.reduce((sum, day) => sum + day.minutes, 0);
  return {
    label: dateLabel(days[0].date) + " — " + dateLabel(today),
    title: (total >= 60 ? Math.floor(total / 60) + " h " + total % 60 + " min" : total + " min") + " de lectura",
    days,
    footer: "",
    books: [...books.values()].sort((a, b) => b.minutes - a.minutes),
  };
}

export function cardText(card: ReadingCard) {
  return [card.label, card.title, card.metrics?.map(([v, k]) => v + " " + k).join(" · "),
    card.days?.map(d => d.name + " " + d.minutes + " min").join(" · "), card.books?.map(b => b.title + " · " + b.minutes + " min").join("\n"), card.footer, card.progress && `Página ${card.progress.end} de ${card.progress.total}`].filter(Boolean).join("\n");
}

async function loadCover(url?: string | null): Promise<HTMLImageElement | null> {
  if (!url) return null;
  return new Promise(resolve => {
    const img = new Image();
    const timeout = window.setTimeout(() => resolve(null), 2500);
    const finish = (result: HTMLImageElement | null) => { clearTimeout(timeout); resolve(result); };
    img.crossOrigin = "anonymous";
    img.onload = () => finish(img);
    img.onerror = () => finish(null);
    img.src = url;
  });
}

export async function drawCard(card: ReadingCard, format: "historia" | "publicacion" | "tarjeta"): Promise<File> {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = format === "historia" ? 1920 : 1350;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Imagen no disponible");
  const height = format === "tarjeta" ? 1920 : canvas.height;
  const bg = ctx.createLinearGradient(0, 0, 1080, height);
  bg.addColorStop(0, "#755740"); bg.addColorStop(.49, "#332b28"); bg.addColorStop(1, "#17171c");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1080, height);
  const img = await loadCover(card.cover);
  const x = 112, width = 856;
  function lines(text: string, size: number, serif: boolean, available = width) {
    ctx!.font = size + (serif ? "px Georgia, serif" : "px sans-serif");
    const result: string[] = [];
    for (const p of text.split("\n")) {
      let line = "";
      for (const word of p.trim().split(/\s+/)) {
        if (line && ctx!.measureText(line + " " + word).width > available) { result.push(line); line = ""; }
        for (const letter of (line ? " " : "") + word) {
          if (ctx!.measureText(line + letter).width > available) { result.push(line); line = ""; }
          line += letter;
        }
      }
      result.push(line);
    }
    return result;
  }
  const withBook = !card.days;
  const coverWidth = card.metrics ? 145 : 225;
  const coverHeight = coverWidth * 1.5;
  const textX = withBook ? x + coverWidth + 44 : x;
  const textWidth = width - (textX - x);
  const footer = card.footer ? lines(card.footer, 30, false, textWidth) : [];
  let size = card.metrics ? 51 : 55;
  let heading = lines(card.title, size, true, textWidth);
  function bodyHeight() {
    return Math.max(withBook ? coverHeight : 0, 60 + heading.length * size * 1.18 + 20 + footer.length * 39);
  }
  const bookRows = card.books ?? [];
  const extra = bookRows.length * 92 + 106 + (card.metrics ? 164 : 0) + (card.days ? 200 : 0) + (card.progress ? 100 : 0);
  while (extra + bodyHeight() > height - 100 && size > 26) {
    size -= 2;
    heading = lines(card.title, size, true, textWidth);
  }
  const box = Math.ceil(extra + bodyHeight());
  if (box > height - 100) throw new Error("Texto demasiado largo");
  if (format === "tarjeta") canvas.height = box + 32;
  const top = (canvas.height - box) / 2;
  ctx.fillStyle = "#1a1918";
  ctx.beginPath(); ctx.roundRect(50, top, 980, box, 38); ctx.fill();
  const bodyTop = top + 48;
  if (withBook) {
    if (img) {
      const scale = Math.min(coverWidth / img.width, coverHeight / img.height);
      ctx.drawImage(img, x + (coverWidth - img.width * scale) / 2, bodyTop, img.width * scale, img.height * scale);
    } else {
      ctx.fillStyle = "#714c42"; ctx.fillRect(x, bodyTop, coverWidth, coverHeight);
      ctx.fillStyle = "#dfba8b"; ctx.fillRect(x + 12, bodyTop, 3, coverHeight);
      ctx.font = "italic 34px Georgia"; ctx.fillText("Pliego", x + 26, bodyTop + coverHeight * .55);
    }
  }
  ctx.textBaseline = "top";
  ctx.fillStyle = "#d0b992"; ctx.font = "28px sans-serif"; ctx.fillText(card.label, textX, bodyTop, textWidth);
  let y = bodyTop + 60;
  ctx.fillStyle = "#fff3e2"; ctx.font = size + "px Georgia, serif";
  for (const line of heading) { ctx.fillText(line, textX, y); y += size * 1.18; }
  y += 20; ctx.fillStyle = "#cdc6bd"; ctx.font = "30px sans-serif";
  for (const line of footer) { ctx.fillText(line, textX, y); y += 39; }
  y = bodyTop + bodyHeight() + 24;
  if (card.metrics || card.days) {
    ctx.fillStyle = "#51483f"; ctx.fillRect(x, y, width, 2); y += 30;
  }
  if (card.metrics) {
    card.metrics.forEach(([v, k], i) => {
      const left = x + i * width / card.metrics!.length;
      ctx.fillStyle = "#fff3e2"; ctx.font = "58px sans-serif"; ctx.fillText(v, left, y);
      ctx.fillStyle = "#dfba8b"; ctx.font = "28px sans-serif"; ctx.fillText(k, left, y + 66);
    });
    y += 132;
  }
  if (card.days) {
    const max = Math.max(1, ...card.days.map(d => d.minutes));
    card.days.forEach((d, i) => {
      const left = x + i * width / 7;
      const bar = 90 * d.minutes / max;
      ctx.fillStyle = "#dfba8b"; ctx.fillRect(left, y + 90 - bar, 76, Math.max(2, bar));
      ctx.font = "26px sans-serif"; ctx.fillText(d.minutes + "′", left, y + 102);
      ctx.fillStyle = "#cdc6bd"; ctx.fillText(d.name, left, y + 138);
    });
    y += 200;
  }
  const thumbnails = await Promise.all(bookRows.map(b => loadCover(b.cover)));
  bookRows.forEach((book, i) => {
    const thumb = thumbnails[i];
    if (thumb) ctx.drawImage(thumb, x, y, 48, 72);
    else { ctx.fillStyle = "#714c42"; ctx.fillRect(x, y, 48, 72); }
    ctx.font = "32px sans-serif"; ctx.fillStyle = "#fff3e2";
    ctx.fillText(book.title, x + 72, y + 16, width - 270);
    ctx.textAlign = "right"; ctx.fillText(book.minutes + " min", x + width, y + 16); ctx.textAlign = "left";
    y += 92;
  });
  if (card.progress) {
    const { end, total } = card.progress;
    ctx.fillStyle = "#4d4741"; ctx.fillRect(x, y, width, 8);
    ctx.fillStyle = "#dfba8b"; ctx.fillRect(x, y, width * end / total, 8);
    ctx.font = "28px sans-serif"; ctx.fillText(`Página ${end} de ${total}`, x, y + 25);
  }
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("Imagen no disponible");
  return new File([blob], "pliego-" + format + ".png", { type: "image/png" });
}
