import test from "node:test";
import assert from "node:assert/strict";
import { WritingQueue, type WritingText } from "../src/lib/writingQueue.ts";

test("al salir mientras se guarda, incluso deshacer el último cambio se conserva en orden", async () => {
  let finish!: () => void;
  const sent: string[] = [];
  const drafts: (WritingText | null)[] = [];
  const queue = new WritingQueue(async text => {
    sent.push(text.content);
    if (sent.length === 1) await new Promise<void>(resolve => { finish = resolve; });
  }, text => drafts.push(text));
  queue.edit({title: "Diario", content: "uno"});
  const writing = queue.flush();
  queue.edit({title: "Diario", content: "dos"});
  queue.edit({title: "Diario", content: ""});
  assert.equal(queue.flush(), writing);
  finish();
  await writing;
  assert.deepEqual(sent, ["uno", ""]);
  assert.equal(drafts.at(-1), null);
  assert.equal(queue.state, "saved");
});

test("una caída de red conserva el borrador hasta que el servidor confirma el reintento", async () => {
  let offline = true;
  const queue = new WritingQueue(async () => { if (offline) throw Error("offline"); }, () => {});
  queue.edit({title: "Nota", content: "Final"});
  await queue.flush();
  assert.equal(queue.state, "error");
  assert.equal(queue.pending?.content, "Final");
  offline = false;
  await queue.flush();
  assert.equal(queue.state, "saved");
  assert.equal(queue.pending, null);
});
