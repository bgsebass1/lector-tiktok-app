import test from "node:test";
import assert from "node:assert/strict";

import {
  QUOTE_FORMATS,
  QUOTE_STYLES,
  computeQuoteLayout,
  getFormatDimensions,
  wrapQuoteParagraphs,
} from "../src/lib/quoteCard.ts";
import {
  buildQuoteDeepLink,
  canShareImageFile,
  canShareTextPayload,
  cleanQuoteText,
  formatShareQuoteText,
  isSecureShareContext,
  isShareAbortError,
} from "../src/lib/shareEngine.ts";
import {
  getActiveBodyLockCount,
  getRouteTitle,
  isPrimaryTabRoute,
  isReadingPositionRoute,
  lockBodyScroll,
  resolveParentRoute,
} from "../src/lib/navigationCore.ts";

test("Estilos y formatos de tarjeta: incluye los 4 estilos editoriales y resolución 1080×1920 / 1080×1350", () => {
  assert.deepEqual(
    QUOTE_STYLES.map((s) => s.id),
    ["clasico", "oscuro", "editorial", "minimalista"]
  );
  assert.deepEqual(getFormatDimensions("retrato"), { width: 1080, height: 1350 });
  assert.deepEqual(getFormatDimensions("historia"), { width: 1080, height: 1920 });
  assert.equal(QUOTE_FORMATS.length, 2);
});

test("Motor tipográfico: frases cortas usan tamaño protagonista y frases muy largas se adaptan sin recortar ninguna palabra", () => {
  const shortQuote = "Un libro debe ser el hacha que rompa el mar helado dentro de nosotros.";
  const longQuote = [
    "Muchos años después, frente al pelotón de fusilamiento, el coronel Aureliano Buendía había de recordar aquella tarde remota en que su padre lo llevó a conocer el hielo.",
    "Macondo era entonces una aldea de veinte casas de barro y cañabrava construidas a la orilla de un río de aguas diáfanas que se precipitaban por un lecho de piedras pulidas, blancas y enormes como huevos prehistóricos.",
    "El mundo era tan reciente, que muchas cosas carecían de nombre, y para mencionarlas había que señalarlas con el dedo.",
  ].join("\n\n");

  for (const style of QUOTE_STYLES) {
    for (const fmt of QUOTE_FORMATS) {
      const shortLayout = computeQuoteLayout({
        text: shortQuote,
        format: fmt.id,
        style: style.id,
        hasMetadata: true,
      });
      const longLayout = computeQuoteLayout({
        text: longQuote,
        format: fmt.id,
        style: style.id,
        hasMetadata: true,
      });

      assert.ok(
        shortLayout.fontSize > longLayout.fontSize,
        `El estilo ${style.id} (${fmt.id}) debe reducir el cuerpo tipográfico para citas largas`
      );
      assert.ok(longLayout.fontSize >= 18);
      assert.equal(longLayout.paragraphBreaksAfter.size, 2);

      // Verificamos que absolutamente todas las palabras de la cita larga estén presentes sin truncamiento ("...").
      const reconstructed = longLayout.lines.join(" ").replace(/\s+/g, " ").trim();
      const expected = longQuote.replace(/\s+/g, " ").trim();
      assert.equal(reconstructed, expected);
      assert.ok(!reconstructed.includes("…"));
    }
  }
});

test("Motor tipográfico: palabras extraordinariamente largas sin espacios se parten con guion sin desbordar el ancho", () => {
  const unbroken = "supercalifragilisticoespialidosoliterariocontemporaneoinconmensurablementeextenso";
  const maxWidth = 360;
  const measure = (str: string, size: number) => str.length * (size * 0.55);

  const { lines } = wrapQuoteParagraphs(unbroken, 36, maxWidth, measure);
  assert.ok(lines.length > 1);
  for (const line of lines) {
    assert.ok(
      measure(line, 36) <= maxWidth,
      `La línea "${line}" excedió el ancho máximo permitido`
    );
  }
  const rejoined = lines.map((l) => (l.endsWith("-") ? l.slice(0, -1) : l)).join("");
  assert.equal(rejoined, unbroken);
});

test("Formateo de frases y enlaces profundos: limpia comillas duplicadas y valida URLs HTTP/HTTPS", () => {
  assert.equal(cleanQuoteText("«Leer es resistir.»"), "Leer es resistir.");
  assert.equal(cleanQuoteText("“Leer es resistir.”"), "Leer es resistir.");

  const formatted = formatShareQuoteText({
    text: "“El sueño de la razón produce monstruos.”",
    author: "Francisco de Goya",
    bookTitle: "Los Caprichos",
    page: 43,
  });
  assert.equal(
    formatted,
    "«El sueño de la razón produce monstruos.»\n— Francisco de Goya, Los Caprichos, pág. 43"
  );

  // Enlace profundo a cita del banco
  assert.equal(
    buildQuoteDeepLink({ text: "Hola", quoteId: 27 }, "https://pliego.vercel.app"),
    "https://pliego.vercel.app/citas/27"
  );

  // Enlace profundo a subrayado dentro de un libro
  assert.equal(
    buildQuoteDeepLink(
      { text: "Subrayado", bookId: 5, highlightId: 19 },
      "https://pliego.vercel.app"
    ),
    "https://pliego.vercel.app/leer/5?subrayado=19"
  );

  // Protocolo no compartible o sin ruta válida devuelve null (no inventa enlaces rotos)
  assert.equal(
    buildQuoteDeepLink({ text: "Sin ruta" }, "https://pliego.vercel.app"),
    null
  );
  assert.equal(
    buildQuoteDeepLink({ text: "Archivo local", quoteId: 3 }, "file:///Users/test/index.html"),
    null
  );
});

test("Compatibilidad Web Share API: exige HTTPS/contexto seguro y navigator.canShare real para archivos en iOS/Safari", () => {
  const dummyFile = new File([new Uint8Array([137, 80, 78, 71])], "cita.png", {
    type: "image/png",
  });

  // 1. Contexto inseguro (HTTP no-localhost): deshabilitado
  assert.equal(
    isSecureShareContext({
      isSecureContext: false,
      navigator: { share: async () => {} } as unknown as Navigator,
    }),
    false
  );

  // 2. Navegador con navigator.share pero SIN navigator.canShare (Web Share Level 1):
  // NO debe asumir que puede compartir archivos PNG (corrige el bug `?? true` previo).
  const level1Window = {
    isSecureContext: true,
    navigator: {
      share: async () => {},
    } as unknown as Navigator,
  };
  assert.equal(canShareImageFile(dummyFile, level1Window), false);
  assert.equal(canShareTextPayload({ text: "Cita" }, level1Window), true);

  // 3. iOS Safari / PWA standalone con Web Share Level 2 completo:
  const iosLevel2Window = {
    isSecureContext: true,
    navigator: {
      share: async () => {},
      canShare: (data?: ShareData) => Boolean(data?.files && data.files.length === 1),
    } as unknown as Navigator,
  };
  assert.equal(canShareImageFile(dummyFile, iosLevel2Window), true);

  // 4. Detección honesta de cancelación de la hoja nativa de iOS vs fallos reales
  assert.equal(isShareAbortError({ name: "AbortError", message: "Share canceled" }), true);
  assert.equal(isShareAbortError({ name: "Error", message: "User cancelled" }), true);
  assert.equal(isShareAbortError({ name: "NotAllowedError", message: "Not allowed" }), false);
});

test("Navegación móvil y standalone: rutas padre deterministas y bloqueo de scroll sin fugas", () => {
  assert.equal(isPrimaryTabRoute("/"), true);
  assert.equal(isPrimaryTabRoute("/libros"), true);
  assert.equal(isPrimaryTabRoute("/crear"), true);
  assert.equal(isPrimaryTabRoute("/estudio"), true);
  assert.equal(isPrimaryTabRoute("/citas"), false);
  assert.equal(isPrimaryTabRoute("/citas/14"), false);

  assert.equal(resolveParentRoute("/leer/42"), "/leer");
  assert.equal(resolveParentRoute("/citas/14"), "/citas");
  assert.equal(resolveParentRoute("/settings/apariencia"), "/settings");
  assert.equal(resolveParentRoute("/dialogos/nuevo"), "/dialogos");
  assert.equal(resolveParentRoute("/flashcards/estudiar"), "/flashcards");
  assert.equal(resolveParentRoute("/flashcards"), "/estudio");
  assert.equal(resolveParentRoute("/wrapped"), "/");
  assert.equal(resolveParentRoute("/monje"), "/");

  assert.equal(getRouteTitle("/citas/14"), "Citas");
  assert.equal(getRouteTitle("/leer/9"), "Lectura");
  assert.equal(isReadingPositionRoute("/leer/9"), true);
  assert.equal(isReadingPositionRoute("/citas"), true);

  // Verificación de conteo de referencias en lockBodyScroll: nunca bloquea permanentemente el desplazamiento.
  const fakeBody = { style: { overflow: "auto", overscrollBehavior: "" } };
  const unlockDrawer = lockBodyScroll(fakeBody);
  assert.equal(fakeBody.style.overflow, "hidden");
  assert.equal(getActiveBodyLockCount(), 1);

  const unlockShareSheet = lockBodyScroll(fakeBody);
  assert.equal(getActiveBodyLockCount(), 2);

  unlockShareSheet();
  assert.equal(fakeBody.style.overflow, "hidden"); // sigue abierto el drawer
  assert.equal(getActiveBodyLockCount(), 1);

  // Llamar dos veces al mismo unlock es idempotente
  unlockShareSheet();
  assert.equal(getActiveBodyLockCount(), 1);

  unlockDrawer();
  assert.equal(getActiveBodyLockCount(), 0);
  assert.equal(fakeBody.style.overflow, "auto");
});
