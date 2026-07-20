import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api, type Beat, type Narrative } from "../lib/api";
import { notifyError, notifyGrokError } from "../lib/notify";

/**
 * ÁRBOL DE UNA NARRATIVA — beats ramificados (indentados). Cada beat lleva
 * título + texto largo; puede añadir ramas hijas a mano o pedir sugerencias a la IA.
 */
export default function NarrativaArbol() {
  const { id } = useParams();
  const narrativeId = Number(id);
  const navigate = useNavigate();

  const [narrative, setNarrative] = useState<Narrative | null>(null);
  const [beats, setBeats] = useState<Beat[]>([]);
  const [addingRoot, setAddingRoot] = useState(false);
  const [busy, setBusy] = useState<number | null>(null);

  function load() {
    api
      .getNarrative(narrativeId)
      .then((d) => {
        setNarrative(d.narrative);
        setBeats(d.beats);
      })
      .catch(() => {});
  }
  useEffect(load, [narrativeId]);

  const childrenOf = (pid: number | null) => beats.filter((b) => b.parent_id === pid);

  async function addBeat(parent_id: number | null, title: string, body: string) {
    if (!title.trim()) return;
    try {
      await api.addBeat(narrativeId, { title: title.trim(), body, parent_id });
      load();
    } catch (e) {
      notifyError(e);
    }
  }

  async function saveBeat(beatId: number, title: string, body: string) {
    try {
      await api.updateBeat(beatId, { title, body });
      load();
    } catch (e) {
      notifyError(e);
    }
  }

  async function removeBeat(beatId: number) {
    if (!confirm("¿Borrar este beat y todas sus ramas?")) return;
    try {
      await api.deleteBeat(beatId);
      load();
    } catch (e) {
      notifyError(e);
    }
  }

  async function branch(beatId: number) {
    setBusy(beatId);
    try {
      const updated = await api.branchBeat(beatId);
      setBeats(updated);
    } catch (e) {
      notifyGrokError(e, () => branch(beatId));
    } finally {
      setBusy(null);
    }
  }

  if (!narrative) {
    return <div className="mx-auto max-w-3xl p-8 text-center text-muted">Cargando narrativa…</div>;
  }

  const roots = childrenOf(null);

  return (
    <div className="mx-auto max-w-3xl">
      <button onClick={() => navigate("/narrativas")} className="mb-3 text-sm text-muted hover:text-cream">
        ← Narrativas
      </button>

      <div className="mb-5">
        <h1 className="text-4xl text-cream">{narrative.title}</h1>
        {narrative.logline && <p className="mt-1 text-muted">{narrative.logline}</p>}
      </div>

      <div className="space-y-1">
        {roots.map((b) => (
          <BeatNode
            key={b.id}
            beat={b}
            depth={0}
            childrenOf={childrenOf}
            busy={busy}
            onAdd={addBeat}
            onSave={saveBeat}
            onRemove={removeBeat}
            onBranch={branch}
          />
        ))}
      </div>

      <div className="mt-4">
        {addingRoot ? (
          <AddInline
            onAdd={(t, body) => {
              addBeat(null, t, body);
              setAddingRoot(false);
            }}
            onCancel={() => setAddingRoot(false)}
          />
        ) : (
          <button onClick={() => setAddingRoot(true)} className="btn-ghost !px-4 !py-2 text-sm">
            + Punto de partida
          </button>
        )}
      </div>

      {roots.length === 0 && !addingRoot && (
        <p className="mt-4 text-muted">Empieza con un punto de partida: la escena o idea inicial de tu historia.</p>
      )}
    </div>
  );
}

/* ---------- Nodo recursivo ---------- */

interface NodeProps {
  beat: Beat;
  depth: number;
  childrenOf: (pid: number | null) => Beat[];
  busy: number | null;
  onAdd: (parent_id: number | null, title: string, body: string) => void;
  onSave: (beatId: number, title: string, body: string) => void;
  onRemove: (beatId: number) => void;
  onBranch: (beatId: number) => void;
}

function BeatNode({ beat, depth, childrenOf, busy, onAdd, onSave, onRemove, onBranch }: NodeProps) {
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(beat.title);
  const [body, setBody] = useState(beat.body);
  const kids = childrenOf(beat.id);

  return (
    <div className={depth > 0 ? "ml-3 border-l border-border pl-3 md:ml-4 md:pl-4" : ""}>
      <div className="card my-1.5 p-3">
        {editing ? (
          <div className="space-y-2">
            <input
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="input !py-1.5"
              placeholder="Título del beat…"
            />
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={4}
              className="input resize-y"
              placeholder="Desarrolla la escena o idea…"
            />
            <div className="flex gap-2">
              <button
                onClick={() => {
                  if (title.trim()) onSave(beat.id, title.trim(), body);
                  setEditing(false);
                }}
                className="btn-gold !px-3 !py-1 text-sm"
              >
                Guardar
              </button>
              <button
                onClick={() => {
                  setTitle(beat.title);
                  setBody(beat.body);
                  setEditing(false);
                }}
                className="btn-ghost !px-3 !py-1 text-sm"
              >
                Cancelar
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-start justify-between gap-2">
              <span className="font-serif text-lg text-cream">{beat.title}</span>
              <div className="flex shrink-0 items-center gap-2 text-xs">
                <button
                  onClick={() => onBranch(beat.id)}
                  disabled={busy === beat.id}
                  className="text-gold hover:underline disabled:opacity-50"
                  title="La IA propone 3 ramas"
                >
                  {busy === beat.id ? "…" : "✨ ramas"}
                </button>
                <button onClick={() => setAdding((v) => !v)} className="text-muted hover:text-cream" title="Añadir rama">
                  +
                </button>
                <button onClick={() => setEditing(true)} className="text-muted hover:text-cream" title="Editar">
                  ✎
                </button>
                <button onClick={() => onRemove(beat.id)} className="text-muted hover:text-rose-400" title="Borrar">
                  ✕
                </button>
              </div>
            </div>
            {beat.body && <p className="mt-1 whitespace-pre-wrap text-sm text-muted">{beat.body}</p>}
          </>
        )}

        {adding && (
          <div className="mt-2">
            <AddInline
              onAdd={(t, b) => {
                onAdd(beat.id, t, b);
                setAdding(false);
              }}
              onCancel={() => setAdding(false)}
            />
          </div>
        )}
      </div>

      {kids.map((k) => (
        <BeatNode
          key={k.id}
          beat={k}
          depth={depth + 1}
          childrenOf={childrenOf}
          busy={busy}
          onAdd={onAdd}
          onSave={onSave}
          onRemove={onRemove}
          onBranch={onBranch}
        />
      ))}
    </div>
  );
}

/* ---------- Editor inline para añadir un beat ---------- */

function AddInline({ onAdd, onCancel }: { onAdd: (title: string, body: string) => void; onCancel: () => void }) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  return (
    <div className="space-y-2 rounded-lg border border-border bg-carbon/40 p-2">
      <input
        autoFocus
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") onAdd(title, body);
          if (e.key === "Escape") onCancel();
        }}
        placeholder="Título de la rama…"
        className="input !py-1.5"
      />
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        rows={3}
        placeholder="Desarrolla la idea (opcional)…"
        className="input resize-y"
      />
      <div className="flex gap-2">
        <button onClick={() => onAdd(title, body)} className="btn-gold !px-3 !py-1 text-sm">
          Añadir
        </button>
        <button onClick={onCancel} className="btn-ghost !px-3 !py-1 text-sm">
          Cancelar
        </button>
      </div>
    </div>
  );
}
