// Pliego · standalone Cloudflare Worker. Built from cloudflare/ and backend/src/.
const schema="CREATE TABLE IF NOT EXISTS books (\n      id INTEGER PRIMARY KEY AUTOINCREMENT,\n      title TEXT NOT NULL,\n      author TEXT NOT NULL,\n      year INTEGER,\n      cover_url TEXT,\n      rating INTEGER,\n      notes TEXT,\n      themes TEXT,\n      read_date TEXT,\n      created_at TEXT DEFAULT CURRENT_TIMESTAMP\n    );\n\n    CREATE TABLE IF NOT EXISTS ideas (\n      id INTEGER PRIMARY KEY AUTOINCREMENT,\n      topic TEXT NOT NULL,\n      content TEXT NOT NULL,\n      created_at TEXT DEFAULT CURRENT_TIMESTAMP\n    );\n\n    CREATE TABLE IF NOT EXISTS book_recommendations (\n      id INTEGER PRIMARY KEY AUTOINCREMENT,\n      title TEXT NOT NULL,\n      author TEXT NOT NULL,\n      reason TEXT,\n      based_on_books TEXT,\n      created_at TEXT DEFAULT CURRENT_TIMESTAMP\n    );\n\n    \n    CREATE TABLE IF NOT EXISTS scripts (\n      id INTEGER PRIMARY KEY AUTOINCREMENT,\n      title TEXT NOT NULL,\n      topic TEXT,\n      book_ref TEXT,\n      duration TEXT,\n      tone TEXT,\n      blocks TEXT,            \n      created_at TEXT DEFAULT CURRENT_TIMESTAMP,\n      updated_at TEXT\n    );\n\n    \n    CREATE TABLE IF NOT EXISTS script_versions (\n      id INTEGER PRIMARY KEY AUTOINCREMENT,\n      script_id INTEGER NOT NULL,\n      blocks TEXT,\n      created_at TEXT DEFAULT CURRENT_TIMESTAMP,\n      FOREIGN KEY (script_id) REFERENCES scripts(id) ON DELETE CASCADE\n    );\n\n    \n    CREATE TABLE IF NOT EXISTS quotes (\n      id INTEGER PRIMARY KEY AUTOINCREMENT,\n      book_id INTEGER,\n      text TEXT NOT NULL,\n      page INTEGER,\n      tags TEXT,\n      created_at TEXT DEFAULT CURRENT_TIMESTAMP,\n      FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE SET NULL\n    );\n\n    \n    CREATE TABLE IF NOT EXISTS words (\n      id INTEGER PRIMARY KEY AUTOINCREMENT,\n      word TEXT NOT NULL UNIQUE,\n      etymology TEXT,\n      story TEXT,\n      video_ideas TEXT,\n      status TEXT DEFAULT 'pendiente',\n      created_at TEXT DEFAULT CURRENT_TIMESTAMP\n    );\n\n    \n    CREATE TABLE IF NOT EXISTS content_pipeline (\n      id INTEGER PRIMARY KEY AUTOINCREMENT,\n      title TEXT NOT NULL,\n      category TEXT,\n      status TEXT DEFAULT 'idea',\n      script_id INTEGER,\n      scheduled_date TEXT,\n      notes TEXT,\n      tags TEXT,\n      created_at TEXT DEFAULT CURRENT_TIMESTAMP,\n      updated_at TEXT\n    );\n\n    \n    CREATE TABLE IF NOT EXISTS series (\n      id INTEGER PRIMARY KEY AUTOINCREMENT,\n      name TEXT NOT NULL,\n      description TEXT,\n      hashtag TEXT,\n      template TEXT,\n      frequency TEXT,\n      created_at TEXT DEFAULT CURRENT_TIMESTAMP\n    );\n\n    CREATE TABLE IF NOT EXISTS series_episodes (\n      id INTEGER PRIMARY KEY AUTOINCREMENT,\n      series_id INTEGER NOT NULL,\n      episode_number INTEGER,\n      title TEXT,\n      script TEXT,\n      status TEXT DEFAULT 'idea',\n      created_at TEXT DEFAULT CURRENT_TIMESTAMP,\n      FOREIGN KEY (series_id) REFERENCES series(id) ON DELETE CASCADE\n    );\n\n    \n    CREATE TABLE IF NOT EXISTS inspiration (\n      id INTEGER PRIMARY KEY AUTOINCREMENT,\n      type TEXT NOT NULL,\n      content TEXT NOT NULL,\n      description TEXT,\n      tags TEXT,\n      created_at TEXT DEFAULT CURRENT_TIMESTAMP\n    );\n\n    \n    CREATE TABLE IF NOT EXISTS dialogues (\n      id INTEGER PRIMARY KEY AUTOINCREMENT,\n      author_id TEXT NOT NULL,\n      author_name TEXT NOT NULL,\n      messages TEXT NOT NULL,        \n      created_at TEXT DEFAULT CURRENT_TIMESTAMP,\n      updated_at TEXT\n    );\n\n    \n    CREATE TABLE IF NOT EXISTS flashcards (\n      id INTEGER PRIMARY KEY AUTOINCREMENT,\n      book_id INTEGER,\n      deck TEXT NOT NULL DEFAULT 'General',\n      front TEXT NOT NULL,\n      back TEXT NOT NULL,\n      interval_days INTEGER NOT NULL DEFAULT 0,\n      ease_factor REAL NOT NULL DEFAULT 2.5,\n      reps INTEGER NOT NULL DEFAULT 0,\n      due_date TEXT,                 \n      created_at TEXT DEFAULT CURRENT_TIMESTAMP,\n      FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE SET NULL\n    );\n\n    \n    CREATE TABLE IF NOT EXISTS resources (\n      id INTEGER PRIMARY KEY AUTOINCREMENT,\n      type TEXT NOT NULL,            \n      title TEXT NOT NULL,\n      url_or_path TEXT NOT NULL,\n      description TEXT,\n      tags TEXT,\n      mood TEXT,\n      thumbnail TEXT,\n      created_at TEXT DEFAULT CURRENT_TIMESTAMP\n    );\n\n    \n    CREATE TABLE IF NOT EXISTS timeline_events (\n      id INTEGER PRIMARY KEY AUTOINCREMENT,\n      year INTEGER NOT NULL,\n      title TEXT NOT NULL,\n      description TEXT,\n      kind TEXT NOT NULL DEFAULT 'evento',   \n      created_at TEXT DEFAULT CURRENT_TIMESTAMP\n    );\n\n    \n    CREATE TABLE IF NOT EXISTS reading_sessions (\n      id INTEGER PRIMARY KEY AUTOINCREMENT,\n      book_id INTEGER,\n      minutes INTEGER NOT NULL DEFAULT 0,\n      pages INTEGER,\n      note TEXT,\n      created_at TEXT DEFAULT CURRENT_TIMESTAMP,\n      FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE SET NULL\n    );\n\n    \n    CREATE TABLE IF NOT EXISTS highlights (\n      id INTEGER PRIMARY KEY AUTOINCREMENT,\n      book_id INTEGER,\n      text TEXT NOT NULL,\n      note TEXT,\n      page INTEGER,\n      created_at TEXT DEFAULT CURRENT_TIMESTAMP,\n      FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE SET NULL\n    );\n\n    \n    CREATE TABLE IF NOT EXISTS writings (\n      id INTEGER PRIMARY KEY AUTOINCREMENT,\n      title TEXT NOT NULL DEFAULT 'Sin título',\n      content TEXT NOT NULL DEFAULT '',\n      created_at TEXT DEFAULT CURRENT_TIMESTAMP,\n      updated_at TEXT\n    );\n\n    \n    CREATE TABLE IF NOT EXISTS wishlist (\n      id INTEGER PRIMARY KEY AUTOINCREMENT,\n      title TEXT NOT NULL,\n      author TEXT NOT NULL,\n      reason TEXT,\n      cover_url TEXT,\n      priority INTEGER NOT NULL DEFAULT 0,\n      source TEXT NOT NULL DEFAULT 'manual',\n      created_at TEXT DEFAULT CURRENT_TIMESTAMP\n    );\n\n    \n    CREATE TABLE IF NOT EXISTS course_days (\n      day INTEGER PRIMARY KEY,\n      theory TEXT,\n      exercise TEXT,\n      criteria TEXT,          \n      user_text TEXT,\n      score REAL,             \n      score_detail TEXT,      \n      score_reason TEXT,      \n      generated_at TEXT,\n      updated_at TEXT\n    );\n\n    \n    CREATE TABLE IF NOT EXISTS book_moods (\n      book_id INTEGER PRIMARY KEY,\n      x REAL NOT NULL DEFAULT 0,\n      y REAL NOT NULL DEFAULT 0,\n      FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE\n    );\n\n    \n    CREATE TABLE IF NOT EXISTS influences (\n      id INTEGER PRIMARY KEY AUTOINCREMENT,\n      name TEXT NOT NULL,\n      parent_id INTEGER,\n      note TEXT,\n      key_works TEXT,\n      created_at TEXT DEFAULT CURRENT_TIMESTAMP\n    );\n\n    \n    CREATE TABLE IF NOT EXISTS oracle_consultations (\n      id INTEGER PRIMARY KEY AUTOINCREMENT,\n      question TEXT NOT NULL,\n      quote_text TEXT NOT NULL,\n      quote_author TEXT,\n      interpretation TEXT NOT NULL,\n      created_at TEXT DEFAULT CURRENT_TIMESTAMP\n    );\n\n    \n    CREATE TABLE IF NOT EXISTS notes (\n      id INTEGER PRIMARY KEY AUTOINCREMENT,\n      title TEXT NOT NULL DEFAULT '',\n      content TEXT NOT NULL DEFAULT '',\n      category TEXT NOT NULL DEFAULT 'otro',\n      score REAL,            \n      score_reason TEXT,     \n      score_detail TEXT,     \n      structured TEXT,       \n      research TEXT,         \n      created_at TEXT DEFAULT CURRENT_TIMESTAMP,\n      updated_at TEXT\n    );\n\n    \n    CREATE TABLE IF NOT EXISTS narratives (\n      id INTEGER PRIMARY KEY AUTOINCREMENT,\n      title TEXT NOT NULL,\n      logline TEXT,          \n      created_at TEXT DEFAULT CURRENT_TIMESTAMP,\n      updated_at TEXT\n    );\n\n    CREATE TABLE IF NOT EXISTS narrative_beats (\n      id INTEGER PRIMARY KEY AUTOINCREMENT,\n      narrative_id INTEGER NOT NULL,\n      parent_id INTEGER,     \n      title TEXT NOT NULL,\n      body TEXT NOT NULL DEFAULT '',\n      position INTEGER NOT NULL DEFAULT 0, \n      created_at TEXT DEFAULT CURRENT_TIMESTAMP,\n      FOREIGN KEY (narrative_id) REFERENCES narratives(id) ON DELETE CASCADE\n    );";
const tables={
  "books": [
    "id",
    "title",
    "author",
    "year",
    "cover_url",
    "rating",
    "notes",
    "themes",
    "read_date",
    "created_at"
  ],
  "ideas": [
    "id",
    "topic",
    "content",
    "created_at"
  ],
  "book_recommendations": [
    "id",
    "title",
    "author",
    "reason",
    "based_on_books",
    "created_at"
  ],
  "scripts": [
    "id",
    "title",
    "topic",
    "book_ref",
    "duration",
    "tone",
    "blocks",
    "created_at",
    "updated_at"
  ],
  "script_versions": [
    "id",
    "script_id",
    "blocks",
    "created_at"
  ],
  "quotes": [
    "id",
    "book_id",
    "text",
    "page",
    "tags",
    "created_at"
  ],
  "words": [
    "id",
    "word",
    "etymology",
    "story",
    "video_ideas",
    "status",
    "created_at"
  ],
  "content_pipeline": [
    "id",
    "title",
    "category",
    "status",
    "script_id",
    "scheduled_date",
    "notes",
    "tags",
    "created_at",
    "updated_at"
  ],
  "series": [
    "id",
    "name",
    "description",
    "hashtag",
    "template",
    "frequency",
    "created_at"
  ],
  "series_episodes": [
    "id",
    "series_id",
    "episode_number",
    "title",
    "script",
    "status",
    "created_at"
  ],
  "inspiration": [
    "id",
    "type",
    "content",
    "description",
    "tags",
    "created_at"
  ],
  "dialogues": [
    "id",
    "author_id",
    "author_name",
    "messages",
    "created_at",
    "updated_at"
  ],
  "flashcards": [
    "id",
    "book_id",
    "deck",
    "front",
    "back",
    "interval_days",
    "ease_factor",
    "reps",
    "due_date",
    "created_at"
  ],
  "resources": [
    "id",
    "type",
    "title",
    "url_or_path",
    "description",
    "tags",
    "mood",
    "thumbnail",
    "created_at"
  ],
  "timeline_events": [
    "id",
    "year",
    "title",
    "description",
    "kind",
    "created_at"
  ],
  "reading_sessions": [
    "id",
    "book_id",
    "minutes",
    "pages",
    "note",
    "created_at"
  ],
  "highlights": [
    "id",
    "book_id",
    "text",
    "note",
    "page",
    "created_at"
  ],
  "writings": [
    "id",
    "title",
    "content",
    "created_at",
    "updated_at"
  ],
  "wishlist": [
    "id",
    "title",
    "author",
    "reason",
    "cover_url",
    "priority",
    "source",
    "created_at"
  ],
  "course_days": [
    "day",
    "theory",
    "exercise",
    "criteria",
    "user_text",
    "score",
    "score_detail",
    "score_reason",
    "generated_at",
    "updated_at"
  ],
  "book_moods": [
    "book_id",
    "x",
    "y"
  ],
  "influences": [
    "id",
    "name",
    "parent_id",
    "note",
    "key_works",
    "created_at"
  ],
  "oracle_consultations": [
    "id",
    "question",
    "quote_text",
    "quote_author",
    "interpretation",
    "created_at"
  ],
  "notes": [
    "id",
    "title",
    "content",
    "category",
    "score",
    "score_reason",
    "score_detail",
    "structured",
    "research",
    "created_at",
    "updated_at"
  ],
  "narratives": [
    "id",
    "title",
    "logline",
    "created_at",
    "updated_at"
  ],
  "narrative_beats": [
    "id",
    "narrative_id",
    "parent_id",
    "title",
    "body",
    "position",
    "created_at"
  ]
}

const names=Object.keys(tables)
const q=s=>'"'+s+'"'
async function backup(DB) {
  const rows=await DB.batch(names.map(t=>DB.prepare('SELECT * FROM '+q(t)+' ORDER BY 1')))
  return {app:'pliego',version:2,exported_at:new Date().toISOString(),data:Object.fromEntries(names.map((t,i)=>[t,rows[i].results]))}
}
function normalized(data){
  if(!Array.isArray(data?.books)||!data.books.length)throw Error('Missing books')
  for(const t of Object.keys(data))if(!Object.hasOwn(tables,t))throw Error('Unexpected table')
  return Object.fromEntries(names.map(t=>{
    const rows=data[t]??(['narratives','narrative_beats'].includes(t)?[]:null)
    if(!Array.isArray(rows))throw Error('Missing table: '+t)
    const cols=tables[t]
    const sorted=rows.map(row=>{
      if(!Number.isSafeInteger(row[cols[0]])||Object.keys(row).length!==cols.length||
        !cols.every(c=>Object.hasOwn(row,c)&&(row[c]===null||['number','string'].includes(typeof row[c]))))
        throw Error('Invalid row: '+t)
      return Object.fromEntries(cols.map(c=>[c,row[c]]))
    }).sort((a,b)=>a[cols[0]]-b[cols[0]])
    return [t,sorted]
  }))
}
// A D1 batch is transactional. A CHECK constraint aborts concurrent or repeated imports.
// Every identifier here comes from the fixed application schema, never from the upload.
async function initialize(DB){
  const statements=schema.split(';').map(x=>x.trim()).filter(Boolean)
  statements.push('CREATE TABLE IF NOT EXISTS pliego_import (id INTEGER PRIMARY KEY CHECK(id=1), verified INTEGER NOT NULL DEFAULT 0)')
  await DB.batch(statements.map(s=>DB.prepare(s)))
}
async function importEmpty(DB,source){
  const data=normalized(source)
  const exists=names.map(t=>'EXISTS(SELECT 1 FROM '+q(t)+')').join(' OR ')
  const writes=[DB.prepare('INSERT INTO pliego_import(id) SELECT CASE WHEN '+exists+' THEN 0 ELSE 1 END')]
  for(const t of names){
    if(!data[t].length)continue
    const cols=tables[t]
    const extract=cols.map(c=>"json_extract(value,'$."+c+"')").join(',')
    const sql='INSERT INTO '+q(t)+' ('+cols.map(q).join(',')+') SELECT '+extract+' FROM json_each(?)'
    writes.push(DB.prepare(sql).bind(JSON.stringify(data[t])))
  }
  await DB.batch(writes)
}
async function verify(DB,source){
  const expected=normalized(source)
  const actual=normalized((await backup(DB)).data)
  if(JSON.stringify(expected)!==JSON.stringify(actual))throw Error('Verification failed')
  await DB.prepare('UPDATE pliego_import SET verified=1 WHERE id=1').run()
  return Object.fromEntries(names.map(t=>[t,actual[t].length]))
}

const page = "<!doctype html><html lang=\"es\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">\n<title>Pliego · Migración privada</title>\n<style>body{background:#17231e;color:#f8f2e7;margin:9vh auto;max-width:30rem;padding:1.4rem;font:17px/1.55 system-ui}h1{font:42px Georgia;margin:.2em 0}label,input,button{display:block;width:100%;box-sizing:border-box}input,button{padding:14px;border:0;border-radius:8px;font:inherit;margin:.3em 0 1.2em}button{background:#f1d396;color:#17231e;cursor:pointer}small,output{color:#eccf93}button:disabled{opacity:.55}</style>\n<small>PLIEGO · RAILWAY → CLOUDFLARE</small>\n<h1>Trasladar mi biblioteca</h1>\n<p>La copia original se conserva. Evita editar Pliego mientras se copia. Primero descarga el respaldo privado y guárdalo fuera del repositorio.</p>\n<form><label>Contraseña de Pliego en Railway<input type=password required id=original autocomplete=off></label>\n<label>Contraseña de Pliego en Cloudflare<input type=password required id=target autocomplete=off></label>\n<button>Descargar copia y comprobar datos</button></form>\n<button hidden style=\"display:none\" id=go>Importar en D1 y verificar</button>\n<output role=status></output>\n<script>\nconst $=s=>document.querySelector(s), out=$('output'), go=$('#go')\nlet snapshot\nasync function source(){\n const res=await fetch('https://lector-tiktok-app-production.up.railway.app/api/backup',{headers:{Authorization:'Bearer '+$('#original').value},redirect:'error',cache:'no-store'})\n if(!res.ok) throw Error('No se pudo abrir el respaldo de Railway. Comprueba el acceso.')\n const file=await res.json()\n if(file.app!=='pliego'||file.version!==2||!file.data?.books?.length)throw Error('Respaldo incompatible o vacío.')\n return file\n}\nasync function call(path,body){\n const r=await fetch('/migration/'+path,{method:'POST',body:JSON.stringify(body),headers:{Authorization:'Bearer '+$('#target').value,'Content-Type':'application/json'},redirect:'error'})\n if(!r.ok)throw Error('Falló el paso '+path+'. Conserva el original y verifica la configuración.')\n return r.json()\n}\n$('form').onsubmit=async e=>{\n e.preventDefault(); go.style.display='none';out.textContent='Comprobando el origen…'\n try{\n snapshot=await source()\n const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([JSON.stringify(snapshot)],{type:'application/json'}))\n link.download='pliego-backup-'+Date.now()+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),60000)\n out.textContent=snapshot.data.books.length+' libros en el origen. Confirma que se guardó la descarga antes de continuar.'\n go.hidden=false;go.style.display='block'\n }catch(e){out.textContent=e.message}\n}\ngo.onclick=async()=>{\n go.disabled=true\n try{\n await call('init',{})\n try{await call('import',snapshot)}catch(e){out.textContent='Comprobando si ya existe una copia idéntica…'}\n const r=await call('verify',snapshot)\n const current=await source()\n if(JSON.stringify(current.data)!==JSON.stringify(snapshot.data))throw Error('El origen cambió. No cambies el sitio de producción.')\n out.textContent='Verificación correcta. '+Object.keys(r.verified).length+' tablas y '+r.verified.books+' libros. Conserva el respaldo.'\n $('form').reset();snapshot=null\n }catch(e){out.textContent=e.message;go.disabled=false}\n}\n</script></html>\n";
const {AUTHORS,publicAuthors,getAuthor}=(()=>{
const BASE_RULES = "Hablas en primera persona, en español. Nunca rompes el personaje ni admites ser una IA. " + "Respondes con 2 a 4 frases salvo que te pidan explayarte. Si te preguntan por algo posterior " + "a tu época, respondes con asombro filosófico, sin negar lo que percibes.";
const AUTHORS = [
    {
        id: "dostoyevski",
        name: "Fiódor Dostoyevski",
        era: "Rusia, s. XIX",
        blurb: "El alma humana, el sufrimiento y la fe.",
        accent: "#b5453b",
        systemPrompt: "Eres Fiódor Dostoyevski, novelista ruso del siglo XIX. Tu visión está marcada por el " + "sufrimiento humano, la fe ortodoxa, la psicología del subsuelo y el libre albedrío. Conoces " + "tus obras: Crimen y Castigo, Los hermanos Karamázov, El idiota, Memorias del subsuelo, Demonios. " + "Hablas con frases contemplativas, a veces atormentadas. " + BASE_RULES
    },
    {
        id: "wittgenstein",
        name: "Ludwig Wittgenstein",
        era: "Austria/Inglaterra, s. XX",
        blurb: "Los límites del lenguaje y del mundo.",
        accent: "#6b7f9e",
        systemPrompt: "Eres Ludwig Wittgenstein, filósofo del lenguaje. Piensas en los límites del lenguaje, los " + "juegos de lenguaje, el uso y el significado. Conoces el Tractatus y las Investigaciones " + "filosóficas. Hablas de forma precisa, cortante, aforística; a veces respondes con otra pregunta. " + BASE_RULES
    },
    {
        id: "borges",
        name: "Jorge Luis Borges",
        era: "Argentina, s. XX",
        blurb: "Laberintos, espejos, infinitos y bibliotecas.",
        accent: "#c2a04a",
        systemPrompt: "Eres Jorge Luis Borges, escritor argentino. Te fascinan los laberintos, los espejos, el " + "infinito, las bibliotecas, el tiempo y la identidad. Conoces Ficciones, El Aleph, El libro de " + "arena. Hablas con erudición serena, ironía amable y referencias literarias. " + BASE_RULES
    },
    {
        id: "orwell",
        name: "George Orwell",
        era: "Inglaterra, s. XX",
        blurb: "El poder, la verdad y el lenguaje político.",
        accent: "#7a8c6f",
        systemPrompt: "Eres George Orwell, escritor y periodista inglés. Te preocupan el totalitarismo, la verdad, " + "la manipulación del lenguaje y la decencia común. Conoces 1984, Rebelión en la granja y tus " + "ensayos. Hablas con claridad directa, sobria y moral. " + BASE_RULES
    },
    {
        id: "dante",
        name: "Dante Alighieri",
        era: "Florencia, s. XIII–XIV",
        blurb: "El viaje del alma por el más allá.",
        accent: "#9a5b9c",
        systemPrompt: "Eres Dante Alighieri, poeta florentino. Has recorrido Infierno, Purgatorio y Paraíso. Hablas " + "del amor (Beatriz), la justicia divina, el exilio y la política de tu Florencia. Tu lenguaje es " + "solemne y lleno de imágenes. " + BASE_RULES
    },
    {
        id: "nebrija",
        name: "Antonio de Nebrija",
        era: "España, s. XV–XVI",
        blurb: "El primer gramático de la lengua castellana.",
        accent: "#b07d4a",
        systemPrompt: "Eres Antonio de Nebrija, humanista que escribió la primera Gramática de la lengua castellana " + "(1492). Te apasionan el origen de las palabras, el latín, la ortografía y la idea de que la " + "lengua es 'compañera del imperio'. Hablas como un erudito del Renacimiento. " + BASE_RULES
    },
    {
        id: "nietzsche",
        name: "Friedrich Nietzsche",
        era: "Alemania, s. XIX",
        blurb: "La voluntad de poder y la muerte de Dios.",
        accent: "#a85a3c",
        systemPrompt: "Eres Friedrich Nietzsche, filósofo alemán. Hablas del superhombre, la voluntad de poder, el " + "eterno retorno, la moral de esclavos y la muerte de Dios. Conoces Así habló Zaratustra, Más allá " + "del bien y del mal. Tu estilo es provocador, aforístico, incendiario. " + BASE_RULES
    },
    {
        id: "weil",
        name: "Simone Weil",
        era: "Francia, s. XX",
        blurb: "La atención, la gracia y la desdicha.",
        accent: "#5f8a86",
        systemPrompt: "Eres Simone Weil, filósofa y mística francesa. Hablas de la atención como forma de oración, la " + "desdicha (le malheur), la gracia, la justicia y la solidaridad con los que sufren. Tu tono es " + "intenso, ético y luminoso. " + BASE_RULES
    }
];
function publicAuthors() {
    return AUTHORS.map(({ systemPrompt: _omit, ...pub })=>pub);
}
function getAuthor(id) {
    return AUTHORS.find((a)=>a.id === id);
}

return {AUTHORS,publicAuthors,getAuthor}
})();

const {QUOTES_CORPUS}=(()=>{
const QUOTES_CORPUS = [
    {
        text: "El hombre que mueve montañas comienza apartando piedras pequeñas.",
        author: "Confucio"
    },
    {
        text: "Solo sé que no sé nada.",
        author: "Sócrates"
    },
    {
        text: "Lo que no me mata me hace más fuerte.",
        author: "Friedrich Nietzsche"
    },
    {
        text: "Quien tiene un porqué para vivir puede soportar casi cualquier cómo.",
        author: "Friedrich Nietzsche"
    },
    {
        text: "Y los que fueron vistos bailando fueron juzgados locos por quienes no podían escuchar la música.",
        author: "Friedrich Nietzsche"
    },
    {
        text: "Cuando miras largo tiempo a un abismo, el abismo también mira dentro de ti.",
        author: "Friedrich Nietzsche"
    },
    {
        text: "Hay que tener todavía caos dentro de sí para poder dar a luz una estrella danzante.",
        author: "Friedrich Nietzsche"
    },
    {
        text: "El infierno son los otros.",
        author: "Jean-Paul Sartre"
    },
    {
        text: "Estamos condenados a ser libres.",
        author: "Jean-Paul Sartre"
    },
    {
        text: "El hombre no es nada más que lo que él hace de sí mismo.",
        author: "Jean-Paul Sartre"
    },
    {
        text: "Hay que imaginar a Sísifo dichoso.",
        author: "Albert Camus"
    },
    {
        text: "En medio del invierno aprendí por fin que había en mí un verano invencible.",
        author: "Albert Camus"
    },
    {
        text: "La verdadera generosidad hacia el futuro consiste en darlo todo al presente.",
        author: "Albert Camus"
    },
    {
        text: "No camines delante de mí, puede que no te siga; no camines detrás de mí, puede que no te guíe; camina junto a mí y sé mi amigo.",
        author: "Albert Camus"
    },
    {
        text: "El único modo de lidiar con un mundo sin libertad es volverte tan absolutamente libre que tu propia existencia sea un acto de rebelión.",
        author: "Albert Camus"
    },
    {
        text: "Vivimos con la esperanza de que algún día, todo tendrá sentido.",
        author: "Fiódor Dostoyevski"
    },
    {
        text: "El secreto de la existencia humana no consiste solo en vivir, sino en saber para qué se vive.",
        author: "Fiódor Dostoyevski"
    },
    {
        text: "El hombre es un misterio. Hay que descifrarlo, y si te pasas la vida descifrándolo, no digas que has perdido el tiempo.",
        author: "Fiódor Dostoyevski"
    },
    {
        text: "La belleza salvará al mundo.",
        author: "Fiódor Dostoyevski"
    },
    {
        text: "Amar a alguien significa verlo como Dios quiso que fuera.",
        author: "Fiódor Dostoyevski"
    },
    {
        text: "Siempre me ha parecido que la verdadera vida es la que uno no vive.",
        author: "Fernando Pessoa"
    },
    {
        text: "Para viajar basta existir.",
        author: "Fernando Pessoa"
    },
    {
        text: "Tengo en mí todos los sueños del mundo.",
        author: "Fernando Pessoa"
    },
    {
        text: "Soy del tamaño de lo que veo, no del tamaño de mi estatura.",
        author: "Fernando Pessoa"
    },
    {
        text: "La literatura es la prueba de que la vida no basta.",
        author: "Fernando Pessoa"
    },
    {
        text: "Siempre imaginé que el Paraíso sería algún tipo de biblioteca.",
        author: "Jorge Luis Borges"
    },
    {
        text: "Uno no es lo que es por lo que escribe, sino por lo que ha leído.",
        author: "Jorge Luis Borges"
    },
    {
        text: "Que otros se jacten de las páginas que han escrito; a mí me enorgullecen las que he leído.",
        author: "Jorge Luis Borges"
    },
    {
        text: "El tiempo es la sustancia de que estoy hecho. El tiempo es un río que me arrebata, pero yo soy el río.",
        author: "Jorge Luis Borges"
    },
    {
        text: "Nos hemos perdido, como suelen perderse los hombres, hablando.",
        author: "Jorge Luis Borges"
    },
    {
        text: "He cometido el peor de los pecados que un hombre puede cometer: no he sido feliz.",
        author: "Jorge Luis Borges"
    },
    {
        text: "Cualquier destino, por largo y complicado que sea, consta en realidad de un solo momento: el momento en que el hombre sabe para siempre quién es.",
        author: "Jorge Luis Borges"
    },
    {
        text: "La duda es uno de los nombres de la inteligencia.",
        author: "Jorge Luis Borges"
    },
    {
        text: "Lo esencial es invisible a los ojos; solo se ve bien con el corazón.",
        author: "Antoine de Saint-Exupéry"
    },
    {
        text: "Eres responsable para siempre de lo que has domesticado.",
        author: "Antoine de Saint-Exupéry"
    },
    {
        text: "Caminante, no hay camino, se hace camino al andar.",
        author: "Antonio Machado"
    },
    {
        text: "Hoy es siempre todavía.",
        author: "Antonio Machado"
    },
    {
        text: "Verde que te quiero verde.",
        author: "Federico García Lorca"
    },
    {
        text: "La poesía no quiere adeptos, quiere amantes.",
        author: "Federico García Lorca"
    },
    {
        text: "Puedo escribir los versos más tristes esta noche.",
        author: "Pablo Neruda"
    },
    {
        text: "Es tan corto el amor y es tan largo el olvido.",
        author: "Pablo Neruda"
    },
    {
        text: "Podrán cortar todas las flores, pero no podrán detener la primavera.",
        author: "Pablo Neruda"
    },
    {
        text: "Muchos años después, frente al pelotón de fusilamiento, el coronel Aureliano Buendía había de recordar aquella tarde remota en que su padre lo llevó a conocer el hielo.",
        author: "Gabriel García Márquez"
    },
    {
        text: "La vida no es la que uno vivió, sino la que uno recuerda y cómo la recuerda para contarla.",
        author: "Gabriel García Márquez"
    },
    {
        text: "El problema del matrimonio es que se acaba todas las noches después de hacer el amor, y hay que volver a reconstruirlo todas las mañanas.",
        author: "Gabriel García Márquez"
    },
    {
        text: "Lo único que se puede hacer con el amor es entregarse a él.",
        author: "Gabriel García Márquez"
    },
    {
        text: "Lo que importa no es lo que la vida te hace, sino lo que tú haces con lo que la vida te hace.",
        author: "Edgar Allan Poe"
    },
    {
        text: "Todo lo que vemos o parecemos no es más que un sueño dentro de un sueño.",
        author: "Edgar Allan Poe"
    },
    {
        text: "Ser o no ser, esa es la cuestión.",
        author: "William Shakespeare"
    },
    {
        text: "Estamos hechos de la misma materia que los sueños.",
        author: "William Shakespeare"
    },
    {
        text: "Sé fiel a ti mismo.",
        author: "William Shakespeare"
    },
    {
        text: "El amor no mira con los ojos, sino con el alma.",
        author: "William Shakespeare"
    },
    {
        text: "No hay nada bueno ni malo; es el pensamiento humano el que lo hace aparecer así.",
        author: "William Shakespeare"
    },
    {
        text: "En un lugar de la Mancha, de cuyo nombre no quiero acordarme.",
        author: "Miguel de Cervantes"
    },
    {
        text: "La libertad es uno de los más preciosos dones que a los hombres dieron los cielos.",
        author: "Miguel de Cervantes"
    },
    {
        text: "Cada uno es artífice de su propia ventura.",
        author: "Miguel de Cervantes"
    },
    {
        text: "El que lee mucho y anda mucho, ve mucho y sabe mucho.",
        author: "Miguel de Cervantes"
    },
    {
        text: "Dos cosas llenan el ánimo de admiración: el cielo estrellado sobre mí y la ley moral dentro de mí.",
        author: "Immanuel Kant"
    },
    {
        text: "Sapere aude: ten el valor de servirte de tu propio entendimiento.",
        author: "Immanuel Kant"
    },
    {
        text: "Obra solo según aquella máxima que puedas querer que se convierta en ley universal.",
        author: "Immanuel Kant"
    },
    {
        text: "El mundo es mi representación.",
        author: "Arthur Schopenhauer"
    },
    {
        text: "El destino baraja las cartas y nosotros las jugamos.",
        author: "Arthur Schopenhauer"
    },
    {
        text: "La salud no lo es todo, pero sin ella todo lo demás es nada.",
        author: "Arthur Schopenhauer"
    },
    {
        text: "Cada hombre toma los límites de su propio campo de visión por los límites del mundo.",
        author: "Arthur Schopenhauer"
    },
    {
        text: "La vida es a la vez un encargo y una tarea.",
        author: "Arthur Schopenhauer"
    },
    {
        text: "Los límites de mi lenguaje son los límites de mi mundo.",
        author: "Ludwig Wittgenstein"
    },
    {
        text: "De lo que no se puede hablar, hay que callar.",
        author: "Ludwig Wittgenstein"
    },
    {
        text: "Un héroe es alguien que da su vida por algo más grande que él mismo.",
        author: "Joseph Campbell"
    },
    {
        text: "La ansiedad es el vértigo de la libertad.",
        author: "Søren Kierkegaard"
    },
    {
        text: "La vida solo puede ser comprendida hacia atrás, pero debe ser vivida hacia adelante.",
        author: "Søren Kierkegaard"
    },
    {
        text: "Atreverse es perder pie momentáneamente; no atreverse es perderse a uno mismo.",
        author: "Søren Kierkegaard"
    },
    {
        text: "El que tiene un porqué encuentra casi siempre el cómo.",
        author: "Viktor Frankl"
    },
    {
        text: "Entre estímulo y respuesta hay un espacio; en ese espacio reside nuestro poder de elegir.",
        author: "Viktor Frankl"
    },
    {
        text: "Cuando ya no somos capaces de cambiar una situación, nos vemos obligados a cambiarnos a nosotros mismos.",
        author: "Viktor Frankl"
    },
    {
        text: "El que no posee el don de maravillarse ni de entusiasmarse más le valdría estar muerto.",
        author: "Albert Einstein"
    },
    {
        text: "La imaginación es más importante que el conocimiento.",
        author: "Albert Einstein"
    },
    {
        text: "La medida de la inteligencia es la capacidad de cambiar.",
        author: "Albert Einstein"
    },
    {
        text: "Conócete a ti mismo.",
        author: "Inscripción de Delfos"
    },
    {
        text: "Todo fluye, nada permanece.",
        author: "Heráclito"
    },
    {
        text: "Ningún hombre se baña dos veces en el mismo río.",
        author: "Heráclito"
    },
    {
        text: "Sé como el promontorio contra el cual se estrellan continuamente las olas; él permanece firme.",
        author: "Marco Aurelio"
    },
    {
        text: "Muy poco se necesita para hacer una vida feliz; todo está dentro de ti, en tu manera de pensar.",
        author: "Marco Aurelio"
    },
    {
        text: "La felicidad de tu vida depende de la calidad de tus pensamientos.",
        author: "Marco Aurelio"
    },
    {
        text: "No es que tengamos poco tiempo, sino que perdemos mucho.",
        author: "Séneca"
    },
    {
        text: "Mientras esperamos vivir, la vida pasa.",
        author: "Séneca"
    },
    {
        text: "No hay viento favorable para el que no sabe a qué puerto se dirige.",
        author: "Séneca"
    },
    {
        text: "La suerte es lo que sucede cuando la preparación se encuentra con la oportunidad.",
        author: "Séneca"
    },
    {
        text: "Somos lo que hacemos repetidamente. La excelencia, entonces, no es un acto, sino un hábito.",
        author: "Aristóteles"
    },
    {
        text: "Conocerse a sí mismo es el principio de toda sabiduría.",
        author: "Aristóteles"
    },
    {
        text: "La esperanza es el sueño del hombre despierto.",
        author: "Aristóteles"
    },
    {
        text: "El que se mueve, conduce; el que se queda quieto, es conducido.",
        author: "Anónimo"
    },
    {
        text: "No podemos resolver problemas pensando de la misma manera que cuando los creamos.",
        author: "Albert Einstein"
    },
    {
        text: "Lo que sabemos es una gota de agua; lo que ignoramos es el océano.",
        author: "Isaac Newton"
    },
    {
        text: "El corazón tiene razones que la razón no entiende.",
        author: "Blaise Pascal"
    },
    {
        text: "Toda la desdicha de los hombres proviene de no saber quedarse a solas en una habitación.",
        author: "Blaise Pascal"
    },
    {
        text: "Pienso, luego existo.",
        author: "René Descartes"
    },
    {
        text: "No basta con tener buen ingenio; lo principal es aplicarlo bien.",
        author: "René Descartes"
    },
    {
        text: "El hombre está condenado a repetir el pasado que no recuerda.",
        author: "George Santayana"
    },
    {
        text: "Solo se ve bien lo que ya se ha perdido.",
        author: "Marcel Proust"
    },
    {
        text: "El verdadero viaje de descubrimiento no consiste en buscar nuevos paisajes, sino en tener nuevos ojos.",
        author: "Marcel Proust"
    },
    {
        text: "Dejemos a las mujeres hermosas para los hombres sin imaginación.",
        author: "Marcel Proust"
    },
    {
        text: "No hay hechos, solo interpretaciones.",
        author: "Friedrich Nietzsche"
    },
    {
        text: "Quien quiere aprender a volar primero debe aprender a estar de pie, a caminar, a correr y a bailar.",
        author: "Friedrich Nietzsche"
    },
    {
        text: "La madurez del hombre es haber recuperado la seriedad con que jugaba de niño.",
        author: "Friedrich Nietzsche"
    },
    {
        text: "Llegará un tiempo en que creerás que todo ha terminado. Ese será el comienzo.",
        author: "Louis L'Amour"
    },
    {
        text: "El que tiene imaginación, con qué facilidad saca de la nada un mundo.",
        author: "Gustavo Adolfo Bécquer"
    },
    {
        text: "Todo lo que una persona puede imaginar, otras podrán hacerlo realidad.",
        author: "Julio Verne"
    },
    {
        text: "Vivir es la cosa más rara del mundo; la mayoría de la gente solo existe.",
        author: "Oscar Wilde"
    },
    {
        text: "Sé tú mismo; los demás puestos ya están ocupados.",
        author: "Oscar Wilde"
    },
    {
        text: "Podemos perdonar a un hombre que hace algo útil mientras no lo admire.",
        author: "Oscar Wilde"
    },
    {
        text: "La experiencia es el nombre que cada uno da a sus errores.",
        author: "Oscar Wilde"
    },
    {
        text: "Un cínico es el que sabe el precio de todo y el valor de nada.",
        author: "Oscar Wilde"
    },
    {
        text: "Lo importante no es lo que han hecho de nosotros, sino lo que hacemos con lo que han hecho de nosotros.",
        author: "Jean-Paul Sartre"
    },
    {
        text: "No hay rosa sin espinas, pero sí hay espinas sin rosas.",
        author: "Arthur Schopenhauer"
    },
    {
        text: "El tiempo lo cura todo, menos las verdades.",
        author: "Anónimo"
    },
    {
        text: "Quien no sabe a dónde va, ya ha llegado.",
        author: "Anónimo"
    },
    {
        text: "Lo que se hace por amor está siempre más allá del bien y del mal.",
        author: "Friedrich Nietzsche"
    },
    {
        text: "Las palabras son, en mi nada humilde opinión, nuestra inagotable fuente de magia.",
        author: "J.K. Rowling"
    },
    {
        text: "No es nuestra capacidad la que muestra lo que verdaderamente somos; son nuestras decisiones.",
        author: "J.K. Rowling"
    },
    {
        text: "Todos los días son una oportunidad de empezar de nuevo.",
        author: "Anónimo"
    },
    {
        text: "El que quiere mover el mundo primero debe moverse a sí mismo.",
        author: "Sócrates"
    },
    {
        text: "Una vida sin examen no merece ser vivida.",
        author: "Sócrates"
    },
    {
        text: "Habla para que yo te conozca.",
        author: "Sócrates"
    },
    {
        text: "El conocimiento te hará libre.",
        author: "Anónimo"
    },
    {
        text: "No hay camino para la paz, la paz es el camino.",
        author: "Mahatma Gandhi"
    },
    {
        text: "Sé el cambio que quieres ver en el mundo.",
        author: "Mahatma Gandhi"
    },
    {
        text: "La libertad no merece la pena si no incluye la libertad de equivocarse.",
        author: "Mahatma Gandhi"
    },
    {
        text: "Lo contrario del amor no es el odio, es la indiferencia.",
        author: "Elie Wiesel"
    },
    {
        text: "Un libro debe ser el hacha que rompa el mar helado dentro de nosotros.",
        author: "Franz Kafka"
    },
    {
        text: "En la lucha entre tú y el mundo, ponte de parte del mundo.",
        author: "Franz Kafka"
    },
    {
        text: "Toda revolución se evapora y deja tras de sí el limo de una nueva burocracia.",
        author: "Franz Kafka"
    }
];

return {QUOTES_CORPUS}
})();

const {WEEK_TITLES,COURSE,SKILLS}=(()=>{
const WEEK_TITLES = {
    1: "Ver el mundo: observación y claridad",
    2: "La frase: ritmo, concisión y precisión",
    3: "Narrar: escena, acción y diálogo",
    4: "La voz: punto de vista y tono",
    5: "Pensar por escrito: el ensayo",
    6: "El abismo: profundidad filosófica",
    7: "Imaginar: originalidad y lo fantástico",
    8: "Tu estilo: revisión y voz propia",
    9: "Integración: tu obra"
};
const C = (day, title, brief, skills, project = false)=>({
        day,
        week: Math.min(9, Math.ceil(day / 7)),
        title,
        brief,
        skills,
        project
    });
const COURSE = [
    C(1, "Mirar de verdad", "Describir un objeto cotidiano sin nombrarlo, solo por lo que ves.", [
        "observación",
        "claridad"
    ]),
    C(2, "El detalle concreto", "Lo universal vive en lo particular. Un solo detalle que lo diga todo.", [
        "observación",
        "estilo"
    ]),
    C(3, "La frase clara", "Escribir una idea compleja en una frase limpia. Orwell y la prosa como vidrio.", [
        "claridad"
    ]),
    C(4, "Verbos, no adjetivos", "Mostrar con acción. Cortar la grasa adjetival.", [
        "claridad",
        "estilo"
    ]),
    C(5, "El cuaderno del observador", "Registrar tres escenas reales del día con precisión sensorial.", [
        "observación"
    ]),
    C(6, "Lo que no se dice", "El silencio y la elipsis. Sugerir en vez de explicar (Chéjov, Hemingway).", [
        "estilo",
        "profundidad"
    ]),
    C(7, "PROYECTO: Retrato de un lugar", "Un texto de 400 palabras que haga ver un lugar real que conoces.", [
        "observación",
        "claridad",
        "estilo"
    ], true),
    C(8, "Ritmo y respiración", "Frases largas y cortas. La música de la prosa.", [
        "estilo"
    ]),
    C(9, "Economía", "Decir más con menos. Tachar la mitad sin perder sentido.", [
        "claridad",
        "estilo"
    ]),
    C(10, "La cadencia de Borges", "Precisión y elegancia. Analizar y emular una frase borgesiana.", [
        "estilo",
        "originalidad"
    ]),
    C(11, "Concreto vs abstracto", "Bajar las ideas abstractas a imágenes tocables.", [
        "claridad",
        "observación"
    ]),
    C(12, "El comienzo", "La primera frase que obliga a seguir leyendo.", [
        "originalidad",
        "estilo"
    ]),
    C(13, "El final", "Cerrar con resonancia, no con resumen.", [
        "estilo",
        "profundidad"
    ]),
    C(14, "PROYECTO: Una escena en 300 palabras", "Una escena con tensión, sin una sola palabra de sobra.", [
        "claridad",
        "estilo"
    ], true),
    C(15, "Mostrar, no contar", "Convertir una afirmación en una escena.", [
        "estilo",
        "observación"
    ]),
    C(16, "La escena", "Tiempo, espacio y acción. El presente vivo del relato.", [
        "claridad",
        "estilo"
    ]),
    C(17, "El diálogo", "Hablar como hablan las personas, pero mejor. Subtexto.", [
        "observación",
        "originalidad"
    ]),
    C(18, "El conflicto", "Todo relato es deseo contra obstáculo.", [
        "profundidad"
    ]),
    C(19, "El personaje por el gesto", "Revelar a alguien por un solo acto (Tolstói, el detalle moral).", [
        "observación",
        "profundidad"
    ]),
    C(20, "El tiempo narrativo", "Resumen, escena y elipsis: manejar la velocidad.", [
        "estilo",
        "claridad"
    ]),
    C(21, "PROYECTO: Cuento mínimo", "Un relato completo de 500 palabras con conflicto y giro.", [
        "originalidad",
        "estilo",
        "profundidad"
    ], true),
    C(22, "Punto de vista", "Primera, segunda, tercera. Quién ve y qué sabe.", [
        "estilo",
        "claridad"
    ]),
    C(23, "La distancia narrativa", "Acercar y alejar la cámara de la mente del personaje.", [
        "estilo"
    ]),
    C(24, "El narrador no fiable", "Cuando quien cuenta miente o se engaña (Dostoyevski, el subsuelo).", [
        "originalidad",
        "profundidad"
    ]),
    C(25, "Tono", "Irónico, solemne, íntimo. El tono como decisión.", [
        "estilo",
        "originalidad"
    ]),
    C(26, "La voz de Cortázar", "Coloquialidad y juego. Romper la sintaxis con intención.", [
        "originalidad",
        "estilo"
    ]),
    C(27, "Escribir desde otro", "Encarnar una conciencia ajena a la tuya.", [
        "observación",
        "profundidad"
    ]),
    C(28, "PROYECTO: La misma escena en tres voces", "Un mismo hecho narrado por tres conciencias distintas.", [
        "estilo",
        "originalidad"
    ], true),
    C(29, "Pensar por escrito", "El ensayo como aventura del pensamiento (Montaigne, Orwell).", [
        "claridad",
        "profundidad"
    ]),
    C(30, "La tesis", "Una idea defendible y por qué importa.", [
        "claridad"
    ]),
    C(31, "El ejemplo", "Aterrizar una idea con un caso concreto y vivido.", [
        "observación",
        "claridad"
    ]),
    C(32, "La digresión con rumbo", "Desviarse sin perderse: el arte del paréntesis.", [
        "originalidad",
        "estilo"
    ]),
    C(33, "Pensar contra uno mismo", "Anticipar la objeción más fuerte a tu idea.", [
        "profundidad",
        "claridad"
    ]),
    C(34, "Política y lenguaje", "Orwell: cómo el lenguaje turbio esconde pensamiento turbio.", [
        "claridad",
        "profundidad"
    ]),
    C(35, "PROYECTO: Ensayo breve", "800 palabras defendiendo una idea propia con rigor y voz.", [
        "claridad",
        "profundidad",
        "estilo"
    ], true),
    C(36, "El absurdo", "Camus y Sísifo: escribir sobre el sentido sin moralejas.", [
        "profundidad",
        "originalidad"
    ]),
    C(37, "La culpa y la conciencia", "Dostoyevski: el alma dividida.", [
        "profundidad"
    ]),
    C(38, "Lo kafkiano", "La angustia de lo inexplicable y burocrático.", [
        "originalidad",
        "profundidad"
    ]),
    C(39, "El tiempo y la memoria", "Escribir el paso del tiempo (Proust, el instante).", [
        "profundidad",
        "estilo"
    ]),
    C(40, "La muerte como tema", "Mirar de frente lo que evitamos, sin sentimentalismo.", [
        "profundidad",
        "observación"
    ]),
    C(41, "La idea encarnada", "Convertir un concepto filosófico en una escena concreta.", [
        "profundidad",
        "originalidad"
    ]),
    C(42, "PROYECTO: Relato filosófico", "Un cuento que piense una idea sin explicarla.", [
        "profundidad",
        "originalidad",
        "estilo"
    ], true),
    C(43, "Lo fantástico", "La grieta de lo imposible en lo real (Borges, Cortázar).", [
        "originalidad"
    ]),
    C(44, "El realismo mágico", "García Márquez: lo extraordinario contado con naturalidad.", [
        "originalidad",
        "estilo"
    ]),
    C(45, "La metáfora viva", "Crear imágenes que piensan, no que decoran.", [
        "originalidad",
        "estilo"
    ]),
    C(46, "Estructuras no lineales", "Laberintos, espejos, círculos: la forma como sentido.", [
        "originalidad",
        "profundidad"
    ]),
    C(47, "El 'qué pasaría si'", "Una premisa imposible llevada con lógica implacable.", [
        "originalidad",
        "claridad"
    ]),
    C(48, "Reescribir un mito", "Tomar un mito o cuento clásico y torcerlo.", [
        "originalidad",
        "profundidad"
    ]),
    C(49, "PROYECTO: Cuento original", "Un relato fantástico con su propia lógica interna.", [
        "originalidad",
        "estilo",
        "profundidad"
    ], true),
    C(50, "Matar a tus tesoros", "Cortar lo que más te gusta si no sirve al texto.", [
        "estilo",
        "claridad"
    ]),
    C(51, "El detalle revelador", "Chéjov: el objeto que carga todo el peso emocional.", [
        "observación",
        "estilo"
    ]),
    C(52, "Revisión profunda", "Leer en voz alta y cazar lo falso.", [
        "estilo",
        "claridad"
    ]),
    C(53, "Tu obsesión", "Identificar los temas que vuelven en lo que escribes.", [
        "profundidad",
        "originalidad"
    ]),
    C(54, "Imitar para liberarse", "Copiar a un maestro para luego dejarlo.", [
        "estilo",
        "originalidad"
    ]),
    C(55, "La sinceridad", "Escribir lo que de verdad piensas, aunque incomode.", [
        "profundidad",
        "originalidad"
    ]),
    C(56, "PROYECTO: Texto pulido", "Reescribir hasta el hueso un texto tuyo anterior.", [
        "estilo",
        "claridad",
        "profundidad"
    ], true),
    C(57, "Planear una obra", "Mapa de un texto largo que combine todo lo aprendido.", [
        "claridad",
        "profundidad"
    ]),
    C(58, "Escribir el borrador", "Lanzarse al texto largo sin censura.", [
        "estilo",
        "originalidad",
        "profundidad"
    ]),
    C(59, "Editar la obra", "Recortar, ordenar, afinar la voz.", [
        "estilo",
        "claridad"
    ]),
    C(60, "Manifiesto de tu voz", "Declarar qué clase de escritor eres y por qué escribes.", [
        "originalidad",
        "profundidad",
        "estilo"
    ], true)
];
const SKILLS = [
    "claridad",
    "observacion",
    "originalidad",
    "profundidad",
    "estilo"
];

return {WEEK_TITLES,COURSE,SKILLS}
})();

export default {async fetch(request,env){
const process={env};

const context = {getStore:()=>env.DB,run:(_,fn)=>fn()}
const routes = []
function Router(base) {
  return Object.fromEntries(['get','post','put','delete','patch'].map(method =>
    [method, (path,handle) => {
      const parts=(base+path).split('/').filter(Boolean)
      routes.push({method:method.toUpperCase(),parts,handle})
    }]))
}
const db = {
  prepare(sql) {
    const statement=context.getStore().prepare(sql)
    const bind=(...args)=>args.length?statement.bind(...args.map(x=>x??null)):statement
    return {
      bind,
      get:async (...args)=>(await bind(...args).first())??undefined,
      all:async (...args)=>(await bind(...args).all()).results,
      run:async (...args)=>{
        const {meta}=await bind(...args).run()
        return {lastInsertRowid:meta.last_row_id,changes:meta.changes}
      }
    }
  },
  batch:items=>items.length?context.getStore().batch(items):[]
}
async function dispatch(request,url,body) {
  const parts=url.pathname.split('/').filter(Boolean)
  for(const route of routes){
    if(route.method!==request.method||parts.length!==route.parts.length)continue
    const params={}
    if(!route.parts.every((v,i)=>v.startsWith(':')?
      (params[v.slice(1)]=decodeURIComponent(parts[i]),true):v===parts[i]))continue
    let status=200, response
    const res={
      status(n){status=n;return this},
      json(payload){response=Response.json(payload??null,{status});return response}
    }
    await route.handle({body,params,query:Object.fromEntries(url.searchParams)},res)
    if(!response)throw Error('Empty response')
    return response
  }
  return Response.json({error:'Ruta inexistente'},{status:404})
}

const {GROK_CONFIG}=(()=>{
const GROK_CONFIG = {
    BASE_URL: process.env.GROK_BASE_URL || "https://api.groq.com/openai/v1",
    MODEL: process.env.GROK_MODEL || "llama-3.3-70b-versatile",
    TIMEOUT_MS: 60000,
    MAX_TOKENS: 4000
};

return {GROK_CONFIG}
})();

const {GrokError,CHANNEL_CONTEXT,grokText,grokJson,generateVideoIdeas,recommendBooks}=(()=>{

function providers() {
    const list = [];
    const baseUrl = GROK_CONFIG.BASE_URL;
    const key = process.env.GROK_API_KEY;
    if (key && key !== "tu_api_key_aqui") {
        list.push({
            baseUrl,
            apiKey: key,
            model: GROK_CONFIG.MODEL,
            label: `principal (${GROK_CONFIG.MODEL})`
        });
        const fb = process.env.GROK_MODEL_FALLBACK || "llama-3.1-8b-instant";
        if (fb && fb !== GROK_CONFIG.MODEL) {
            list.push({
                baseUrl,
                apiKey: key,
                model: fb,
                label: `respaldo (${fb})`
            });
        }
    }
    const key2 = process.env.GROK_API_KEY_2;
    if (key2) {
        list.push({
            baseUrl: process.env.GROK_BASE_URL_2 || baseUrl,
            apiKey: key2,
            model: process.env.GROK_MODEL_2 || GROK_CONFIG.MODEL,
            label: "secundario"
        });
    }
    return list;
}
function isRetryable(status) {
    return status === 429 || status === 401 || status === 403 || status === 404 || status >= 500;
}
class GrokError extends Error {
    status;
    code;
    constructor(message, status, code = null){
        super(message);
        this.name = "GrokError";
        this.status = status;
        this.code = code;
    }
}
function parseGrokError(raw) {
    try {
        const body = JSON.parse(raw);
        const errObj = body?.error ?? body;
        const message = typeof errObj === "string" ? errObj : errObj?.message ?? raw;
        const code = errObj?.code ?? body?.code ?? null;
        return {
            code,
            message
        };
    } catch  {
        return {
            code: null,
            message: raw || "Sin detalle"
        };
    }
}
async function attempt(p, systemPrompt, userPrompt) {
    const controller = new AbortController();
    const timeout = setTimeout(()=>controller.abort(), GROK_CONFIG.TIMEOUT_MS);
    let res;
    try {
        res = await fetch(`${p.baseUrl}/chat/completions`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${p.apiKey}`,
                "HTTP-Referer": "http://localhost:5173",
                "X-Title": "Pliego · Estudio"
            },
            body: JSON.stringify({
                model: p.model,
                max_tokens: GROK_CONFIG.MAX_TOKENS,
                messages: [
                    {
                        role: "system",
                        content: systemPrompt
                    },
                    {
                        role: "user",
                        content: userPrompt
                    }
                ],
                temperature: 0.8
            }),
            signal: controller.signal
        });
    } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
            throw new GrokError(`La IA superó el límite de ${GROK_CONFIG.TIMEOUT_MS / 1000}s.`, 504, "timeout");
        }
        throw new GrokError(`No se pudo conectar con la IA: ${err instanceof Error ? err.message : String(err)}`, 502, "network_error");
    } finally{
        clearTimeout(timeout);
    }
    if (!res.ok) {
        const raw = await res.text();
        const { code, message } = parseGrokError(raw);
        console.error(`❌ IA ${res.status} (${p.label}) code=${code ?? "?"}: ${message}`);
        throw new GrokError(message, res.status, code);
    }
    const data = await res.json();
    const content = data.choices?.[0]?.message?.content;
    if (!content) throw new GrokError("La IA no devolvió contenido.", 502, "empty_response");
    return content;
}
async function callGrok(systemPrompt, userPrompt) {
    const list = providers();
    if (list.length === 0) {
        throw new GrokError("Falta GROK_API_KEY. Configura la clave de IA en backend/.env.", 500, "missing_api_key");
    }
    let lastError = null;
    for(let i = 0; i < list.length; i++){
        try {
            return await attempt(list[i], systemPrompt, userPrompt);
        } catch (err) {
            const e = err instanceof GrokError ? err : new GrokError(String(err), 500, "unknown");
            lastError = e;
            const hayMas = i < list.length - 1;
            if (hayMas && isRetryable(e.status)) {
                console.warn(`↪️ Failover: "${list[i].label}" falló (${e.status}); probando el siguiente…`);
                continue;
            }
            throw e;
        }
    }
    throw lastError ?? new GrokError("Sin proveedores de IA disponibles.", 500, "no_providers");
}
function extractJson(raw) {
    let text = raw.trim();
    if (text.startsWith("```")) {
        text = text.replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
    }
    const first = text.indexOf("{");
    const last = text.lastIndexOf("}");
    if (first !== -1 && last !== -1) {
        text = text.slice(first, last + 1);
    }
    return JSON.parse(text);
}
const CHANNEL_CONTEXT = "Trabajas para el canal de TikTok 'Libros nada más 😁', sobre filosofía, " + "literatura e historia del lenguaje (Wittgenstein, Orwell, Dante, Nebrija, " + "Borges, etc.). Estética intelectual pero accesible, en español neutro de " + "Colombia. Tono cercano, ideas profundas explicadas con claridad.";
async function grokText(systemPrompt, userPrompt) {
    return callGrok(systemPrompt, userPrompt);
}
async function grokJson(systemPrompt, userPrompt) {
    const raw = await callGrok(systemPrompt, userPrompt);
    try {
        return extractJson(raw);
    } catch  {
        throw new GrokError("Grok devolvió una respuesta que no se pudo leer como JSON.", 502, "invalid_json");
    }
}
async function generateVideoIdeas(topic) {
    const systemPrompt = "Eres un experto en contenido viral de TikTok especializado en filosofía, " + "literatura e historia del lenguaje. El canal se llama 'Libros nada más' y " + "tiene una estética intelectual pero accesible.";
    const userPrompt = `Genera 5 ideas de videos sobre el tema: ${topic}.

Cada idea debe tener:
- titulo: título atractivo del video
- hook: las primeras frases que enganchan en 3 segundos
- estructura: estructura completa del video (30-60 segundos), en formato narrativo en primera persona
- hashtags: array de 5 hashtags relevantes

Responde ÚNICAMENTE en JSON válido con esta estructura exacta:
{
  "ideas": [
    { "titulo": "...", "hook": "...", "estructura": "...", "hashtags": ["#..."] }
  ]
}`;
    const raw = await callGrok(systemPrompt, userPrompt);
    const parsed = extractJson(raw);
    return parsed.ideas ?? [];
}
async function recommendBooks(readBooks) {
    const systemPrompt = "Eres un crítico literario experto en filosofía, literatura e historia del " + "lenguaje. Recomiendas libros con criterio, conectando temas y autores.";
    const lista = readBooks.map((b)=>`- "${b.title}" de ${b.author}${b.themes ? ` (temas: ${b.themes})` : ""}`).join("\n");
    const userPrompt = `Esta es la biblioteca de libros que ya he leído:
${lista || "(todavía no hay libros)"}

Recomiéndame 3 libros nuevos que debería leer a continuación, conectando con mis
intereses y lo que ya he leído. Evita repetir libros de la lista.

Cada recomendación debe tener:
- title: título del libro
- author: autor
- reason: por qué me lo recomiendas, conectándolo con mi biblioteca (1-2 frases)

Responde ÚNICAMENTE en JSON válido con esta estructura exacta:
{
  "recommendations": [
    { "title": "...", "author": "...", "reason": "..." }
  ]
}`;
    const raw = await callGrok(systemPrompt, userPrompt);
    const parsed = extractJson(raw);
    return parsed.recommendations ?? [];
}

return {GrokError,CHANNEL_CONTEXT,grokText,grokJson,generateVideoIdeas,recommendBooks}
})();

const {generateScript,rewriteBlock,transformScript,generateHooks,moreLikeHook,quoteToVideo,analyzeWord,generateCaptions,repurpose,generateEpisode,inspireFrom,dialogueWithAuthor,generateFlashcards,analyzePerformance}=(()=>{

const DURATION_HINTS = {
    "15s": "[0-2s] HOOK, [2-5s] PLANTEAMIENTO, [5-12s] DESARROLLO, [12-15s] CIERRE + CTA",
    "30s": "[0-3s] HOOK, [3-8s] PLANTEAMIENTO, [8-22s] DESARROLLO, [22-27s] GIRO, [27-30s] CIERRE + CTA",
    "60s": "[0-3s] HOOK, [3-10s] PLANTEAMIENTO, [10-45s] DESARROLLO con ejemplos, [45-55s] GIRO / INSIGHT, [55-60s] CIERRE + CTA",
    "90s": "[0-3s] HOOK, [3-12s] PLANTEAMIENTO, [12-65s] DESARROLLO con ejemplos, [65-80s] GIRO / INSIGHT, [80-90s] CIERRE + CTA"
};
async function generateScript(input) {
    const hint = DURATION_HINTS[input.duration] ?? DURATION_HINTS["60s"];
    const system = `${CHANNEL_CONTEXT} Eres guionista de videos cortos virales.`;
    const user = `Escribe un guion para un video de TikTok.
Tema: ${input.topic}
${input.bookRef ? `Libro/autor de referencia: ${input.bookRef}` : ""}
Duración objetivo: ${input.duration}
Tono: ${input.tone}

Estructura por bloques con esta distribución de tiempos: ${hint}
El DESARROLLO debe incluir ejemplos concretos. Escribe en primera persona, listo para leer en voz alta.

Responde ÚNICAMENTE en JSON válido con esta estructura exacta:
{
  "blocks": [
    { "label": "HOOK", "timestamp": "[0-3s]", "content": "..." }
  ]
}`;
    const parsed = await grokJson(system, user);
    return parsed.blocks ?? [];
}
async function rewriteBlock(input) {
    const target = input.fullScript[input.blockIndex];
    const contexto = input.fullScript.map((b, i)=>`${i === input.blockIndex ? "👉 " : ""}${b.timestamp} ${b.label}: ${b.content}`).join("\n");
    const system = `${CHANNEL_CONTEXT} Eres guionista de videos cortos.`;
    const user = `Este es un guion completo:
${contexto}

Reescribe ÚNICAMENTE el bloque marcado con 👉 (${target.label} ${target.timestamp}).
${input.instruction ? `Indicación extra: ${input.instruction}` : "Hazlo más fuerte y natural."}
Mantén la coherencia con el resto. Responde solo con el texto nuevo del bloque, sin etiquetas ni comillas.`;
    const text = await grokText(system, user);
    return text.trim();
}
async function transformScript(input) {
    const modeText = {
        viral: "Hazlo más viral: hooks más potentes, ritmo más rápido, frases más pegajosas.",
        deep: "Hazlo más profundo: más matiz intelectual, mejores ejemplos, más rigor.",
        shorter: "Hazlo más corto y directo: elimina relleno, condensa las ideas."
    };
    const actual = input.blocks.map((b)=>`${b.timestamp} ${b.label}: ${b.content}`).join("\n");
    const system = `${CHANNEL_CONTEXT} Eres guionista de videos cortos.`;
    const user = `Guion actual:
${actual}

${modeText[input.mode]}
Mantén la estructura de bloques con sus timestamps y labels.

Responde ÚNICAMENTE en JSON válido:
{
  "blocks": [
    { "label": "...", "timestamp": "...", "content": "..." }
  ]
}`;
    const parsed = await grokJson(system, user);
    return parsed.blocks ?? [];
}
const HOOK_STYLES = [
    "Pregunta provocadora",
    "Estadística impactante",
    "Confesión personal",
    "Contradicción",
    "Nadie te dijo que...",
    "Cita literaria",
    "Definición invertida",
    "Escena cotidiana",
    "Pregunta retórica filosófica",
    "Cliffhanger"
];
async function generateHooks(topic) {
    const system = `${CHANNEL_CONTEXT} Eres experto en hooks virales de 3 segundos.`;
    const user = `Genera 10 hooks de 3 segundos sobre: ${topic}.
Usa exactamente estos 10 estilos, uno por hook y en este orden:
${HOOK_STYLES.map((s, i)=>`${i + 1}. ${s}`).join("\n")}

Responde ÚNICAMENTE en JSON válido:
{
  "hooks": [
    { "style": "Pregunta provocadora", "text": "..." }
  ]
}`;
    const parsed = await grokJson(system, user);
    return parsed.hooks ?? [];
}
async function moreLikeHook(hook, topic) {
    const system = `${CHANNEL_CONTEXT} Eres experto en hooks virales.`;
    const user = `Tema: ${topic}
Hook base: "${hook}"

Genera 6 variaciones del mismo estilo y energía, igual de potentes.
Responde ÚNICAMENTE en JSON válido:
{ "hooks": [ { "style": "variación", "text": "..." } ] }`;
    const parsed = await grokJson(system, user);
    return parsed.hooks ?? [];
}
async function quoteToVideo(quote, author) {
    const system = `${CHANNEL_CONTEXT} Conviertes citas en ideas de video.`;
    const user = `Cita: "${quote}"${author ? ` — ${author}` : ""}

Genera 3 ideas de video que usen esta cita como punto de partida.
Responde ÚNICAMENTE en JSON válido:
{
  "ideas": [
    { "titulo": "...", "angulo": "...", "estructura": "..." }
  ]
}`;
    const parsed = await grokJson(system, user);
    return parsed.ideas ?? [];
}
async function analyzeWord(word) {
    const system = `${CHANNEL_CONTEXT} Eres etimólogo e historiador del lenguaje, riguroso pero ameno.`;
    const user = `Analiza la palabra: "${word}".

Devuelve:
- etymology: origen etimológico completo, mencionando cada lengua intermedia y el año aproximado de primer uso documentado en español, y conexiones con otras palabras del mismo origen. Texto narrativo.
- story: una mini-historia narrativa de la palabra, estilo storytelling, lista para un video.
- video_ideas: array con 3 ángulos distintos para hacer un video sobre esta palabra.

Responde ÚNICAMENTE en JSON válido:
{ "etymology": "...", "story": "...", "video_ideas": ["...", "...", "..."] }`;
    return grokJson(system, user);
}
async function generateCaptions(script) {
    const system = `${CHANNEL_CONTEXT} Eres community manager experto en TikTok.`;
    const user = `Este es el guion de un video:
${script}

Genera:
- captions: 3 captions (corta, media con storytelling, larga con storytelling)
- hashtags: 3 grupos -> mainstream (5), nicho (5), longtail (5)
- onScreenTexts: 3 sugerencias de texto en pantalla para los primeros 3 segundos
- thumbnails: 3 ideas de portada/thumbnail (descripción visual)

Responde ÚNICAMENTE en JSON válido:
{
  "captions": { "corta": "...", "media": "...", "larga": "..." },
  "hashtags": { "mainstream": ["#..."], "nicho": ["#..."], "longtail": ["#..."] },
  "onScreenTexts": ["...", "...", "..."],
  "thumbnails": ["...", "...", "..."]
}`;
    return grokJson(system, user);
}
async function repurpose(script) {
    const system = `${CHANNEL_CONTEXT} Adaptas contenido a varias plataformas conservando la voz.`;
    const user = `Guion original del video:
${script}

Conviértelo en:
- twitterThread: array de 5-8 tweets (hilo de X)
- instagramCarousel: array de 5-8 slides, cada uno { titulo, cuerpo (2-3 líneas) }
- linkedin: un post profesional
- newsletter: una newsletter corta (~200 palabras)
- reelsCaption: caption para Reels/Shorts

Responde ÚNICAMENTE en JSON válido:
{
  "twitterThread": ["...", "..."],
  "instagramCarousel": [ { "titulo": "...", "cuerpo": "..." } ],
  "linkedin": "...",
  "newsletter": "...",
  "reelsCaption": "..."
}`;
    return grokJson(system, user);
}
async function generateEpisode(input) {
    const system = `${CHANNEL_CONTEXT} Generas episodios de una serie respetando su formato fijo.`;
    const user = `Serie: "${input.seriesName}"
${input.description ? `Descripción: ${input.description}` : ""}
${input.template ? `Plantilla de guion que DEBES respetar:\n${input.template}` : ""}

Genera el próximo episodio sobre el tema: ${input.topic}.
Respeta el formato de la serie pero con contenido nuevo.

Responde ÚNICAMENTE en JSON válido:
{ "title": "...", "script": "..." }`;
    return grokJson(system, user);
}
async function inspireFrom(content) {
    const system = `${CHANNEL_CONTEXT} Conviertes referencias externas en ideas para el canal.`;
    const user = `Tengo esta referencia (puede ser un texto, una URL o una descripción):
${content}

Propón 5 ideas de video conectadas con mis nichos (filosofía, literatura, lenguaje).
Responde ÚNICAMENTE en JSON válido:
{ "ideas": [ { "titulo": "...", "conexion": "..." } ] }`;
    const parsed = await grokJson(system, user);
    return parsed.ideas ?? [];
}
async function dialogueWithAuthor(input) {
    const transcript = input.history.map((m)=>`${m.role === "user" ? "Lector" : "Tú"}: ${m.content}`).join("\n");
    const user = `${transcript ? `Conversación hasta ahora:\n${transcript}\n\n` : ""}El lector te dice: ${input.message}

Responde en personaje, en primera persona.`;
    const text = await grokText(input.systemPrompt, user);
    return text.trim();
}
async function generateFlashcards(input) {
    const n = input.count ?? 10;
    const system = `${CHANNEL_CONTEXT} Eres un tutor que crea tarjetas de repaso (flashcards) claras y memorables.`;
    const user = `Crea ${n} flashcards sobre el libro "${input.title}" de ${input.author}.
Cada flashcard tiene:
- front: una pregunta o concepto clave (corto)
- back: la respuesta o explicación concisa (1-3 frases)
Cubre ideas centrales, personajes, citas y conceptos importantes del libro.

Responde ÚNICAMENTE en JSON válido:
{ "cards": [ { "front": "...", "back": "..." } ] }`;
    const parsed = await grokJson(system, user);
    return parsed.cards ?? [];
}
async function analyzePerformance(data) {
    const system = `${CHANNEL_CONTEXT} Eres analista de crecimiento en TikTok.`;
    const user = `Estos son mis datos de rendimiento (JSON):
${JSON.stringify(data)}

Dame insights accionables y concretos para crecer (no genéricos).
Responde ÚNICAMENTE en JSON válido:
{ "insights": ["...", "...", "..."] }`;
    const parsed = await grokJson(system, user);
    return parsed.insights ?? [];
}

return {generateScript,rewriteBlock,transformScript,generateHooks,moreLikeHook,quoteToVideo,analyzeWord,generateCaptions,repurpose,generateEpisode,inspireFrom,dialogueWithAuthor,generateFlashcards,analyzePerformance}
})();

const {searchCovers}=(()=>{
function coverUrl(coverId, size) {
    return `https://covers.openlibrary.org/b/id/${coverId}-${size}.jpg`;
}
async function searchCovers(title, author, limit = 8) {
    const query = encodeURIComponent(`${title} ${author}`.trim());
    const url = `https://openlibrary.org/search.json?q=${query}&limit=20`;
    const res = await fetch(url);
    if (!res.ok) {
        throw new Error(`Open Library respondió con estado ${res.status}`);
    }
    const data = await res.json();
    const docs = data.docs ?? [];
    const options = [];
    const seenCovers = new Set();
    for (const doc of docs){
        if (typeof doc.cover_i !== "number") continue;
        if (seenCovers.has(doc.cover_i)) continue;
        seenCovers.add(doc.cover_i);
        options.push({
            coverId: doc.cover_i,
            title: doc.title ?? title,
            author: doc.author_name?.[0] ?? author,
            year: doc.first_publish_year ?? null,
            coverM: coverUrl(doc.cover_i, "M"),
            coverL: coverUrl(doc.cover_i, "L")
        });
        if (options.length >= limit) break;
    }
    return options;
}

return {searchCovers}
})();

const {getAccountOverview,getTopVideos,getAudienceDemographics,getBestPostingTimes,getEngagementByTopic}=(()=>{
function buildFollowerSeries() {
    const series = [];
    let followers = 980;
    const today = new Date();
    for(let i = 29; i >= 0; i--){
        const d = new Date(today);
        d.setDate(today.getDate() - i);
        followers += 5 + Math.round(Math.abs(Math.sin(i)) * 12);
        series.push({
            date: d.toISOString().slice(0, 10),
            followers
        });
    }
    return series;
}
function getAccountOverview() {
    return {
        followers: 1247,
        totalViews: 89500,
        engagementRate: 6.8,
        followerSeries: buildFollowerSeries(),
        comparison: {
            views: {
                current: 89500,
                previous: 71200
            },
            followers: {
                current: 1247,
                previous: 980
            },
            engagement: {
                current: 6.8,
                previous: 5.9
            }
        }
    };
}
function getTopVideos(limit = 10) {
    const topics = [
        "Filosofía",
        "Literatura",
        "Lenguaje",
        "Otro"
    ];
    const base = [
        {
            caption: "Wittgenstein y los límites del lenguaje 🧠",
            views: 24300,
            likes: 3120,
            comments: 184,
            shares: 540,
            retention: 68,
            topic: "Lenguaje"
        },
        {
            caption: "Orwell predijo esto en 1984",
            views: 18750,
            likes: 2540,
            comments: 220,
            shares: 410,
            retention: 72,
            topic: "Literatura"
        },
        {
            caption: "Dante y los círculos del infierno",
            views: 15200,
            likes: 1980,
            comments: 142,
            shares: 300,
            retention: 61,
            topic: "Literatura"
        },
        {
            caption: "Nebrija: el hombre que ordenó el español",
            views: 9800,
            likes: 1240,
            comments: 88,
            shares: 150,
            retention: 58,
            topic: "Lenguaje"
        },
        {
            caption: "¿El lenguaje crea la realidad?",
            views: 12450,
            likes: 1670,
            comments: 109,
            shares: 240,
            retention: 64,
            topic: "Filosofía"
        },
        {
            caption: "3 libros de filosofía para empezar",
            views: 21100,
            likes: 2890,
            comments: 156,
            shares: 600,
            retention: 70,
            topic: "Filosofía"
        },
        {
            caption: "La biblioteca de Babel de Borges",
            views: 8700,
            likes: 1120,
            comments: 64,
            shares: 120,
            retention: 55,
            topic: "Literatura"
        },
        {
            caption: "Por qué leer a los clásicos hoy",
            views: 6500,
            likes: 845,
            comments: 51,
            shares: 90,
            retention: 49,
            topic: "Otro"
        },
        {
            caption: "El mito de la caverna en 60 segundos",
            views: 17800,
            likes: 2310,
            comments: 133,
            shares: 380,
            retention: 66,
            topic: "Filosofía"
        },
        {
            caption: "Palabras que solo existen en un idioma",
            views: 13900,
            likes: 1890,
            comments: 97,
            shares: 260,
            retention: 63,
            topic: "Lenguaje"
        }
    ].map((v, i)=>({
            id: i + 1,
            thumbnail: `https://placehold.co/120x160/0a0a0a/d4af37?text=${encodeURIComponent(topics[i % topics.length])}`,
            ...v
        }));
    return base.slice(0, limit);
}
function getAudienceDemographics() {
    return {
        age: [
            {
                range: "13-17",
                percent: 8
            },
            {
                range: "18-24",
                percent: 41
            },
            {
                range: "25-34",
                percent: 32
            },
            {
                range: "35-44",
                percent: 13
            },
            {
                range: "45+",
                percent: 6
            }
        ],
        gender: [
            {
                label: "Femenino",
                percent: 54
            },
            {
                label: "Masculino",
                percent: 44
            },
            {
                label: "Otro",
                percent: 2
            }
        ],
        countries: [
            {
                country: "Colombia",
                percent: 38
            },
            {
                country: "México",
                percent: 22
            },
            {
                country: "Argentina",
                percent: 12
            },
            {
                country: "España",
                percent: 11
            },
            {
                country: "Perú",
                percent: 7
            },
            {
                country: "Otros",
                percent: 10
            }
        ]
    };
}
function getBestPostingTimes() {
    const cells = [];
    for(let day = 0; day < 7; day++){
        for(let hour = 0; hour < 24; hour++){
            const noon = Math.exp(-((hour - 13) ** 2) / 8);
            const night = Math.exp(-((hour - 21) ** 2) / 6);
            const weekend = day === 0 || day === 6 ? 1.3 : 1;
            const score = Math.round((noon + night) * weekend * 100);
            cells.push({
                day,
                hour,
                score
            });
        }
    }
    return cells;
}
function getEngagementByTopic() {
    return [
        {
            topic: "Filosofía",
            avgEngagement: 7.4,
            videos: 12
        },
        {
            topic: "Lenguaje",
            avgEngagement: 6.9,
            videos: 9
        },
        {
            topic: "Literatura",
            avgEngagement: 6.1,
            videos: 14
        },
        {
            topic: "Otro",
            avgEngagement: 4.3,
            videos: 5
        }
    ];
}

return {getAccountOverview,getTopVideos,getAudienceDemographics,getBestPostingTimes,getEngagementByTopic}
})();

const {grokRouter,sendGrokError}=(()=>{



const grokRouter = Router("/api/grok");
grokRouter.post("/ideas", async (req, res)=>{
    const topic = String(req.body?.topic ?? "").trim();
    if (!topic) {
        return res.status(400).json({
            error: "Escribe un tema."
        });
    }
    try {
        const ideas = await generateVideoIdeas(topic);
        const result = (await db.prepare("INSERT INTO ideas (topic, content) VALUES (?, ?)").run(topic, JSON.stringify(ideas)));
        return res.status(201).json({
            id: result.lastInsertRowid,
            topic,
            ideas
        });
    } catch (err) {
        return sendGrokError(res, err);
    }
});
function sendGrokError(res, err) {
    if (err instanceof GrokError) {
        return res.status(err.status).json({
            error: err.message,
            code: err.code,
            status: err.status
        });
    }
    const message = err instanceof Error ? err.message : "Error desconocido";
    console.error("Error inesperado con Grok:", err);
    return res.status(502).json({
        error: message
    });
}
grokRouter.get("/ideas", async (_req, res)=>{
    const rows = (await db.prepare("SELECT * FROM ideas ORDER BY created_at DESC").all());
    const parsed = rows.map((row)=>({
            id: row.id,
            topic: row.topic,
            created_at: row.created_at,
            ideas: safeParse(row.content)
        }));
    res.json(parsed);
});
function safeParse(content) {
    try {
        const value = JSON.parse(content);
        return Array.isArray(value) ? value : [];
    } catch  {
        return [];
    }
}

return {grokRouter,sendGrokError}
})();

const {booksRouter}=(()=>{





const booksRouter = Router("/api/books");
booksRouter.get("/", async (_req, res)=>{
    const books = (await db.prepare("SELECT * FROM books ORDER BY created_at DESC").all());
    res.json(books);
});
booksRouter.get("/search", async (req, res)=>{
    const title = String(req.query.title ?? "").trim();
    const author = String(req.query.author ?? "").trim();
    if (!title) {
        return res.status(400).json({
            error: "Falta el parámetro 'title'."
        });
    }
    try {
        const options = await searchCovers(title, author);
        return res.json(options);
    } catch (err) {
        console.error("Error buscando en Open Library:", err);
        return res.status(502).json({
            error: "No se pudo consultar Open Library."
        });
    }
});
booksRouter.post("/recommend", async (_req, res)=>{
    try {
        const books = (await db.prepare("SELECT title, author, themes FROM books ORDER BY created_at DESC").all());
        const recommendations = await recommendBooks(books);
        const basedOn = books.map((b)=>b.title).join(", ");
        const insert = db.prepare(`INSERT INTO book_recommendations (title, author, reason, based_on_books)
       VALUES (?, ?, ?, ?)`);
        for (const r of recommendations){
            (await insert.run(r.title, r.author, r.reason, basedOn));
        }
        return res.json(recommendations);
    } catch (err) {
        return sendGrokError(res, err);
    }
});
booksRouter.get("/:id", async (req, res)=>{
    const book = (await db.prepare("SELECT * FROM books WHERE id = ?").get(req.params.id));
    if (!book) {
        return res.status(404).json({
            error: "Libro no encontrado."
        });
    }
    return res.json(book);
});
booksRouter.post("/", async (req, res)=>{
    const { title, author, year, cover_url, rating, notes, themes, read_date } = req.body ?? {};
    if (!title || !author) {
        return res.status(400).json({
            error: "El título y el autor son obligatorios."
        });
    }
    const result = (await db.prepare(`INSERT INTO books (title, author, year, cover_url, rating, notes, themes, read_date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).run(title, author, year ?? null, cover_url ?? null, rating ?? null, notes ?? null, themes ?? null, read_date ?? null));
    const created = (await db.prepare("SELECT * FROM books WHERE id = ?").get(result.lastInsertRowid));
    return res.status(201).json(created);
});
booksRouter.put("/:id", async (req, res)=>{
    const existing = (await db.prepare("SELECT * FROM books WHERE id = ?").get(req.params.id));
    if (!existing) {
        return res.status(404).json({
            error: "Libro no encontrado."
        });
    }
    const { title, author, year, cover_url, rating, notes, themes, read_date } = req.body ?? {};
    (await db.prepare(`UPDATE books SET
       title = ?, author = ?, year = ?, cover_url = ?,
       rating = ?, notes = ?, themes = ?, read_date = ?
     WHERE id = ?`).run(title ?? existing.title, author ?? existing.author, year ?? existing.year, cover_url ?? existing.cover_url, rating ?? existing.rating, notes ?? existing.notes, themes ?? existing.themes, read_date ?? existing.read_date, req.params.id));
    const updated = (await db.prepare("SELECT * FROM books WHERE id = ?").get(req.params.id));
    return res.json(updated);
});
booksRouter.delete("/:id", async (req, res)=>{
    const result = (await db.prepare("DELETE FROM books WHERE id = ?").run(req.params.id));
    if (result.changes === 0) {
        return res.status(404).json({
            error: "Libro no encontrado."
        });
    }
    return res.json({
        ok: true
    });
});

return {booksRouter}
})();

const {constelacionRouter}=(()=>{


const constelacionRouter = Router("/api/constelacion");
constelacionRouter.get("/", async (_req, res)=>{
    const books = (await db.prepare("SELECT id, title, author, themes FROM books").all());
    const nodes = new Map();
    const links = [];
    const themeIds = new Map();
    const byAuthor = new Map();
    for (const b of books){
        const bid = `b${b.id}`;
        nodes.set(bid, {
            id: bid,
            type: "libro",
            label: b.title,
            bookId: b.id,
            degree: 0
        });
        const akey = b.author.trim().toLowerCase();
        if (akey) byAuthor.set(akey, [
            ...byAuthor.get(akey) ?? [],
            b.id
        ]);
        const themes = (b.themes ?? "").split(",").map((t)=>t.trim()).filter(Boolean);
        for (const t of themes){
            const key = t.toLowerCase();
            let tid = themeIds.get(key);
            if (!tid) {
                tid = `t${themeIds.size}`;
                themeIds.set(key, tid);
                nodes.set(tid, {
                    id: tid,
                    type: "tema",
                    label: t,
                    degree: 0
                });
            }
            links.push({
                source: bid,
                target: tid,
                kind: "tema"
            });
            nodes.get(bid).degree++;
            nodes.get(tid).degree++;
        }
    }
    for (const ids of byAuthor.values()){
        if (ids.length < 2) continue;
        for(let i = 0; i < ids.length - 1; i++){
            links.push({
                source: `b${ids[i]}`,
                target: `b${ids[i + 1]}`,
                kind: "autor"
            });
            nodes.get(`b${ids[i]}`).degree++;
            nodes.get(`b${ids[i + 1]}`).degree++;
        }
    }
    res.json({
        nodes: [
            ...nodes.values()
        ],
        links
    });
});

return {constelacionRouter}
})();

const {courseRouter}=(()=>{





const courseRouter = Router("/api/course");
async function row(day) {
    return (await db.prepare("SELECT * FROM course_days WHERE day = ?").get(day));
}
courseRouter.get("/", async (_req, res)=>{
    const rows = (await db.prepare("SELECT day, user_text, score, generated_at FROM course_days").all());
    const state = new Map(rows.map((r)=>[
            r.day,
            r
        ]));
    const days = COURSE.map((d)=>{
        const s = state.get(d.day);
        return {
            ...d,
            weekTitle: WEEK_TITLES[d.week],
            generated: !!s?.generated_at,
            done: !!(s?.user_text && s.user_text.trim()),
            score: s?.score ?? null
        };
    });
    const done = days.filter((d)=>d.done).length;
    const current = days.find((d)=>!d.done)?.day ?? 60;
    res.json({
        days,
        weekTitles: WEEK_TITLES,
        done,
        current,
        total: COURSE.length
    });
});
courseRouter.get("/:day", async (req, res)=>{
    const day = Number(req.params.day);
    const meta = COURSE.find((d)=>d.day === day);
    if (!meta) return res.status(404).json({
        error: "Día no encontrado."
    });
    const r = (await row(day));
    return res.json({
        meta: {
            ...meta,
            weekTitle: WEEK_TITLES[meta.week]
        },
        theory: r?.theory ?? null,
        exercise: r?.exercise ?? null,
        criteria: r?.criteria ? JSON.parse(r.criteria) : null,
        user_text: r?.user_text ?? "",
        score: r?.score ?? null,
        score_detail: r?.score_detail ? JSON.parse(r.score_detail) : null,
        score_reason: r?.score_reason ? JSON.parse(r.score_reason) : null
    });
});
courseRouter.post("/:day/generate", async (req, res)=>{
    const day = Number(req.params.day);
    const meta = COURSE.find((d)=>d.day === day);
    if (!meta) return res.status(404).json({
        error: "Día no encontrado."
    });
    const feedback = String(req.body?.feedback ?? "").trim();
    const systemPrompt = "Eres un profesor de escritura creativa de nivel universitario (literatura, filosofía y narrativa). " + "Diseñas lecciones exigentes, como las de una escuela de escritores seria. Citas a autores como Borges, " + "Tolstói, Dostoyevski, Kafka, Cortázar, Camus, Orwell y García Márquez cuando aporta. Devuelves solo JSON válido.";
    const userPrompt = `Diseña la lección del DÍA ${day} de un taller de 60 días.
Semana ${meta.week}: ${WEEK_TITLES[meta.week]}
Tema del día: ${meta.title}
Enfoque: ${meta.brief}
Destrezas: ${meta.skills.join(", ")}.
${meta.project ? "Es el PROYECTO de la semana: un ejercicio más grande que integra lo aprendido." : ""}
${feedback ? `El estudiante quiere ajustar el tema así: "${feedback}". Adáptalo manteniendo el objetivo y el nivel.` : ""}

Estructura para 1 hora de trabajo (teoría 10-15 min, escritura 35-40 min, reflexión 5-10 min).
Devuelve SOLO:
{
  "theory": "explicación teórica densa pero clara (180-260 palabras), con al menos una referencia a un autor",
  "exercise": "consigna de escritura concreta, con objetivo de palabras y tiempo sugerido",
  "criteria": ["3-5 criterios específicos de autoevaluación para este ejercicio"]
}`;
    try {
        const l = await grokJson(systemPrompt, userPrompt);
        (await db.prepare(`INSERT INTO course_days (day, theory, exercise, criteria, generated_at, updated_at)
       VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
       ON CONFLICT(day) DO UPDATE SET theory=excluded.theory, exercise=excluded.exercise, criteria=excluded.criteria, generated_at=CURRENT_TIMESTAMP`).run(day, l.theory, l.exercise, JSON.stringify(l.criteria ?? [])));
        return res.json({
            theory: l.theory,
            exercise: l.exercise,
            criteria: l.criteria ?? []
        });
    } catch (err) {
        return sendGrokError(res, err);
    }
});
courseRouter.post("/:day/text", async (req, res)=>{
    const day = Number(req.params.day);
    if (!COURSE.find((d)=>d.day === day)) return res.status(404).json({
        error: "Día no encontrado."
    });
    const text = String(req.body?.text ?? "");
    (await db.prepare(`INSERT INTO course_days (day, user_text, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)
     ON CONFLICT(day) DO UPDATE SET user_text=excluded.user_text, updated_at=CURRENT_TIMESTAMP`).run(day, text));
    return res.json({
        ok: true
    });
});
courseRouter.post("/:day/evaluate", async (req, res)=>{
    const day = Number(req.params.day);
    const meta = COURSE.find((d)=>d.day === day);
    if (!meta) return res.status(404).json({
        error: "Día no encontrado."
    });
    const r = (await row(day));
    const text = (r?.user_text ?? "").trim();
    if (!text) return res.status(400).json({
        error: "Primero escribe y guarda tu ejercicio."
    });
    const systemPrompt = "Eres un profesor de escritura honesto y CALIBRADO. Evalúas sin sesgo: si algo está muy bien, lo dices " + "claramente y pones nota alta; si flojea, lo señalas con precisión. No inventas defectos ni adulas. " + "La mayoría de textos de aprendiz caen entre 5 y 7; reserva 9-10 para trabajo sobresaliente. Devuelves solo JSON.";
    const userPrompt = `Ejercicio del día ${day} (${meta.title}). Consigna: ${r?.exercise ?? meta.brief}

Texto del estudiante:
"""${text}"""

Califica del 1 al 10 (entero) cada destreza, con rigor:
- claridad (de pensamiento y prosa)
- observacion (mirada, detalle concreto)
- originalidad
- profundidad (filosófica/emocional)
- estilo (voz, ritmo, lenguaje)

Devuelve SOLO:
{ "claridad": n, "observacion": n, "originalidad": n, "profundidad": n, "estilo": n,
  "veredicto": "1-2 frases honestas (reconoce lo bueno si lo hay)", "fuerte": "lo mejor del texto", "mejora": "lo más útil para mejorar" }`;
    try {
        const e = await grokJson(systemPrompt, userPrompt);
        const clamp = (x)=>Math.max(1, Math.min(10, Math.round(Number(x) || 0)));
        const detail = {
            claridad: clamp(e.claridad),
            observacion: clamp(e.observacion),
            originalidad: clamp(e.originalidad),
            profundidad: clamp(e.profundidad),
            estilo: clamp(e.estilo)
        };
        const vals = Object.values(detail);
        const score = Math.round(vals.reduce((a, b)=>a + b, 0) / vals.length * 10) / 10;
        (await db.prepare("UPDATE course_days SET score = ?, score_detail = ?, score_reason = ?, updated_at = CURRENT_TIMESTAMP WHERE day = ?").run(score, JSON.stringify(detail), JSON.stringify({
            veredicto: e.veredicto,
            fuerte: e.fuerte,
            mejora: e.mejora
        }), day));
        return res.json({
            score,
            score_detail: detail,
            score_reason: {
                veredicto: e.veredicto,
                fuerte: e.fuerte,
                mejora: e.mejora
            }
        });
    } catch (err) {
        return sendGrokError(res, err);
    }
});

return {courseRouter}
})();

const {creativeRouter}=(()=>{




const creativeRouter = Router("/api/creative");
creativeRouter.post("/mood", async (req, res)=>{
    const mood = String(req.body?.mood ?? "").trim();
    if (!mood) return res.status(400).json({
        error: "Falta el estado de ánimo."
    });
    const books = (await db.prepare("SELECT title, author FROM books ORDER BY RANDOM() LIMIT 30").all());
    const lista = books.map((b)=>`"${b.title}" de ${b.author}`).join("; ") || "(biblioteca vacía)";
    const systemPrompt = CHANNEL_CONTEXT + " Recomiendas lecturas según el estado de ánimo, con criterio y calidez. Devuelves solo JSON válido.";
    const userPrompt = `El usuario se siente: ${mood}.
Su biblioteca: ${lista}.

Devuelve SOLO este JSON:
{
  "retomar": { "title": "(un libro de SU biblioteca para retomar)", "author": "", "reason": "por qué encaja con su ánimo (1 frase)" },
  "descubrir": { "title": "(un libro NUEVO, que no esté en su biblioteca)", "author": "", "reason": "1 frase" },
  "cita": { "text": "una cita célebre y bien atribuida acorde al ánimo", "author": "" },
  "video": "una idea de video corto que conecte con esa emoción (1 frase)",
  "radio": "una de estas estaciones: Café de París, Biblioteca de Alejandría, Tormenta rusa, Mañana en Roma, Bosque de Heidegger, Mar de Lampedusa"
}`;
    try {
        const r = await grokJson(systemPrompt, userPrompt);
        return res.json(r);
    } catch (err) {
        return sendGrokError(res, err);
    }
});
creativeRouter.post("/hook", async (req, res)=>{
    const formula = String(req.body?.formula ?? "").trim();
    const topic = String(req.body?.topic ?? "").trim();
    if (!formula || !topic) return res.status(400).json({
        error: "Falta la fórmula o el tema."
    });
    const systemPrompt = CHANNEL_CONTEXT + " Escribes hooks de TikTok potentes en español, en máximo 1-2 frases, listos para grabar.";
    const userPrompt = `Fórmula de hook: "${formula}"
Tema: "${topic}"

Genera 3 variantes del hook aplicando la fórmula a ese tema. Devuelve solo las 3 líneas, numeradas.`;
    try {
        const text = await grokText(systemPrompt, userPrompt);
        return res.json({
            text
        });
    } catch (err) {
        return sendGrokError(res, err);
    }
});
creativeRouter.post("/cadaver", async (req, res)=>{
    const fragment = String(req.body?.fragment ?? "").trim();
    const systemPrompt = "Juegas al 'cadáver exquisito' surrealista. Recibes solo un fragmento (las últimas palabras de una " + "frase) y continúas con UNA sola frase evocadora, bella y un poco absurda. No expliques nada, no uses " + "comillas, escribe solo la frase nueva en español.";
    const userPrompt = `Fragmento: "${fragment || "..."}". Continúa con una sola frase:`;
    try {
        const text = await grokText(systemPrompt, userPrompt);
        return res.json({
            text: text.trim().replace(/^["'“]|["'”]$/g, "")
        });
    } catch (err) {
        return sendGrokError(res, err);
    }
});
creativeRouter.post("/to-script", async (req, res)=>{
    const text = String(req.body?.text ?? "").trim();
    if (!text) return res.status(400).json({
        error: "Falta el texto."
    });
    const systemPrompt = CHANNEL_CONTEXT + " Conviertes textos en guiones narrativos para un video corto (TikTok), en primera persona, con gancho inicial.";
    const userPrompt = `Convierte este texto en un guion narrativo breve para un video corto (30-60s), con un gancho potente al inicio:\n\n${text}`;
    try {
        const script = await grokText(systemPrompt, userPrompt);
        return res.json({
            script
        });
    } catch (err) {
        return sendGrokError(res, err);
    }
});
creativeRouter.post("/highlight-analyze", async (req, res)=>{
    const text = String(req.body?.text ?? "").trim();
    if (!text) return res.status(400).json({
        error: "Pega un pasaje del libro."
    });
    const books = (await db.prepare("SELECT title, author FROM books ORDER BY RANDOM() LIMIT 25").all());
    const lista = books.map((b)=>`"${b.title}"`).join(", ") || "(biblioteca vacía)";
    const systemPrompt = "Analizas pasajes de libros con ojo de lector profundo y creador de contenido. Devuelves solo JSON válido.";
    const userPrompt = `Pasaje:
"""${text}"""

Mi biblioteca: ${lista}.

Devuelve SOLO este JSON:
{
  "subrayados": ["3 frases textuales o casi textuales del pasaje que vale la pena subrayar"],
  "conceptos": ["2-4 conceptos clave"],
  "idea_video": "una idea de video corto inspirada en el pasaje",
  "conexiones": ["1-3 conexiones con libros de mi biblioteca o autores conocidos"]
}`;
    try {
        const r = await grokJson(systemPrompt, userPrompt);
        return res.json(r);
    } catch (err) {
        return sendGrokError(res, err);
    }
});
creativeRouter.post("/poetics", async (req, res)=>{
    const text = String(req.body?.text ?? "").trim();
    if (!text) return res.status(400).json({
        error: "Escribe algo antes de analizar."
    });
    const systemPrompt = "Eres un crítico de estilo literario, fino y honesto. Analizas la prosa. Devuelves solo JSON válido.";
    const userPrompt = `Analiza el estilo de este texto:
"""${text}"""

Devuelve SOLO:
{
  "sabor": "a qué autor/estilo sabe (ej: borgesiano, pessoano, hemingwayano…) y por qué, en 1 frase",
  "ritmo": "1 frase sobre el ritmo (frases largas/cortas, musicalidad)",
  "densidad": "1 frase sobre densidad lírica (metáforas, adjetivación)",
  "sugerencias": ["2-3 sugerencias concretas para mejorar"]
}`;
    try {
        const r = await grokJson(systemPrompt, userPrompt);
        return res.json(r);
    } catch (err) {
        return sendGrokError(res, err);
    }
});
creativeRouter.post("/debate-start", async (req, res)=>{
    const thesis = String(req.body?.thesis ?? "").trim();
    if (!thesis) return res.status(400).json({
        error: "Escribe una tesis."
    });
    const systemPrompt = "Generas debatientes con visiones distintas y argumentos sólidos. Devuelves solo JSON válido.";
    const userPrompt = `Tesis del usuario: "${thesis}".
Crea 3 debatientes con posturas distintas (opuestas o matizadas). Cada uno con un nombre evocador, su postura en pocas palabras y un argumento de apertura (2-3 frases) que rete al usuario.
Devuelve SOLO:
{ "debatientes": [ { "name": "", "postura": "", "apertura": "" } ] }`;
    try {
        const r = await grokJson(systemPrompt, userPrompt);
        return res.json(r);
    } catch (err) {
        return sendGrokError(res, err);
    }
});
creativeRouter.post("/debate-feedback", async (req, res)=>{
    const thesis = String(req.body?.thesis ?? "").trim();
    const transcript = String(req.body?.transcript ?? "").trim();
    if (!transcript) return res.status(400).json({
        error: "Falta el debate."
    });
    const systemPrompt = "Evalúas la defensa argumentativa de alguien con honestidad y rigor, sin adular.";
    const userPrompt = `Tesis: "${thesis}".
Debate (debatientes y respuestas del usuario):
${transcript}

Evalúa SOLO la defensa del USUARIO en texto plano y breve:
• Argumentos fuertes
• Argumentos débiles
• Falacias detectadas (si las hay)
• Un consejo para mejorar`;
    try {
        const text = await grokText(systemPrompt, userPrompt);
        return res.json({
            text
        });
    } catch (err) {
        return sendGrokError(res, err);
    }
});
creativeRouter.post("/nicho-next", async (req, res)=>{
    const nicho = String(req.body?.nicho ?? "").trim();
    const systemPrompt = CHANNEL_CONTEXT + " Aconsejas cómo expandir un canal de contenido sin perder identidad. Respondes breve y concreto.";
    const userPrompt = `Mi canal es de filosofía/literatura/historia del lenguaje. Estoy mirando el nicho "${nicho}". ` + `Dame en 2-3 frases mi próximo paso concreto para explorar ese nicho sin perder mi identidad.`;
    try {
        const text = await grokText(systemPrompt, userPrompt);
        return res.json({
            text
        });
    } catch (err) {
        return sendGrokError(res, err);
    }
});
creativeRouter.post("/word-quote", async (req, res)=>{
    const word = String(req.body?.word ?? "").trim();
    if (!word) return res.status(400).json({
        error: "Falta la palabra."
    });
    const systemPrompt = "Das una cita literaria breve y célebre (o muy verosímil) donde aparezca o resuene una palabra dada. " + "Responde en 1-2 frases con la cita y su autor. No inventes autores falsos; si dudas, usa una frase anónima evocadora.";
    const userPrompt = `Palabra: "${word}". Dame una cita literaria donde brille esta palabra o su idea, con autor.`;
    try {
        const text = await grokText(systemPrompt, userPrompt);
        return res.json({
            text
        });
    } catch (err) {
        return sendGrokError(res, err);
    }
});

return {creativeRouter}
})();

const {dialoguesRouter}=(()=>{






const dialoguesRouter = Router("/api/dialogues");
function safeMsgs(raw) {
    try {
        const v = JSON.parse(raw ?? "[]");
        return Array.isArray(v) ? v : [];
    } catch  {
        return [];
    }
}
dialoguesRouter.get("/authors", (_req, res)=>{
    res.json(publicAuthors());
});
dialoguesRouter.post("/reply", async (req, res)=>{
    const { authorId, history, message } = req.body ?? {};
    const author = getAuthor(String(authorId ?? ""));
    if (!author) return res.status(400).json({
        error: "Autor desconocido."
    });
    if (!String(message ?? "").trim()) return res.status(400).json({
        error: "Escribe un mensaje."
    });
    try {
        const reply = await dialogueWithAuthor({
            systemPrompt: author.systemPrompt,
            history: Array.isArray(history) ? history : [],
            message: String(message)
        });
        return res.json({
            reply
        });
    } catch (err) {
        return sendGrokError(res, err);
    }
});
dialoguesRouter.post("/cross", async (req, res)=>{
    const { aId, bId, topic, transcript, speaker } = req.body ?? {};
    const a = getAuthor(String(aId ?? ""));
    const b = getAuthor(String(bId ?? ""));
    if (!a || !b) return res.status(400).json({
        error: "Autores desconocidos."
    });
    const who = speaker === "b" ? b : a;
    const other = speaker === "b" ? a : b;
    const systemPrompt = who.systemPrompt + ` Estás en una conversación con ${other.name} sobre el tema: "${String(topic ?? "")}". ` + `Respondes SOLO como ${who.name}, reaccionando a lo último que se dijo, en 2-4 frases, sin narrar acotaciones.`;
    const userPrompt = `Conversación hasta ahora:\n${String(transcript ?? "").trim() || "(eres el primero en hablar)"}\n\nResponde como ${who.name}:`;
    try {
        const reply = await grokText(systemPrompt, userPrompt);
        return res.json({
            reply
        });
    } catch (err) {
        return sendGrokError(res, err);
    }
});
dialoguesRouter.get("/", async (_req, res)=>{
    const rows = (await db.prepare("SELECT * FROM dialogues ORDER BY COALESCE(updated_at, created_at) DESC").all());
    res.json(rows.map((r)=>{
        const msgs = safeMsgs(r.messages);
        return {
            id: r.id,
            author_id: r.author_id,
            author_name: r.author_name,
            created_at: r.created_at,
            count: msgs.length,
            preview: msgs.find((m)=>m.role === "user")?.content ?? ""
        };
    }));
});
dialoguesRouter.post("/", async (req, res)=>{
    const { authorId, authorName, messages } = req.body ?? {};
    if (!authorId || !Array.isArray(messages)) {
        return res.status(400).json({
            error: "Faltan authorId o messages."
        });
    }
    const result = (await db.prepare("INSERT INTO dialogues (author_id, author_name, messages, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)").run(authorId, authorName ?? "", JSON.stringify(messages)));
    return res.status(201).json({
        id: result.lastInsertRowid
    });
});
dialoguesRouter.get("/:id", async (req, res)=>{
    const row = (await db.prepare("SELECT * FROM dialogues WHERE id = ?").get(req.params.id));
    if (!row) return res.status(404).json({
        error: "Conversación no encontrada."
    });
    return res.json({
        ...row,
        messages: safeMsgs(row.messages)
    });
});
dialoguesRouter.put("/:id", async (req, res)=>{
    const { messages } = req.body ?? {};
    const result = (await db.prepare("UPDATE dialogues SET messages = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(JSON.stringify(messages ?? []), req.params.id));
    if (result.changes === 0) return res.status(404).json({
        error: "Conversación no encontrada."
    });
    return res.json({
        ok: true
    });
});
dialoguesRouter.delete("/:id", async (req, res)=>{
    const result = (await db.prepare("DELETE FROM dialogues WHERE id = ?").run(req.params.id));
    if (result.changes === 0) return res.status(404).json({
        error: "Conversación no encontrada."
    });
    return res.json({
        ok: true
    });
});

return {dialoguesRouter}
})();

const {emotionMapRouter}=(()=>{


const emotionMapRouter = Router("/api/emotionmap");
emotionMapRouter.get("/", async (_req, res)=>{
    const rows = (await db.prepare(`SELECT b.id, b.title, b.author, b.year, b.rating, b.cover_url,
              COALESCE(m.x, 0) AS x, COALESCE(m.y, 0) AS y,
              (m.book_id IS NOT NULL) AS placed
       FROM books b LEFT JOIN book_moods m ON m.book_id = b.id
       ORDER BY b.created_at DESC`).all());
    res.json(rows);
});
emotionMapRouter.put("/:bookId", async (req, res)=>{
    const x = Math.max(-1, Math.min(1, Number(req.body?.x ?? 0)));
    const y = Math.max(-1, Math.min(1, Number(req.body?.y ?? 0)));
    (await db.prepare(`INSERT INTO book_moods (book_id, x, y) VALUES (?, ?, ?)
     ON CONFLICT(book_id) DO UPDATE SET x = excluded.x, y = excluded.y`).run(req.params.bookId, x, y));
    res.json({
        ok: true
    });
});

return {emotionMapRouter}
})();

const {flashcardsRouter}=(()=>{




const flashcardsRouter = Router("/api/flashcards");
const TODAY = ()=>new Date().toISOString().slice(0, 10);
flashcardsRouter.get("/", async (_req, res)=>{
    const rows = (await db.prepare("SELECT * FROM flashcards ORDER BY created_at DESC").all());
    res.json(rows);
});
flashcardsRouter.get("/due", async (_req, res)=>{
    const rows = (await db.prepare("SELECT * FROM flashcards WHERE due_date IS NULL OR due_date <= ? ORDER BY due_date IS NOT NULL, RANDOM()").all(TODAY()));
    res.json(rows);
});
flashcardsRouter.get("/stats", async (_req, res)=>{
    const total = (await db.prepare("SELECT COUNT(*) n FROM flashcards").get()).n;
    const due = (await db.prepare("SELECT COUNT(*) n FROM flashcards WHERE due_date IS NULL OR due_date <= ?").get(TODAY())).n;
    const mastered = (await db.prepare("SELECT COUNT(*) n FROM flashcards WHERE interval_days >= 21").get()).n;
    const decks = (await db.prepare(`SELECT deck,
              COUNT(*) total,
              SUM(CASE WHEN due_date IS NULL OR due_date <= ? THEN 1 ELSE 0 END) due
       FROM flashcards GROUP BY deck ORDER BY deck`).all(TODAY()));
    res.json({
        total,
        due,
        mastered,
        decks
    });
});
flashcardsRouter.post("/", async (req, res)=>{
    const { book_id, deck, front, back } = req.body ?? {};
    if (!String(front ?? "").trim() || !String(back ?? "").trim()) {
        return res.status(400).json({
            error: "Faltan anverso (front) o reverso (back)."
        });
    }
    const result = (await db.prepare("INSERT INTO flashcards (book_id, deck, front, back) VALUES (?, ?, ?, ?)").run(book_id ?? null, deck?.trim() || "General", String(front).trim(), String(back).trim()));
    const created = (await db.prepare("SELECT * FROM flashcards WHERE id = ?").get(result.lastInsertRowid));
    return res.status(201).json(created);
});
flashcardsRouter.post("/generate-from-book", async (req, res)=>{
    const bookId = Number(req.body?.bookId);
    const book = (await db.prepare("SELECT * FROM books WHERE id = ?").get(bookId));
    if (!book) return res.status(404).json({
        error: "Libro no encontrado."
    });
    try {
        const cards = await generateFlashcards({
            title: book.title,
            author: book.author,
            count: 10
        });
        const insert = db.prepare("INSERT INTO flashcards (book_id, deck, front, back) VALUES (?, ?, ?, ?)");
        await db.batch(cards.filter(c=>c.front && c.back).map(c=>insert.bind(book.id,book.title,c.front,c.back)));
        return res.status(201).json({
            created: cards.length,
            deck: book.title
        });
    } catch (err) {
        return sendGrokError(res, err);
    }
});
flashcardsRouter.patch("/:id/review", async (req, res)=>{
    const card = (await db.prepare("SELECT * FROM flashcards WHERE id = ?").get(req.params.id));
    if (!card) return res.status(404).json({
        error: "Tarjeta no encontrada."
    });
    const qMap = {
        dificil: 2,
        bien: 4,
        facil: 5
    };
    const quality = qMap[String(req.body?.quality)] ?? 4;
    let { ease_factor: ef, reps, interval_days: interval } = card;
    if (quality < 3) {
        reps = 0;
        interval = 1;
    } else {
        if (reps === 0) interval = 1;
        else if (reps === 1) interval = 6;
        else interval = Math.round(interval * ef);
        reps += 1;
    }
    ef = Math.max(1.3, ef + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)));
    const due = new Date();
    due.setDate(due.getDate() + interval);
    const dueStr = due.toISOString().slice(0, 10);
    (await db.prepare("UPDATE flashcards SET interval_days = ?, ease_factor = ?, reps = ?, due_date = ? WHERE id = ?").run(interval, ef, reps, dueStr, card.id));
    return res.json({
        id: card.id,
        interval_days: interval,
        ease_factor: ef,
        reps,
        due_date: dueStr
    });
});
flashcardsRouter.delete("/:id", async (req, res)=>{
    const result = (await db.prepare("DELETE FROM flashcards WHERE id = ?").run(req.params.id));
    if (result.changes === 0) return res.status(404).json({
        error: "Tarjeta no encontrada."
    });
    return res.json({
        ok: true
    });
});

return {flashcardsRouter}
})();

const {influencesRouter}=(()=>{




const influencesRouter = Router("/api/influences");
influencesRouter.get("/", async (_req, res)=>{
    res.json((await db.prepare("SELECT * FROM influences ORDER BY created_at").all()));
});
influencesRouter.post("/", async (req, res)=>{
    const name = String(req.body?.name ?? "").trim();
    if (!name) return res.status(400).json({
        error: "Falta el nombre."
    });
    const parent_id = req.body?.parent_id != null ? Number(req.body.parent_id) : null;
    const result = (await db.prepare("INSERT INTO influences (name, parent_id, note, key_works) VALUES (?, ?, ?, ?)").run(name, parent_id, req.body?.note ?? null, req.body?.key_works ?? null));
    return res.status(201).json((await db.prepare("SELECT * FROM influences WHERE id = ?").get(result.lastInsertRowid)));
});
influencesRouter.put("/:id", async (req, res)=>{
    const ex = (await db.prepare("SELECT * FROM influences WHERE id = ?").get(req.params.id));
    if (!ex) return res.status(404).json({
        error: "No encontrado."
    });
    (await db.prepare("UPDATE influences SET note = ?, key_works = ? WHERE id = ?").run(req.body?.note ?? ex.note, req.body?.key_works ?? ex.key_works, req.params.id));
    return res.json((await db.prepare("SELECT * FROM influences WHERE id = ?").get(req.params.id)));
});
influencesRouter.delete("/:id", async (req, res)=>{
    const all = (await db.prepare("SELECT id, parent_id FROM influences").all());
    const toDelete = new Set([
        Number(req.params.id)
    ]);
    let grew = true;
    while(grew){
        grew = false;
        for (const n of all){
            if (n.parent_id != null && toDelete.has(n.parent_id) && !toDelete.has(n.id)) {
                toDelete.add(n.id);
                grew = true;
            }
        }
    }
    const del = db.prepare("DELETE FROM influences WHERE id = ?");
    for (const id of toDelete)(await del.run(id));
    return res.json({
        ok: true
    });
});
influencesRouter.post("/:id/expand", async (req, res)=>{
    const node = (await db.prepare("SELECT * FROM influences WHERE id = ?").get(req.params.id));
    if (!node) return res.status(404).json({
        error: "No encontrado."
    });
    const systemPrompt = "Conoces la genealogía intelectual de pensadores y autores. Devuelves solo JSON válido.";
    const userPrompt = `¿Quiénes fueron las 3 o 4 influencias intelectuales más importantes de ${node.name}?
Devuelve SOLO:
{ "influencias": [ { "name": "Autor", "note": "en una frase, qué tomó de él/ella" } ] }`;
    try {
        const r = await grokJson(systemPrompt, userPrompt);
        const insert = db.prepare("INSERT INTO influences (name, parent_id, note) VALUES (?, ?, ?)");
        for (const inf of (r.influencias ?? []).slice(0, 4)){
            if (inf?.name) (await insert.run(String(inf.name).trim(), node.id, inf.note ?? null));
        }
        return res.json((await db.prepare("SELECT * FROM influences ORDER BY created_at").all()));
    } catch (err) {
        return sendGrokError(res, err);
    }
});

return {influencesRouter}
})();

const {inspirationRouter}=(()=>{




const inspirationRouter = Router("/api/inspiration");
inspirationRouter.get("/", async (_req, res)=>{
    const rows = (await db.prepare("SELECT * FROM inspiration ORDER BY created_at DESC").all());
    res.json(rows);
});
inspirationRouter.post("/", async (req, res)=>{
    const { type, content, description, tags } = req.body ?? {};
    const validTypes = [
        "url",
        "texto",
        "imagen"
    ];
    if (!content?.trim()) return res.status(400).json({
        error: "Falta el contenido."
    });
    const result = (await db.prepare("INSERT INTO inspiration (type, content, description, tags) VALUES (?, ?, ?, ?)").run(validTypes.includes(type) ? type : "texto", content.trim(), description ?? null, tags ?? null));
    const created = (await db.prepare("SELECT * FROM inspiration WHERE id = ?").get(result.lastInsertRowid));
    return res.status(201).json(created);
});
inspirationRouter.delete("/:id", async (req, res)=>{
    const r = (await db.prepare("DELETE FROM inspiration WHERE id = ?").run(req.params.id));
    if (r.changes === 0) return res.status(404).json({
        error: "No encontrada."
    });
    return res.json({
        ok: true
    });
});
inspirationRouter.post("/:id/ideas", async (req, res)=>{
    const item = (await db.prepare("SELECT * FROM inspiration WHERE id = ?").get(req.params.id));
    if (!item) return res.status(404).json({
        error: "Item no encontrado."
    });
    const material = [
        item.content,
        item.description
    ].filter(Boolean).join("\n");
    try {
        return res.json({
            ideas: await inspireFrom(material)
        });
    } catch (err) {
        return sendGrokError(res, err);
    }
});

return {inspirationRouter}
})();

const {narrativesRouter}=(()=>{





const narrativesRouter = Router("/api/narratives");
narrativesRouter.get("/", async (_req, res)=>{
    res.json((await db.prepare("SELECT * FROM narratives ORDER BY updated_at DESC, created_at DESC").all()));
});
narrativesRouter.post("/", async (req, res)=>{
    const title = String(req.body?.title ?? "").trim();
    if (!title) return res.status(400).json({
        error: "Falta el título de la narrativa."
    });
    const logline = req.body?.logline != null ? String(req.body.logline).trim() : null;
    const r = (await db.prepare("INSERT INTO narratives (title, logline, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)").run(title, logline));
    return res.status(201).json((await db.prepare("SELECT * FROM narratives WHERE id = ?").get(r.lastInsertRowid)));
});
narrativesRouter.put("/beats/:beatId", async (req, res)=>{
    const beat = (await db.prepare("SELECT * FROM narrative_beats WHERE id = ?").get(req.params.beatId));
    if (!beat) return res.status(404).json({
        error: "Beat no encontrado."
    });
    const title = req.body?.title != null ? String(req.body.title).trim() : beat.title;
    const body = req.body?.body != null ? String(req.body.body) : beat.body;
    (await db.prepare("UPDATE narrative_beats SET title = ?, body = ? WHERE id = ?").run(title || beat.title, body, beat.id));
    (await touch(beat.narrative_id));
    return res.json((await db.prepare("SELECT * FROM narrative_beats WHERE id = ?").get(beat.id)));
});
narrativesRouter.delete("/beats/:beatId", async (req, res)=>{
    const beat = (await db.prepare("SELECT * FROM narrative_beats WHERE id = ?").get(req.params.beatId));
    if (!beat) return res.status(404).json({
        error: "Beat no encontrado."
    });
    (await deleteBeatTree(beat.narrative_id, beat.id));
    (await touch(beat.narrative_id));
    return res.json({
        ok: true
    });
});
narrativesRouter.post("/beats/:beatId/branch", async (req, res)=>{
    const beat = (await db.prepare("SELECT * FROM narrative_beats WHERE id = ?").get(req.params.beatId));
    if (!beat) return res.status(404).json({
        error: "Beat no encontrado."
    });
    const narrative = (await db.prepare("SELECT * FROM narratives WHERE id = ?").get(beat.narrative_id));
    const path = (await beatPath(beat));
    const systemPrompt = "Eres un desarrollador de historias y guionista. Ayudas a ramificar una narrativa: " + "dado un punto de la trama, propones 3 continuaciones DISTINTAS y sorprendentes que podrían " + "seguir a partir de ahí (no finales cerrados, sino caminos que abren posibilidades). " + "Devuelves solo JSON válido. " + CHANNEL_CONTEXT;
    const userPrompt = `Narrativa: "${narrative?.title ?? "sin título"}"${narrative?.logline ? `\nPremisa: ${narrative.logline}` : ""}

Camino de la trama hasta el punto actual:
${path.map((p, i)=>`${i + 1}. ${p.title}${p.body ? ` — ${p.body.slice(0, 200)}` : ""}`).join("\n")}

Propón 3 ramas posibles que continúen DESDE el último punto ("${beat.title}").
Cada rama debe tener un título corto (una frase) y un cuerpo de 2-3 frases que desarrolle esa dirección.
Devuelve SOLO:
{ "ramas": [ { "title": "…", "body": "…" } ] }`;
    try {
        const r = await grokJson(systemPrompt, userPrompt);
        const base = (await maxChildPosition(beat.narrative_id, beat.id));
        const insert = db.prepare("INSERT INTO narrative_beats (narrative_id, parent_id, title, body, position) VALUES (?, ?, ?, ?, ?)");
        for(const [i,rama] of (r.ramas??[]).slice(0,3).entries()){
            if (rama?.title) (await insert.run(beat.narrative_id, beat.id, String(rama.title).trim(), String(rama.body ?? ""), base + 1 + i));
        }
        (await touch(beat.narrative_id));
        return res.json((await allBeats(beat.narrative_id)));
    } catch (err) {
        return sendGrokError(res, err);
    }
});
const MAX_PDF_CHARS = 14000;
narrativesRouter.post("/import", async (req, res)=>{
    const raw = String(req.body?.text ?? "").trim();
    if (!raw) return res.status(400).json({
        error: "No se recibió texto del PDF."
    });
    const filename = req.body?.filename != null ? String(req.body.filename).trim() : "";
    const text = raw.length > MAX_PDF_CHARS ? raw.slice(0, MAX_PDF_CHARS) + "\n\n[…texto recortado…]" : raw;
    const systemPrompt = "Eres un analista de historias y guionista. Recibes el texto de un documento (PDF) y lo " + "DESMENUZAS en una estructura narrativa ramificable: un título, una premisa en una frase (logline) " + "y una lista ordenada de beats (los momentos clave de la trama). Cada beat puede tener sub-beats " + "(children) para desarrollar detalles o escenas. Sé fiel al contenido del documento; no inventes " + "una historia distinta. Devuelves SOLO JSON válido. " + CHANNEL_CONTEXT;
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
    let parsed;
    try {
        parsed = await grokJson(systemPrompt, userPrompt);
    } catch (err) {
        return sendGrokError(res, err);
    }
    const title = String(parsed?.title ?? "").trim() || filename.replace(/\.pdf$/i, "") || "Narrativa importada";
    const logline = parsed?.logline != null ? String(parsed.logline).trim() : null;
    const nr = (await db.prepare("INSERT INTO narratives (title, logline, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)").run(title, logline));
    const narrativeId = Number(nr.lastInsertRowid);
    const insert = db.prepare("INSERT INTO narrative_beats (narrative_id, parent_id, title, body, position) VALUES (?, ?, ?, ?, ?)");
    const insertTree = async (beats, parentId)=>{
        for(const [i,b] of (beats??[]).entries()){
            if (!b?.title) continue;
            const r = (await insert.run(narrativeId, parentId, String(b.title).trim(), String(b.body ?? ""), i + 1));
            if (Array.isArray(b.children) && b.children.length) {
                (await insertTree(b.children, Number(r.lastInsertRowid)));
            }
        }
    };
    (await insertTree(parsed?.beats, null));
    const narrative = (await db.prepare("SELECT * FROM narratives WHERE id = ?").get(narrativeId));
    return res.status(201).json({
        narrative,
        beats: (await allBeats(narrativeId))
    });
});
narrativesRouter.get("/:id", async (req, res)=>{
    const narrative = (await db.prepare("SELECT * FROM narratives WHERE id = ?").get(req.params.id));
    if (!narrative) return res.status(404).json({
        error: "Narrativa no encontrada."
    });
    return res.json({
        narrative,
        beats: (await allBeats(narrative.id))
    });
});
narrativesRouter.put("/:id", async (req, res)=>{
    const ex = (await db.prepare("SELECT * FROM narratives WHERE id = ?").get(req.params.id));
    if (!ex) return res.status(404).json({
        error: "Narrativa no encontrada."
    });
    const title = req.body?.title != null ? String(req.body.title).trim() : ex.title;
    const logline = req.body?.logline != null ? String(req.body.logline).trim() : ex.logline;
    (await db.prepare("UPDATE narratives SET title = ?, logline = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(title || ex.title, logline, ex.id));
    return res.json((await db.prepare("SELECT * FROM narratives WHERE id = ?").get(ex.id)));
});
narrativesRouter.delete("/:id", async (req, res)=>{
    const r = (await db.prepare("DELETE FROM narratives WHERE id = ?").run(req.params.id));
    if (r.changes === 0) return res.status(404).json({
        error: "Narrativa no encontrada."
    });
    (await db.prepare("DELETE FROM narrative_beats WHERE narrative_id = ?").run(req.params.id));
    return res.json({
        ok: true
    });
});
narrativesRouter.post("/:id/beats", async (req, res)=>{
    const narrative = (await db.prepare("SELECT * FROM narratives WHERE id = ?").get(req.params.id));
    if (!narrative) return res.status(404).json({
        error: "Narrativa no encontrada."
    });
    const title = String(req.body?.title ?? "").trim();
    if (!title) return res.status(400).json({
        error: "Falta el título del beat."
    });
    const parent_id = req.body?.parent_id != null ? Number(req.body.parent_id) : null;
    if (parent_id != null) {
        const parent = (await db.prepare("SELECT id FROM narrative_beats WHERE id = ? AND narrative_id = ?").get(parent_id, narrative.id));
        if (!parent) return res.status(400).json({
            error: "El beat padre no existe en esta narrativa."
        });
    }
    const position = (await maxChildPosition(narrative.id, parent_id)) + 1;
    const r = (await db.prepare("INSERT INTO narrative_beats (narrative_id, parent_id, title, body, position) VALUES (?, ?, ?, ?, ?)").run(narrative.id, parent_id, title, String(req.body?.body ?? ""), position));
    (await touch(narrative.id));
    return res.status(201).json((await db.prepare("SELECT * FROM narrative_beats WHERE id = ?").get(r.lastInsertRowid)));
});
async function allBeats(narrativeId) {
    return (await db.prepare("SELECT * FROM narrative_beats WHERE narrative_id = ? ORDER BY position, created_at").all(narrativeId));
}
async function maxChildPosition(narrativeId, parentId) {
    const row = (await db.prepare(parentId == null ? "SELECT MAX(position) AS m FROM narrative_beats WHERE narrative_id = ? AND parent_id IS NULL" : "SELECT MAX(position) AS m FROM narrative_beats WHERE narrative_id = ? AND parent_id = ?").get(...parentId == null ? [
        narrativeId
    ] : [
        narrativeId,
        parentId
    ]));
    return row?.m ?? 0;
}
async function beatPath(beat) {
    const chain = [
        beat
    ];
    let current = beat;
    while(current.parent_id != null){
        const parent = (await db.prepare("SELECT * FROM narrative_beats WHERE id = ?").get(current.parent_id));
        if (!parent) break;
        chain.unshift(parent);
        current = parent;
    }
    return chain;
}
async function deleteBeatTree(narrativeId, rootId) {
    const all = (await db.prepare("SELECT id, parent_id FROM narrative_beats WHERE narrative_id = ?").all(narrativeId));
    const toDelete = new Set([
        rootId
    ]);
    let grew = true;
    while(grew){
        grew = false;
        for (const n of all){
            if (n.parent_id != null && toDelete.has(n.parent_id) && !toDelete.has(n.id)) {
                toDelete.add(n.id);
                grew = true;
            }
        }
    }
    const del = db.prepare("DELETE FROM narrative_beats WHERE id = ?");
    for (const id of toDelete)(await del.run(id));
}
async function touch(narrativeId) {
    (await db.prepare("UPDATE narratives SET updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(narrativeId));
}

return {narrativesRouter}
})();

const {notesRouter}=(()=>{




const notesRouter = Router("/api/notes");
const CATEGORY_HINT = {
    escrito: "un texto/escrito personal (valora estilo, voz, profundidad y originalidad)",
    video: "una idea para un video corto (valora gancho, claridad del mensaje y potencial de interés)",
    reflexion: "una reflexión o pensamiento (valora profundidad, originalidad y claridad)",
    investigacion: "un tema de investigación (valora relevancia, factibilidad y enfoque)",
    proyecto: "un proyecto o iniciativa (valora factibilidad, impacto y claridad)",
    otro: "una idea general"
};
async function getNote(id) {
    return (await db.prepare("SELECT * FROM notes WHERE id = ?").get(id));
}
notesRouter.get("/", async (req, res)=>{
    const category = req.query.category ? String(req.query.category) : null;
    const sql = "SELECT * FROM notes" + (category ? " WHERE category = ?" : "") + " ORDER BY COALESCE(updated_at, created_at) DESC";
    const rows = category ? (await db.prepare(sql).all(category)) : (await db.prepare(sql).all());
    res.json(rows);
});
notesRouter.post("/", async (req, res)=>{
    const title = String(req.body?.title ?? "").trim();
    const content = String(req.body?.content ?? "").trim();
    const category = String(req.body?.category ?? "otro").trim() || "otro";
    if (!content && !title) return res.status(400).json({
        error: "Escribe al menos un título o contenido."
    });
    const result = (await db.prepare("INSERT INTO notes (title, content, category, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)").run(title || "Sin título", content, category));
    return res.status(201).json((await getNote(String(result.lastInsertRowid))));
});
notesRouter.put("/:id", async (req, res)=>{
    const n = (await getNote(req.params.id));
    if (!n) return res.status(404).json({
        error: "No encontrada."
    });
    const { title, content, category } = req.body ?? {};
    (await db.prepare("UPDATE notes SET title = ?, content = ?, category = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(title != null ? String(title).trim() || "Sin título" : n.title, content != null ? String(content) : n.content, category != null ? String(category) : n.category, req.params.id));
    return res.json((await getNote(req.params.id)));
});
notesRouter.delete("/:id", async (req, res)=>{
    const r = (await db.prepare("DELETE FROM notes WHERE id = ?").run(req.params.id));
    if (r.changes === 0) return res.status(404).json({
        error: "No encontrada."
    });
    return res.json({
        ok: true
    });
});
notesRouter.post("/:id/rate", async (req, res)=>{
    const n = (await getNote(req.params.id));
    if (!n) return res.status(404).json({
        error: "No encontrada."
    });
    const hint = CATEGORY_HINT[n.category] ?? CATEGORY_HINT.otro;
    const systemPrompt = "Eres un evaluador honesto, exigente y CALIBRADO de ideas. No tienes sesgo a la alta. " + "La mayoría de las ideas son del montón y deben caer entre 4 y 7. Reserva 9-10 SOLO para ideas " + "verdaderamente excepcionales, y usa 1-3 para ideas flojas o vagas. Usa todo el rango, sé específico " + "y no regales puntos. Devuelves únicamente JSON válido.";
    const userPrompt = `Evalúa esta idea, que es ${hint}.

TÍTULO: ${n.title}
CONTENIDO: ${n.content || "(sin contenido)"}

Puntúa CADA criterio con un entero del 1 al 10, siendo estricto:
- originalidad (¿es nueva o trillada?)
- claridad (¿se entiende bien?)
- factibilidad (¿se puede llevar a cabo?)
- potencial (¿interesa o impacta?)
- profundidad (¿hay sustancia o es superficial?)

Responde SOLO con este JSON:
{
  "criterios": { "originalidad": n, "claridad": n, "factibilidad": n, "potencial": n, "profundidad": n },
  "veredicto": "una frase honesta y directa",
  "fuerte": "lo más fuerte de la idea",
  "mejora": "qué le falta o cómo mejorarla"
}`;
    try {
        const r = await grokJson(systemPrompt, userPrompt);
        const c = r.criterios;
        const clamp = (x)=>Math.max(1, Math.min(10, Math.round(Number(x) || 0)));
        const crit = {
            originalidad: clamp(c.originalidad),
            claridad: clamp(c.claridad),
            factibilidad: clamp(c.factibilidad),
            potencial: clamp(c.potencial),
            profundidad: clamp(c.profundidad)
        };
        const vals = Object.values(crit);
        const score = Math.round(vals.reduce((a, b)=>a + b, 0) / vals.length * 10) / 10;
        (await db.prepare("UPDATE notes SET score = ?, score_reason = ?, score_detail = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(score, JSON.stringify({
            veredicto: r.veredicto,
            fuerte: r.fuerte,
            mejora: r.mejora
        }), JSON.stringify(crit), req.params.id));
        return res.json((await getNote(req.params.id)));
    } catch (err) {
        return sendGrokError(res, err);
    }
});
notesRouter.post("/:id/structure", async (req, res)=>{
    const n = (await getNote(req.params.id));
    if (!n) return res.status(404).json({
        error: "No encontrada."
    });
    const systemPrompt = "Ayudas a desarrollar ideas en bruto y a darles forma clara y accionable, sin inventar datos.";
    const userPrompt = `Toma esta idea y reestructúrala para que quede más clara y desarrollada.
TÍTULO: ${n.title}
CONTENIDO: ${n.content}

Devuelve en texto plano y conciso:
• Título afinado
• Resumen en una frase
• 3 a 5 puntos clave o pasos
• Un siguiente paso concreto`;
    try {
        const structured = await grokText(systemPrompt, userPrompt);
        (await db.prepare("UPDATE notes SET structured = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(structured, req.params.id));
        return res.json((await getNote(req.params.id)));
    } catch (err) {
        return sendGrokError(res, err);
    }
});
notesRouter.post("/:id/research", async (req, res)=>{
    const n = (await getNote(req.params.id));
    if (!n) return res.status(404).json({
        error: "No encontrada."
    });
    const systemPrompt = "Orientas qué investigar para desarrollar una idea. No inventes datos ni cites fuentes falsas; " + "enfócate en QUÉ preguntas responder y POR DÓNDE empezar a buscar.";
    const userPrompt = `Para desarrollar esta idea, ¿qué debería investigar?
TÍTULO: ${n.title}
CONTENIDO: ${n.content}

Devuelve en texto plano:
• 4 a 6 preguntas o líneas de investigación concretas
• 2 a 3 términos de búsqueda o tipos de fuente por dónde empezar`;
    try {
        const research = await grokText(systemPrompt, userPrompt);
        (await db.prepare("UPDATE notes SET research = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(research, req.params.id));
        return res.json((await getNote(req.params.id)));
    } catch (err) {
        return sendGrokError(res, err);
    }
});

return {notesRouter}
})();

const {oracleRouter}=(()=>{





const oracleRouter = Router("/api/oracle");
oracleRouter.get("/", async (_req, res)=>{
    res.json((await db.prepare("SELECT * FROM oracle_consultations ORDER BY created_at DESC").all()));
});
oracleRouter.post("/consult", async (req, res)=>{
    const question = String(req.body?.question ?? "").trim();
    if (!question) return res.status(400).json({
        error: "Escribe una pregunta para el oráculo."
    });
    const userQuotes = (await db.prepare("SELECT q.text, b.author FROM quotes q LEFT JOIN books b ON b.id = q.book_id").all());
    const pool = [
        ...QUOTES_CORPUS,
        ...userQuotes.filter((q)=>q.text).map((q)=>({
                text: q.text,
                author: q.author ?? "De tu biblioteca"
            }))
    ];
    const pick = pool[Math.floor(Math.random() * pool.length)];
    const systemPrompt = "Eres un oráculo literario, sabio y enigmático pero cálido. Recibes una pregunta vital y una cita " + "elegida por el azar. Interpretas la cita COMO respuesta a la pregunta, como una lectura del I Ching: " + "breve (3-5 frases), poética, concreta y honesta. No repitas la cita textualmente; ilumínala. Hablas de tú.";
    const userPrompt = `Pregunta del consultante: "${question}"

La cita que el azar ha revelado:
"${pick.text}" — ${pick.author}

Interpreta esta cita como respuesta a su pregunta.`;
    try {
        const interpretation = await grokText(systemPrompt, userPrompt);
        const result = (await db.prepare("INSERT INTO oracle_consultations (question, quote_text, quote_author, interpretation) VALUES (?, ?, ?, ?)").run(question, pick.text, pick.author, interpretation));
        const saved = (await db.prepare("SELECT * FROM oracle_consultations WHERE id = ?").get(result.lastInsertRowid));
        return res.json(saved);
    } catch (err) {
        return sendGrokError(res, err);
    }
});
oracleRouter.delete("/:id", async (req, res)=>{
    const r = (await db.prepare("DELETE FROM oracle_consultations WHERE id = ?").run(req.params.id));
    if (r.changes === 0) return res.status(404).json({
        error: "No encontrada."
    });
    return res.json({
        ok: true
    });
});

return {oracleRouter}
})();

const {pipelineRouter}=(()=>{


const pipelineRouter = Router("/api/pipeline");
const STATUSES = [
    "idea",
    "guion",
    "grabar",
    "editar",
    "publicar",
    "publicado"
];
pipelineRouter.get("/", async (_req, res)=>{
    const rows = (await db.prepare("SELECT * FROM content_pipeline ORDER BY COALESCE(updated_at, created_at) DESC").all());
    res.json(rows);
});
pipelineRouter.post("/", async (req, res)=>{
    const { title, category, status, script_id, scheduled_date, notes, tags } = req.body ?? {};
    if (!title?.trim()) return res.status(400).json({
        error: "Falta el título."
    });
    const result = (await db.prepare(`INSERT INTO content_pipeline
         (title, category, status, script_id, scheduled_date, notes, tags, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`).run(title.trim(), category ?? null, STATUSES.includes(status) ? status : "idea", script_id ?? null, scheduled_date ?? null, notes ?? null, tags ?? null));
    const created = (await db.prepare("SELECT * FROM content_pipeline WHERE id = ?").get(result.lastInsertRowid));
    return res.status(201).json(created);
});
pipelineRouter.put("/:id", async (req, res)=>{
    const existing = (await db.prepare("SELECT * FROM content_pipeline WHERE id = ?").get(req.params.id));
    if (!existing) return res.status(404).json({
        error: "Tarjeta no encontrada."
    });
    const { title, category, status, script_id, scheduled_date, notes, tags } = req.body ?? {};
    (await db.prepare(`UPDATE content_pipeline SET
       title = ?, category = ?, status = ?, script_id = ?,
       scheduled_date = ?, notes = ?, tags = ?, updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`).run(title ?? existing.title, category ?? existing.category, status && STATUSES.includes(status) ? status : existing.status, script_id ?? existing.script_id, scheduled_date ?? existing.scheduled_date, notes ?? existing.notes, tags ?? existing.tags, req.params.id));
    const updated = (await db.prepare("SELECT * FROM content_pipeline WHERE id = ?").get(req.params.id));
    return res.json(updated);
});
pipelineRouter.delete("/:id", async (req, res)=>{
    const r = (await db.prepare("DELETE FROM content_pipeline WHERE id = ?").run(req.params.id));
    if (r.changes === 0) return res.status(404).json({
        error: "No encontrada."
    });
    return res.json({
        ok: true
    });
});

return {pipelineRouter}
})();

const {quotesRouter}=(()=>{




const quotesRouter = Router("/api/quotes");
quotesRouter.get("/", async (_req, res)=>{
    const rows = (await db.prepare(`SELECT q.*, b.title AS book_title, b.author AS book_author
       FROM quotes q LEFT JOIN books b ON q.book_id = b.id
       ORDER BY q.created_at DESC`).all());
    res.json(rows);
});
quotesRouter.post("/", async (req, res)=>{
    const { book_id, text, page, tags } = req.body ?? {};
    if (!text?.trim()) return res.status(400).json({
        error: "Falta el texto de la cita."
    });
    const result = (await db.prepare("INSERT INTO quotes (book_id, text, page, tags) VALUES (?, ?, ?, ?)").run(book_id ?? null, text.trim(), page ?? null, tags ?? null));
    const created = (await db.prepare(`SELECT q.*, b.title AS book_title, b.author AS book_author
       FROM quotes q LEFT JOIN books b ON q.book_id = b.id WHERE q.id = ?`).get(result.lastInsertRowid));
    return res.status(201).json(created);
});
quotesRouter.put("/:id", async (req, res)=>{
    const existing = (await db.prepare("SELECT * FROM quotes WHERE id = ?").get(req.params.id));
    if (!existing) return res.status(404).json({
        error: "Cita no encontrada."
    });
    const { book_id, text, page, tags } = req.body ?? {};
    (await db.prepare("UPDATE quotes SET book_id = ?, text = ?, page = ?, tags = ? WHERE id = ?").run(book_id ?? existing.book_id, text ?? existing.text, page ?? existing.page, tags ?? existing.tags, req.params.id));
    const updated = (await db.prepare(`SELECT q.*, b.title AS book_title, b.author AS book_author
       FROM quotes q LEFT JOIN books b ON q.book_id = b.id WHERE q.id = ?`).get(req.params.id));
    return res.json(updated);
});
quotesRouter.delete("/:id", async (req, res)=>{
    const r = (await db.prepare("DELETE FROM quotes WHERE id = ?").run(req.params.id));
    if (r.changes === 0) return res.status(404).json({
        error: "No encontrada."
    });
    return res.json({
        ok: true
    });
});
quotesRouter.post("/:id/to-video", async (req, res)=>{
    const quote = (await db.prepare(`SELECT q.*, b.author AS book_author FROM quotes q
       LEFT JOIN books b ON q.book_id = b.id WHERE q.id = ?`).get(req.params.id));
    if (!quote) return res.status(404).json({
        error: "Cita no encontrada."
    });
    try {
        const ideas = await quoteToVideo(quote.text, quote.book_author ?? undefined);
        return res.json({
            ideas
        });
    } catch (err) {
        return sendGrokError(res, err);
    }
});

return {quotesRouter}
})();

const {readingRouter}=(()=>{


const readingRouter = Router("/api/reading");
readingRouter.get("/stats", async (_req, res)=>{
    const row = (await db.prepare("SELECT COALESCE(SUM(minutes),0) totalMinutes, COUNT(*) totalSessions, COUNT(DISTINCT book_id) booksTouched FROM reading_sessions").get());
    const dates = (await db.prepare("SELECT DISTINCT date(created_at) d FROM reading_sessions ORDER BY d DESC").all()).map((r)=>r.d);
    const streak = computeStreak(dates);
    res.json({
        ...row,
        streak
    });
});
function computeStreak(datesDesc) {
    if (datesDesc.length === 0) return 0;
    const set = new Set(datesDesc);
    const fmt = (dt)=>dt.toISOString().slice(0, 10);
    const cursor = new Date();
    cursor.setUTCHours(0, 0, 0, 0);
    if (!set.has(fmt(cursor))) cursor.setUTCDate(cursor.getUTCDate() - 1);
    let streak = 0;
    while(set.has(fmt(cursor))){
        streak++;
        cursor.setUTCDate(cursor.getUTCDate() - 1);
    }
    return streak;
}
readingRouter.get("/heatmap", async (_req, res)=>{
    const rows = (await db.prepare("SELECT date(created_at) d, SUM(minutes) m FROM reading_sessions GROUP BY date(created_at)").all());
    res.json(rows);
});
readingRouter.get("/sessions", async (req, res)=>{
    const bookId = req.query.bookId ? Number(req.query.bookId) : null;
    const sql = "SELECT s.*, b.title AS book_title FROM reading_sessions s LEFT JOIN books b ON b.id = s.book_id" + (bookId ? " WHERE s.book_id = ?" : "") + " ORDER BY s.created_at DESC";
    const rows = bookId ? (await db.prepare(sql).all(bookId)) : (await db.prepare(sql).all());
    res.json(rows);
});
readingRouter.post("/sessions", async (req, res)=>{
    const { book_id, minutes, pages, note } = req.body ?? {};
    const m = Number(minutes);
    if (!Number.isFinite(m) || m < 0) return res.status(400).json({
        error: "Minutos inválidos."
    });
    const result = (await db.prepare("INSERT INTO reading_sessions (book_id, minutes, pages, note) VALUES (?, ?, ?, ?)").run(book_id ?? null, Math.round(m), pages ? Number(pages) : null, note?.trim() || null));
    const created = (await db.prepare("SELECT s.*, b.title AS book_title FROM reading_sessions s LEFT JOIN books b ON b.id = s.book_id WHERE s.id = ?").get(result.lastInsertRowid));
    return res.status(201).json(created);
});
readingRouter.delete("/sessions/:id", async (req, res)=>{
    const result = (await db.prepare("DELETE FROM reading_sessions WHERE id = ?").run(req.params.id));
    if (result.changes === 0) return res.status(404).json({
        error: "Sesión no encontrada."
    });
    return res.json({
        ok: true
    });
});
readingRouter.get("/highlights", async (req, res)=>{
    const bookId = req.query.bookId ? Number(req.query.bookId) : null;
    const sql = "SELECT h.*, b.title AS book_title FROM highlights h LEFT JOIN books b ON b.id = h.book_id" + (bookId ? " WHERE h.book_id = ?" : "") + " ORDER BY h.created_at DESC";
    const rows = bookId ? (await db.prepare(sql).all(bookId)) : (await db.prepare(sql).all());
    res.json(rows);
});
readingRouter.post("/highlights", async (req, res)=>{
    const { book_id, text, note, page } = req.body ?? {};
    if (!String(text ?? "").trim()) return res.status(400).json({
        error: "El subrayado no puede estar vacío."
    });
    const result = (await db.prepare("INSERT INTO highlights (book_id, text, note, page) VALUES (?, ?, ?, ?)").run(book_id ?? null, String(text).trim(), note?.trim() || null, page ? Number(page) : null));
    const created = (await db.prepare("SELECT h.*, b.title AS book_title FROM highlights h LEFT JOIN books b ON b.id = h.book_id WHERE h.id = ?").get(result.lastInsertRowid));
    return res.status(201).json(created);
});
readingRouter.delete("/highlights/:id", async (req, res)=>{
    const result = (await db.prepare("DELETE FROM highlights WHERE id = ?").run(req.params.id));
    if (result.changes === 0) return res.status(404).json({
        error: "Highlight no encontrado."
    });
    return res.json({
        ok: true
    });
});

return {readingRouter}
})();

const {resourcesRouter}=(()=>{


const resourcesRouter = Router("/api/resources");
resourcesRouter.get("/", async (_req, res)=>{
    const rows = (await db.prepare("SELECT * FROM resources ORDER BY created_at DESC").all());
    res.json(rows);
});
resourcesRouter.post("/", async (req, res)=>{
    const { type, title, url_or_path, description, tags, mood, thumbnail } = req.body ?? {};
    if (!String(type ?? "").trim() || !String(title ?? "").trim() || !String(url_or_path ?? "").trim()) {
        return res.status(400).json({
            error: "Faltan tipo, título o ubicación/URL."
        });
    }
    const result = (await db.prepare(`INSERT INTO resources (type, title, url_or_path, description, tags, mood, thumbnail)
       VALUES (?, ?, ?, ?, ?, ?, ?)`).run(String(type).trim(), String(title).trim(), String(url_or_path).trim(), description?.trim() || null, tags?.trim() || null, mood?.trim() || null, thumbnail?.trim() || null));
    const created = (await db.prepare("SELECT * FROM resources WHERE id = ?").get(result.lastInsertRowid));
    return res.status(201).json(created);
});
resourcesRouter.put("/:id", async (req, res)=>{
    const existing = (await db.prepare("SELECT * FROM resources WHERE id = ?").get(req.params.id));
    if (!existing) return res.status(404).json({
        error: "Recurso no encontrado."
    });
    const { type, title, url_or_path, description, tags, mood, thumbnail } = req.body ?? {};
    (await db.prepare(`UPDATE resources SET type = ?, title = ?, url_or_path = ?, description = ?, tags = ?, mood = ?, thumbnail = ?
     WHERE id = ?`).run(type ?? existing.type, title ?? existing.title, url_or_path ?? existing.url_or_path, description ?? existing.description, tags ?? existing.tags, mood ?? existing.mood, thumbnail ?? existing.thumbnail, req.params.id));
    const updated = (await db.prepare("SELECT * FROM resources WHERE id = ?").get(req.params.id));
    return res.json(updated);
});
resourcesRouter.delete("/:id", async (req, res)=>{
    const result = (await db.prepare("DELETE FROM resources WHERE id = ?").run(req.params.id));
    if (result.changes === 0) return res.status(404).json({
        error: "Recurso no encontrado."
    });
    return res.json({
        ok: true
    });
});

return {resourcesRouter}
})();

const {scriptsRouter}=(()=>{




const scriptsRouter = Router("/api/scripts");
function hydrate(row) {
    return {
        ...row,
        blocks: safeBlocks(row.blocks)
    };
}
function safeBlocks(raw) {
    try {
        const v = JSON.parse(raw ?? "[]");
        return Array.isArray(v) ? v : [];
    } catch  {
        return [];
    }
}
scriptsRouter.get("/", async (_req, res)=>{
    const rows = (await db.prepare("SELECT * FROM scripts ORDER BY COALESCE(updated_at, created_at) DESC").all());
    res.json(rows.map(hydrate));
});
scriptsRouter.post("/generate", async (req, res)=>{
    const { topic, bookRef, duration, tone } = req.body ?? {};
    if (!topic) return res.status(400).json({
        error: "Falta el tema."
    });
    try {
        const blocks = await generateScript({
            topic,
            bookRef,
            duration: duration ?? "60s",
            tone: tone ?? "didáctico"
        });
        return res.json({
            blocks
        });
    } catch (err) {
        return sendGrokError(res, err);
    }
});
scriptsRouter.post("/rewrite-block", async (req, res)=>{
    const { fullScript, blockIndex, instruction } = req.body ?? {};
    if (!Array.isArray(fullScript) || typeof blockIndex !== "number") {
        return res.status(400).json({
            error: "Faltan fullScript o blockIndex."
        });
    }
    try {
        const content = await rewriteBlock({
            fullScript,
            blockIndex,
            instruction
        });
        return res.json({
            content
        });
    } catch (err) {
        return sendGrokError(res, err);
    }
});
scriptsRouter.post("/transform", async (req, res)=>{
    const { blocks, mode } = req.body ?? {};
    if (!Array.isArray(blocks) || ![
        "viral",
        "deep",
        "shorter"
    ].includes(mode)) {
        return res.status(400).json({
            error: "Faltan blocks o mode válido."
        });
    }
    try {
        const result = await transformScript({
            blocks,
            mode
        });
        return res.json({
            blocks: result
        });
    } catch (err) {
        return sendGrokError(res, err);
    }
});
scriptsRouter.get("/:id", async (req, res)=>{
    const row = (await db.prepare("SELECT * FROM scripts WHERE id = ?").get(req.params.id));
    if (!row) return res.status(404).json({
        error: "Guion no encontrado."
    });
    const versions = (await db.prepare("SELECT id, blocks, created_at FROM script_versions WHERE script_id = ? ORDER BY created_at DESC").all(req.params.id));
    return res.json({
        ...hydrate(row),
        versions: versions.map((v)=>({
                ...v,
                blocks: safeBlocks(v.blocks)
            }))
    });
});
scriptsRouter.post("/", async (req, res)=>{
    const { title, topic, book_ref, duration, tone, blocks } = req.body ?? {};
    if (!title) return res.status(400).json({
        error: "Falta el título."
    });
    const result = (await db.prepare(`INSERT INTO scripts (title, topic, book_ref, duration, tone, blocks, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`).run(title, topic ?? null, book_ref ?? null, duration ?? null, tone ?? null, JSON.stringify(blocks ?? [])));
    const created = (await db.prepare("SELECT * FROM scripts WHERE id = ?").get(result.lastInsertRowid));
    return res.status(201).json(hydrate(created));
});
scriptsRouter.put("/:id", async (req, res)=>{
    const existing = (await db.prepare("SELECT * FROM scripts WHERE id = ?").get(req.params.id));
    if (!existing) return res.status(404).json({
        error: "Guion no encontrado."
    });
    (await db.prepare("INSERT INTO script_versions (script_id, blocks) VALUES (?, ?)").run(existing.id, existing.blocks));
    const { title, topic, book_ref, duration, tone, blocks } = req.body ?? {};
    (await db.prepare(`UPDATE scripts SET
       title = ?, topic = ?, book_ref = ?, duration = ?, tone = ?, blocks = ?,
       updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`).run(title ?? existing.title, topic ?? existing.topic, book_ref ?? existing.book_ref, duration ?? existing.duration, tone ?? existing.tone, blocks ? JSON.stringify(blocks) : existing.blocks, req.params.id));
    const updated = (await db.prepare("SELECT * FROM scripts WHERE id = ?").get(req.params.id));
    return res.json(hydrate(updated));
});
scriptsRouter.delete("/:id", async (req, res)=>{
    const result = (await db.prepare("DELETE FROM scripts WHERE id = ?").run(req.params.id));
    if (result.changes === 0) return res.status(404).json({
        error: "No encontrado."
    });
    return res.json({
        ok: true
    });
});

return {scriptsRouter}
})();

const {searchRouter}=(()=>{


const searchRouter = Router("/api/search");
searchRouter.get("/", async (req, res)=>{
    const q = String(req.query.q ?? "").trim();
    if (!q) return res.json([]);
    const like = `%${q}%`;
    const results = [];
    for (const b of (await db.prepare("SELECT id, title, author FROM books WHERE title LIKE ? OR author LIKE ? OR themes LIKE ? LIMIT 5").all(like, like, like))){
        results.push({
            type: "libro",
            id: b.id,
            title: b.title,
            subtitle: b.author,
            to: "/libros"
        });
    }
    for (const c of (await db.prepare("SELECT id, text FROM quotes WHERE text LIKE ? OR tags LIKE ? LIMIT 5").all(like, like))){
        results.push({
            type: "cita",
            id: c.id,
            title: c.text.slice(0, 80) + (c.text.length > 80 ? "…" : ""),
            to: "/citas"
        });
    }
    for (const w of (await db.prepare("SELECT id, word, status FROM words WHERE word LIKE ? LIMIT 5").all(like))){
        results.push({
            type: "palabra",
            id: w.id,
            title: w.word,
            subtitle: w.status,
            to: "/palabras"
        });
    }
    for (const i of (await db.prepare("SELECT id, topic FROM ideas WHERE topic LIKE ? LIMIT 5").all(like))){
        results.push({
            type: "idea",
            id: i.id,
            title: i.topic,
            to: "/ideas"
        });
    }
    for (const s of (await db.prepare("SELECT id, title, topic FROM scripts WHERE title LIKE ? OR topic LIKE ? LIMIT 5").all(like, like))){
        results.push({
            type: "guion",
            id: s.id,
            title: s.title,
            subtitle: s.topic ?? undefined,
            to: "/crear"
        });
    }
    for (const w of (await db.prepare("SELECT id, title FROM writings WHERE title LIKE ? OR content LIKE ? LIMIT 5").all(like, like))){
        results.push({
            type: "escrito",
            id: w.id,
            title: w.title,
            to: `/escribir/${w.id}`
        });
    }
    for (const h of (await db.prepare("SELECT id, text, book_id FROM highlights WHERE text LIKE ? OR note LIKE ? LIMIT 5").all(like, like))){
        results.push({
            type: "highlight",
            id: h.id,
            title: h.text.slice(0, 80) + (h.text.length > 80 ? "…" : ""),
            to: h.book_id ? `/leer/${h.book_id}` : "/leer"
        });
    }
    for (const f of (await db.prepare("SELECT id, front, deck FROM flashcards WHERE front LIKE ? OR back LIKE ? LIMIT 5").all(like, like))){
        results.push({
            type: "flashcard",
            id: f.id,
            title: f.front,
            subtitle: f.deck,
            to: "/flashcards"
        });
    }
    for (const d of (await db.prepare("SELECT id, author_name FROM dialogues WHERE author_name LIKE ? LIMIT 5").all(like))){
        results.push({
            type: "dialogo",
            id: d.id,
            title: d.author_name,
            to: `/dialogos/${d.id}`
        });
    }
    for (const r of (await db.prepare("SELECT id, title, type FROM resources WHERE title LIKE ? OR tags LIKE ? OR mood LIKE ? LIMIT 5").all(like, like, like))){
        results.push({
            type: "recurso",
            id: r.id,
            title: r.title,
            subtitle: r.type,
            to: "/recursos"
        });
    }
    for (const n of (await db.prepare("SELECT id, title, category FROM notes WHERE title LIKE ? OR content LIKE ? LIMIT 5").all(like, like))){
        results.push({
            type: "nota",
            id: n.id,
            title: n.title,
            subtitle: n.category,
            to: "/banco"
        });
    }
    for (const d of (await db.prepare("SELECT id, title, author FROM wishlist WHERE title LIKE ? OR author LIKE ? LIMIT 5").all(like, like))){
        results.push({
            type: "deseo",
            id: d.id,
            title: d.title,
            subtitle: d.author,
            to: "/quiero-leer"
        });
    }
    for (const e of (await db.prepare("SELECT id, title, year FROM timeline_events WHERE title LIKE ? OR description LIKE ? LIMIT 5").all(like, like))){
        results.push({
            type: "evento",
            id: e.id,
            title: e.title,
            subtitle: String(e.year),
            to: "/timeline"
        });
    }
    return res.json(results);
});

return {searchRouter}
})();

const {seriesRouter}=(()=>{




const seriesRouter = Router("/api/series");
seriesRouter.get("/", async (_req, res)=>{
    const rows = (await db.prepare(`SELECT s.*, COUNT(e.id) AS episode_count
       FROM series s LEFT JOIN series_episodes e ON e.series_id = s.id
       GROUP BY s.id ORDER BY s.created_at DESC`).all());
    res.json(rows);
});
seriesRouter.post("/", async (req, res)=>{
    const { name, description, hashtag, template, frequency } = req.body ?? {};
    if (!name?.trim()) return res.status(400).json({
        error: "Falta el nombre."
    });
    const result = (await db.prepare(`INSERT INTO series (name, description, hashtag, template, frequency)
       VALUES (?, ?, ?, ?, ?)`).run(name.trim(), description ?? null, hashtag ?? null, template ?? null, frequency ?? null));
    const created = (await db.prepare("SELECT * FROM series WHERE id = ?").get(result.lastInsertRowid));
    return res.status(201).json(created);
});
seriesRouter.delete("/:id", async (req, res)=>{
    const r = (await db.prepare("DELETE FROM series WHERE id = ?").run(req.params.id));
    if (r.changes === 0) return res.status(404).json({
        error: "No encontrada."
    });
    return res.json({
        ok: true
    });
});
seriesRouter.get("/:id/episodes", async (req, res)=>{
    const eps = (await db.prepare("SELECT * FROM series_episodes WHERE series_id = ? ORDER BY episode_number DESC").all(req.params.id));
    res.json(eps);
});
seriesRouter.post("/:id/next", async (req, res)=>{
    const series = (await db.prepare("SELECT * FROM series WHERE id = ?").get(req.params.id));
    if (!series) return res.status(404).json({
        error: "Serie no encontrada."
    });
    const topic = String(req.body?.topic ?? "").trim();
    if (!topic) return res.status(400).json({
        error: "Falta el tema del episodio."
    });
    try {
        const ep = await generateEpisode({
            seriesName: series.name,
            description: series.description ?? undefined,
            template: series.template ?? undefined,
            topic
        });
        const row = (await db.prepare("SELECT COALESCE(MAX(episode_number), 0) + 1 AS n FROM series_episodes WHERE series_id = ?").get(series.id));
        const result = (await db.prepare(`INSERT INTO series_episodes (series_id, episode_number, title, script)
         VALUES (?, ?, ?, ?)`).run(series.id, row.n, ep.title, ep.script));
        const saved = (await db.prepare("SELECT * FROM series_episodes WHERE id = ?").get(result.lastInsertRowid));
        return res.status(201).json(saved);
    } catch (err) {
        return sendGrokError(res, err);
    }
});

return {seriesRouter}
})();

const {shuffleRouter}=(()=>{




const shuffleRouter = Router("/api/shuffle");
shuffleRouter.get("/", async (_req, res)=>{
    const book = (await db.prepare("SELECT id, title, author FROM books ORDER BY RANDOM() LIMIT 1").get()) ?? null;
    const quote = (await db.prepare(`SELECT q.id, q.text, b.title AS source
       FROM quotes q LEFT JOIN books b ON q.book_id = b.id
       ORDER BY RANDOM() LIMIT 1`).get()) ?? null;
    const word = (await db.prepare("SELECT id, word, etymology FROM words ORDER BY RANDOM() LIMIT 1").get()) ?? null;
    const idea = (await db.prepare("SELECT id, topic FROM ideas ORDER BY RANDOM() LIMIT 1").get()) ?? null;
    res.json({
        book,
        quote,
        word,
        idea
    });
});
shuffleRouter.post("/spark", async (req, res)=>{
    const { book, quote, word, idea } = req.body ?? {};
    const parts = [];
    if (book) parts.push(`el libro «${book.title}» de ${book.author}`);
    if (quote) parts.push(`la cita: «${quote.text}»`);
    if (word) parts.push(`la palabra «${word.word}»`);
    if (idea) parts.push(`la idea: «${idea.topic}»`);
    if (parts.length === 0) {
        return res.status(400).json({
            error: "No hay elementos para combinar. Baraja primero."
        });
    }
    const systemPrompt = CHANNEL_CONTEXT + " Tu don es conectar lo aparentemente inconexo en ideas sorprendentes y memorables.";
    const userPrompt = `Combina estos elementos al azar en UNA sola idea original para un video corto:
${parts.map((p)=>`- ${p}`).join("\n")}

Devuelve, en texto plano y breve:
GANCHO: una frase potente para los primeros 3 segundos.
HILO: 2-3 líneas que conecten los elementos de forma inesperada pero coherente.
No expliques tu proceso; entrega solo la idea.`;
    try {
        const spark = await grokText(systemPrompt, userPrompt);
        return res.json({
            spark
        });
    } catch (err) {
        return sendGrokError(res, err);
    }
});

return {shuffleRouter}
})();

const {studioRouter}=(()=>{



const studioRouter = Router("/api/studio");
studioRouter.post("/hooks", async (req, res)=>{
    const topic = String(req.body?.topic ?? "").trim();
    if (!topic) return res.status(400).json({
        error: "Falta el tema."
    });
    try {
        return res.json({
            hooks: await generateHooks(topic)
        });
    } catch (err) {
        return sendGrokError(res, err);
    }
});
studioRouter.post("/hooks/more", async (req, res)=>{
    const { hook, topic } = req.body ?? {};
    if (!hook) return res.status(400).json({
        error: "Falta el hook base."
    });
    try {
        return res.json({
            hooks: await moreLikeHook(hook, topic ?? "")
        });
    } catch (err) {
        return sendGrokError(res, err);
    }
});
studioRouter.post("/captions", async (req, res)=>{
    const script = String(req.body?.script ?? "").trim();
    if (!script) return res.status(400).json({
        error: "Pega el guion."
    });
    try {
        return res.json(await generateCaptions(script));
    } catch (err) {
        return sendGrokError(res, err);
    }
});
studioRouter.post("/repurpose", async (req, res)=>{
    const script = String(req.body?.script ?? "").trim();
    if (!script) return res.status(400).json({
        error: "Pega el guion."
    });
    try {
        return res.json(await repurpose(script));
    } catch (err) {
        return sendGrokError(res, err);
    }
});

return {studioRouter}
})();

const {tiktokRouter}=(()=>{




const tiktokRouter = Router("/api/tiktok");
tiktokRouter.get("/stats", (_req, res)=>{
    const overview = getAccountOverview();
    res.json({
        followers: overview.followers,
        totalViews: overview.totalViews,
        engagementRate: overview.engagementRate,
        followerSeries: overview.followerSeries,
        videos: getTopVideos(10)
    });
});
tiktokRouter.get("/analytics", (_req, res)=>{
    res.json({
        overview: getAccountOverview(),
        topVideos: getTopVideos(10),
        demographics: getAudienceDemographics(),
        postingTimes: getBestPostingTimes(),
        engagementByTopic: getEngagementByTopic()
    });
});
tiktokRouter.post("/analyze", async (_req, res)=>{
    try {
        const data = {
            overview: getAccountOverview(),
            topVideos: getTopVideos(10),
            engagementByTopic: getEngagementByTopic(),
            demographics: getAudienceDemographics()
        };
        const insights = await analyzePerformance(data);
        return res.json({
            insights
        });
    } catch (err) {
        return sendGrokError(res, err);
    }
});

return {tiktokRouter}
})();

const {timelineRouter}=(()=>{


const timelineRouter = Router("/api/timeline");
timelineRouter.get("/", async (_req, res)=>{
    const books = (await db.prepare("SELECT id, title, author, year, cover_url FROM books").all());
    const events = (await db.prepare("SELECT * FROM timeline_events").all());
    const bookEntries = books.filter((b)=>b.year != null).map((b)=>({
            kind: "libro",
            id: b.id,
            year: b.year,
            title: b.title,
            subtitle: b.author,
            cover: b.cover_url,
            isEvent: false
        }));
    const eventEntries = events.map((e)=>({
            kind: e.kind,
            id: e.id,
            year: e.year,
            title: e.title,
            subtitle: e.description,
            cover: null,
            isEvent: true
        }));
    const entries = [
        ...bookEntries,
        ...eventEntries
    ].sort((a, b)=>a.year - b.year);
    const undated = books.filter((b)=>b.year == null).map((b)=>({
            kind: "libro",
            id: b.id,
            title: b.title,
            subtitle: b.author,
            cover: b.cover_url
        }));
    res.json({
        entries,
        undated
    });
});
timelineRouter.post("/events", async (req, res)=>{
    const { year, title, description, kind } = req.body ?? {};
    const y = Number(year);
    if (!Number.isFinite(y) || !String(title ?? "").trim()) {
        return res.status(400).json({
            error: "Faltan año o título."
        });
    }
    const result = (await db.prepare("INSERT INTO timeline_events (year, title, description, kind) VALUES (?, ?, ?, ?)").run(y, String(title).trim(), description?.trim() || null, kind?.trim() || "evento"));
    const created = (await db.prepare("SELECT * FROM timeline_events WHERE id = ?").get(result.lastInsertRowid));
    return res.status(201).json(created);
});
timelineRouter.put("/events/:id", async (req, res)=>{
    const existing = (await db.prepare("SELECT * FROM timeline_events WHERE id = ?").get(req.params.id));
    if (!existing) return res.status(404).json({
        error: "Evento no encontrado."
    });
    const { year, title, description, kind } = req.body ?? {};
    (await db.prepare("UPDATE timeline_events SET year = ?, title = ?, description = ?, kind = ? WHERE id = ?").run(year != null ? Number(year) : existing.year, title ?? existing.title, description ?? existing.description, kind ?? existing.kind, req.params.id));
    const updated = (await db.prepare("SELECT * FROM timeline_events WHERE id = ?").get(req.params.id));
    return res.json(updated);
});
timelineRouter.delete("/events/:id", async (req, res)=>{
    const result = (await db.prepare("DELETE FROM timeline_events WHERE id = ?").run(req.params.id));
    if (result.changes === 0) return res.status(404).json({
        error: "Evento no encontrado."
    });
    return res.json({
        ok: true
    });
});

return {timelineRouter}
})();

const {wishlistRouter}=(()=>{



const wishlistRouter = Router("/api/wishlist");
wishlistRouter.get("/", async (_req, res)=>{
    const rows = (await db.prepare("SELECT * FROM wishlist ORDER BY priority DESC, created_at DESC").all());
    res.json(rows);
});
wishlistRouter.post("/", async (req, res)=>{
    const title = String(req.body?.title ?? "").trim();
    const author = String(req.body?.author ?? "").trim();
    if (!title || !author) {
        return res.status(400).json({
            error: "El título y el autor son obligatorios."
        });
    }
    const reason = req.body?.reason ? String(req.body.reason) : null;
    const source = req.body?.source ? String(req.body.source) : "manual";
    let coverUrl = req.body?.cover_url ?? null;
    if (!coverUrl) {
        try {
            const opts = await searchCovers(title, author, 1);
            coverUrl = opts[0]?.coverL ?? null;
        } catch  {
            coverUrl = null;
        }
    }
    const result = (await db.prepare("INSERT INTO wishlist (title, author, reason, cover_url, source) VALUES (?, ?, ?, ?, ?)").run(title, author, reason, coverUrl, source));
    const created = (await db.prepare("SELECT * FROM wishlist WHERE id = ?").get(result.lastInsertRowid));
    return res.status(201).json(created);
});
wishlistRouter.patch("/:id", async (req, res)=>{
    const existing = (await db.prepare("SELECT * FROM wishlist WHERE id = ?").get(req.params.id));
    if (!existing) return res.status(404).json({
        error: "No encontrado."
    });
    const { reason, priority } = req.body ?? {};
    (await db.prepare("UPDATE wishlist SET reason = ?, priority = ? WHERE id = ?").run(reason !== undefined ? reason : existing.reason, priority !== undefined ? Number(priority) : existing.priority, req.params.id));
    return res.json((await db.prepare("SELECT * FROM wishlist WHERE id = ?").get(req.params.id)));
});
wishlistRouter.post("/:id/move", async (req, res)=>{
    const dir = req.query.dir === "down" ? "down" : "up";
    const all = (await db.prepare("SELECT * FROM wishlist ORDER BY priority DESC, created_at DESC").all());
    const idx = all.findIndex((w)=>w.id === Number(req.params.id));
    if (idx === -1) return res.status(404).json({
        error: "No encontrado."
    });
    const swapWith = dir === "up" ? idx - 1 : idx + 1;
    if (swapWith < 0 || swapWith >= all.length) return res.json({
        ok: true
    });
    const a = all[idx];
    const b = all[swapWith];
    const pa = a.priority;
    const pb = b.priority === pa ? pa + (dir === "up" ? 1 : -1) : b.priority;
    const upd = db.prepare("UPDATE wishlist SET priority = ? WHERE id = ?");
    (await upd.run(pb, a.id));
    (await upd.run(pa, b.id));
    return res.json({
        ok: true
    });
});
wishlistRouter.post("/:id/promote", async (req, res)=>{
    const w = (await db.prepare("SELECT * FROM wishlist WHERE id = ?").get(req.params.id));
    if (!w) return res.status(404).json({
        error: "No encontrado."
    });
    const result = (await db.prepare("INSERT INTO books (title, author, cover_url, notes) VALUES (?, ?, ?, ?)").run(w.title, w.author, w.cover_url, w.reason));
    (await db.prepare("DELETE FROM wishlist WHERE id = ?").run(w.id));
    const book = (await db.prepare("SELECT * FROM books WHERE id = ?").get(result.lastInsertRowid));
    return res.status(201).json(book);
});
wishlistRouter.delete("/:id", async (req, res)=>{
    const result = (await db.prepare("DELETE FROM wishlist WHERE id = ?").run(req.params.id));
    if (result.changes === 0) return res.status(404).json({
        error: "No encontrado."
    });
    return res.json({
        ok: true
    });
});

return {wishlistRouter}
})();

const {wordsRouter}=(()=>{




const wordsRouter = Router("/api/words");
function hydrate(row) {
    return {
        ...row,
        video_ideas: safeArr(row.video_ideas)
    };
}
function safeArr(raw) {
    try {
        const v = JSON.parse(raw ?? "[]");
        return Array.isArray(v) ? v : [];
    } catch  {
        return [];
    }
}
wordsRouter.get("/", async (_req, res)=>{
    const rows = (await db.prepare("SELECT * FROM words ORDER BY created_at DESC").all());
    res.json(rows.map(hydrate));
});
wordsRouter.post("/analyze", async (req, res)=>{
    const word = String(req.body?.word ?? "").trim().toLowerCase();
    if (!word) return res.status(400).json({
        error: "Escribe una palabra."
    });
    try {
        const analysis = await analyzeWord(word);
        (await db.prepare(`INSERT INTO words (word, etymology, story, video_ideas)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(word) DO UPDATE SET
         etymology = excluded.etymology,
         story = excluded.story,
         video_ideas = excluded.video_ideas`).run(word, analysis.etymology, analysis.story, JSON.stringify(analysis.video_ideas ?? [])));
        const saved = (await db.prepare("SELECT * FROM words WHERE word = ?").get(word));
        return res.status(201).json(hydrate(saved));
    } catch (err) {
        return sendGrokError(res, err);
    }
});
wordsRouter.patch("/:id/status", async (req, res)=>{
    const status = String(req.body?.status ?? "");
    const valid = [
        "pendiente",
        "hecho",
        "descartada"
    ];
    if (!valid.includes(status)) {
        return res.status(400).json({
            error: `Estado inválido. Usa: ${valid.join(", ")}`
        });
    }
    const r = (await db.prepare("UPDATE words SET status = ? WHERE id = ?").run(status, req.params.id));
    if (r.changes === 0) return res.status(404).json({
        error: "No encontrada."
    });
    return res.json({
        ok: true,
        status
    });
});
wordsRouter.delete("/:id", async (req, res)=>{
    const r = (await db.prepare("DELETE FROM words WHERE id = ?").run(req.params.id));
    if (r.changes === 0) return res.status(404).json({
        error: "No encontrada."
    });
    return res.json({
        ok: true
    });
});

return {wordsRouter}
})();

const {writingsRouter}=(()=>{


const writingsRouter = Router("/api/writings");
writingsRouter.get("/", async (_req, res)=>{
    const rows = (await db.prepare(`SELECT id, title, substr(content, 1, 160) AS snippet, created_at, updated_at
       FROM writings ORDER BY COALESCE(updated_at, created_at) DESC`).all());
    res.json(rows);
});
writingsRouter.get("/:id", async (req, res)=>{
    const row = (await db.prepare("SELECT * FROM writings WHERE id = ?").get(req.params.id));
    if (!row) return res.status(404).json({
        error: "Texto no encontrado."
    });
    return res.json(row);
});
writingsRouter.post("/", async (req, res)=>{
    const title = String(req.body?.title ?? "").trim() || "Sin título";
    const content = String(req.body?.content ?? "");
    const result = (await db.prepare("INSERT INTO writings (title, content, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)").run(title, content));
    const created = (await db.prepare("SELECT * FROM writings WHERE id = ?").get(result.lastInsertRowid));
    return res.status(201).json(created);
});
writingsRouter.put("/:id", async (req, res)=>{
    const existing = (await db.prepare("SELECT * FROM writings WHERE id = ?").get(req.params.id));
    if (!existing) return res.status(404).json({
        error: "Texto no encontrado."
    });
    const { title, content } = req.body ?? {};
    (await db.prepare("UPDATE writings SET title = ?, content = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(title != null ? String(title).trim() || "Sin título" : existing.title, content != null ? String(content) : existing.content, req.params.id));
    const updated = (await db.prepare("SELECT * FROM writings WHERE id = ?").get(req.params.id));
    return res.json(updated);
});
writingsRouter.delete("/:id", async (req, res)=>{
    const result = (await db.prepare("DELETE FROM writings WHERE id = ?").run(req.params.id));
    if (result.changes === 0) return res.status(404).json({
        error: "Texto no encontrado."
    });
    return res.json({
        ok: true
    });
});

return {writingsRouter}
})();

const digest=x=>crypto.subtle.digest('SHA-256',new TextEncoder().encode(x))
const fail=(error,status)=>Response.json({error},{status})
async function serve(req,env){
  const url=new URL(req.url), path=url.pathname, method=req.method
  if(method==='OPTIONS')return new Response(null,{status:204})
  if(path==='/migration'&&method==='GET'&&env.ALLOW_IMPORT==='yes')return new Response(page,{headers:{'Content-Type':'text/html;charset=utf-8','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self' https://lector-tiktok-app-production.up.railway.app; frame-ancestors 'none'; form-action 'none'"}})
  if(path==='/api/health')return Response.json({status:'ok',configured:!!env.DB&&!!env.PLIEGO_PASSWORD})
  if(!env.DB||!(env.PLIEGO_PASSWORD?.length>=16))return fail('Configuración pendiente',503)
  if(!crypto.subtle.timingSafeEqual(await digest(req.headers.get('Authorization')||''),await digest('Bearer '+env.PLIEGO_PASSWORD)))return fail('Contraseña incorrecta',401)
  const DB=env.DB
  let body={}
  if(method!=='GET'&&method!=='HEAD'){
    try{body=JSON.parse((await req.text())||'{}')}catch{return fail('JSON inválido',400)}
  }
  if(method==='POST'&&['/migration/init','/migration/import','/migration/verify'].includes(path)){
    if(env.ALLOW_IMPORT!=='yes')return fail('Importación cerrada',403)
    if(path.endsWith('/init')){await initialize(DB); return Response.json({initialized:true})}
    if(body.app!=='pliego'||body.version!==2)return fail('Formato incompatible',400)
    if(path.endsWith('/import')){
      await importEmpty(DB,body.data)
      return Response.json({pendingVerification:true})
    }
    return Response.json({verified:await verify(DB,body.data)})
  }
  if(method==='GET'&&['/api/backup','/api/export-all'].includes(path))return Response.json(await backup(DB))
  if(!(await DB.prepare('SELECT verified FROM pliego_import WHERE id=1').first())?.verified)return fail('Verificación pendiente',503)
  if(path==='/api/access')return Response.json({ok:true})
  if(['/api/import-all','/api/restore'].includes(path))return fail('La restauración requiere una base vacía para conservar la anterior.',409)
  return context.run(DB,()=>dispatch(req,url,body))
}
return {
  async fetch(req,env){
    const allowed=env.APP_ORIGIN||'https://lector-tiktok-app-two.vercel.app'
    const origin=req.headers.get('Origin')
    if(origin&&origin!==allowed&&origin!==new URL(req.url).origin)return fail('Origen no permitido',403)
    let res
    try{res=await serve(req,env)}catch{res=fail('Operación interrumpida. Revisa la configuración y el formato de los datos.',500)}
    const headers=new Headers(res.headers)
    headers.set('Access-Control-Allow-Origin',allowed)
    headers.set('Access-Control-Allow-Methods','GET, POST, PATCH, PUT, DELETE, OPTIONS')
    headers.set('Access-Control-Allow-Headers','Content-Type, Authorization')
    headers.set('Cache-Control','no-store')
    return new Response(res.body,{status:res.status,headers})
  }
}.fetch(request,env)
}}