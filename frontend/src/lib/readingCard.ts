import type { ReadingSession } from "./api";

export interface ReadingCard {
  label: string;
  title: string;
  footer: string;
  cover?: string | null;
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
  return { label: "Sesión de lectura", title: s.book_title || "Lectura", cover, metrics, footer: dateLabel(localDate(s.created_at)) };
}

export function weekCard(sessions: ReadingSession[], today = new Date()): ReadingCard {
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(today);
    date.setDate(date.getDate() - 6 + i);
    return { date, name: date.toLocaleDateString("es", { weekday: "short" }), minutes: 0 };
  });
  const books = new Map<string, number>();
  for (const s of sessions) {
    const day = days.find(d => d.date.toDateString() === localDate(s.created_at).toDateString());
    if (!day) continue;
    day.minutes += s.minutes;
    const title = s.book_title || "Lectura sin libro";
    books.set(title, (books.get(title) || 0) + s.minutes);
  }
  const total = days.reduce((sum, day) => sum + day.minutes, 0);
  return {
    label: dateLabel(days[0].date) + " — " + dateLabel(today),
    title: total + " min de lectura",
    days,
    footer: Array.from(books).sort((a, b) => b[1] - a[1]).map(([title, min]) => title + " · " + min + " min").join("\n"),
  };
}

export function cardText(card: ReadingCard) {
  return [card.label, card.title, card.metrics?.map(([v, k]) => v + " " + k).join(" · "),
    card.days?.map(d => d.name + " " + d.minutes + " min").join(" · "), card.footer].filter(Boolean).join("\n");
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

export async function drawCard(card: ReadingCard, story: boolean): Promise<File> {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = story ? 1920 : 1350;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Imagen no disponible");
  const height = canvas.height;
  const bg = ctx.createLinearGradient(0, 0, 1080, height);
  bg.addColorStop(0, "#755740"); bg.addColorStop(.49, "#332b28"); bg.addColorStop(1, "#17171c");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1080, height);
  const img = await loadCover(card.cover);
  const x = 112, width = 856;
  function lines(text: string, size: number, serif: boolean) {
    ctx!.font = size + (serif ? "px Georgia, serif" : "px sans-serif");
    const result: string[] = [];
    for (const p of text.split("\n")) {
      let line = "";
      for (const word of p.trim().split(/\s+/)) {
        if (line && ctx!.measureText(line + " " + word).width > width) { result.push(line); line = ""; }
        for (const letter of (line ? " " : "") + word) {
          if (ctx!.measureText(line + letter).width > width) { result.push(line); line = ""; }
          line += letter;
        }
      }
      result.push(line);
    }
    return result;
  }
  let size = 76;
  let heading = lines(card.title, size, true);
  const footer = card.footer ? lines(card.footer, 32, false) : [];
  const fixed = 285 + (img ? 170 : 0) + footer.length * 41 + (card.metrics ? 132 : 0) + (card.days ? 200 : 0);
  while (fixed + heading.length * size * 1.18 > height - 100 && size > 30) {
    size -= 2;
    heading = lines(card.title, size, true);
  }
  const box = fixed + heading.length * size * 1.18;
  if (box > height - 100) throw new Error("Texto demasiado largo");
  const top = (height - box) / 2;
  ctx.fillStyle = "#191919";
  ctx.beginPath(); ctx.roundRect(50, top, 980, box, 45); ctx.fill();
  ctx.fillStyle = "#dfba8b"; ctx.font = "36px Georgia"; ctx.fillText("Pliego", x, top + 78);
  ctx.textAlign = "right"; ctx.font = "28px sans-serif"; ctx.fillText(card.label, 968, top + 78);
  ctx.textAlign = "left"; ctx.fillStyle = "#594e45"; ctx.fillRect(x, top + 114, width, 2);
  let y = top + 162;
  if (img) { ctx.drawImage(img, x, y, Math.min(200, 145 * img.width / img.height), 145); y += 170; }
  ctx.textBaseline = "top"; ctx.fillStyle = "#fff3e2"; ctx.font = size + "px Georgia, serif";
  for (const line of heading) { ctx.fillText(line, x, y); y += size * 1.18; }
  y += 35;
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
  ctx.fillStyle = "#cdc6bd"; ctx.font = "32px sans-serif";
  for (const line of footer) { ctx.fillText(line, x, y); y += 41; }
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("Imagen no disponible");
  return new File([blob], "pliego-" + (story ? "historia" : "publicacion") + ".png", { type: "image/png" });
}
