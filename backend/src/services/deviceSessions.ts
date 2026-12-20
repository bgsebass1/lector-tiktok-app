// Only a random device credential leaves the server. Rotating the library
// password changes the lookup key and invalidates previously issued sessions.
import { createHmac, randomBytes } from "node:crypto";

type SessionStore = { prepare(sql: string): {
  run(...params: (string | number)[]): unknown;
  get(...params: (string | number)[]): unknown;
} };

export const sessionSchema = "CREATE TABLE IF NOT EXISTS device_sessions (id TEXT PRIMARY KEY, expires_at INTEGER NOT NULL)";
function sessionId(token: string, password: string) {
  return createHmac("sha256", password).update("pliego-device:" + token).digest("hex");
}

export async function issueSession(store: SessionStore, password: string) {
  const token = randomBytes(32).toString("hex");
  const now = Date.now();
  await store.prepare("DELETE FROM device_sessions WHERE expires_at <= ?").run(now);
  await store.prepare("INSERT INTO device_sessions(id, expires_at) VALUES (?, ?)").run(
    sessionId(token, password), now + 30 * 86400000
  );
  return { token };
}

export async function checkSession(store: SessionStore, header: string, password: string, renew = false) {
  const match = /^Session ([a-f0-9]{64})$/.exec(header);
  if (!match) return false;
  const id = sessionId(match[1], password);
  const now = Date.now();
  const session = await store.prepare("SELECT expires_at FROM device_sessions WHERE id = ? AND expires_at > ?")
    .get(id, now) as { expires_at: number } | undefined;
  if (!session) return false;
  if (renew && session.expires_at < now + 29 * 86400000) {
    await store.prepare("UPDATE device_sessions SET expires_at = ? WHERE id = ? AND expires_at > ?")
      .run(now + 30 * 86400000, id, now);
  }
  return true;
}

export async function revokeSession(store: SessionStore, header: string, password: string) {
  const token = header.slice("Session ".length);
  await store.prepare("DELETE FROM device_sessions WHERE id = ?").run(sessionId(token, password));
}
