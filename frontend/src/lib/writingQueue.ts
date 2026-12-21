export type WritingText = { title: string; content: string };
export type SaveState = "idle" | "pending" | "saving" | "saved" | "error";

/** Una petición por escrito. Si se edita durante el envío, se envía la versión más reciente después. */
export class WritingQueue {
  pending: WritingText | null = null;
  state: SaveState = "idle";
  running: Promise<void> | null = null;
  private timer?: ReturnType<typeof setTimeout>;
  private listeners = new Set<() => void>();

  private send: (text: WritingText) => Promise<unknown>;
  private persist: (text: WritingText | null) => void;
  constructor(send: (text: WritingText) => Promise<unknown>, persist: (text: WritingText | null) => void) {
    this.send = send;
    this.persist = persist;
  }

  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => { this.listeners.delete(fn); };
  };
  snapshot = () => this.state;
  private status(value: SaveState) {
    this.state = value;
    for (const listener of this.listeners) listener();
  }

  edit(text: WritingText) {
    this.pending = text;
    this.persist(text);
    this.status("pending");
    clearTimeout(this.timer);
    this.timer = setTimeout(() => { void this.flush(); }, 600);
  }

  flush = (): Promise<void> => {
    clearTimeout(this.timer);
    if (this.running) return this.running;
    if (!this.pending) return Promise.resolve();
    this.running = this.drain().finally(() => { this.running = null; });
    return this.running;
  };

  private async drain() {
    while (this.pending) {
      const sending = this.pending;
      this.status("saving");
      try { await this.send(sending); }
      catch { this.status("error"); return; }
      if (this.pending === sending) {
        this.pending = null;
        this.persist(null);
        this.status("saved");
      }
    }
  }
}
