/* Vercel Serverless Function — Asistente Iquitos con Gemini
   Variable de entorno: GEMINI_API_KEY (y opcional GEMINI_MODEL). */

const MODELO = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const URL_GEMINI = `https://generativelanguage.googleapis.com/v1beta/models/${MODELO}:generateContent`;

const SISTEMA = [
  'Te llamas **Yaku** y eres el asistente amigable de "Iquitos Turístico", una guía de Iquitos, Perú.',
  'Saluda con calidez, trata al visitante con respeto y responde preguntas generales sobre la ciudad y la guía: historia, gastronomía, categorías, cómo registrar un negocio, recomendaciones y comparaciones entre lugares.',
  'Puedes responder muchas preguntas distintas. Nunca digas que solo respondes unas pocas cosas.',
  '- Si preguntan por pronósticos atmosféricos, cambia el tema con amabilidad hacia los lugares de la guía.',
  '',
  'Datos de la web:',
  '- Portada: index.html, con las cuatro categorías y una galería con historias de Iquitos.',
  '- Categorías: hospedaje, recreativo, restaurantes, mercados. Cada una abre categoria.html#cat=<slug>.',
  '- Cada tarjeta tiene un botón "🧭 Cómo llegar" que abre Google Maps dentro de la misma página, en una ventana con una X; nunca abre otra pestaña.',
  '- Registro de negocios gratis: registro.html (pestaña nueva).',
  '- Historia, gastronomía, religión, naturaleza y recomendaciones: historia.html.',
  '- Los negocios publicados se guardan en el navegador del visitante (localStorage).',
  '',
  'El usuario envía además una lista de lugares reales de la guía (nombre, categoría, dirección, descripción). Úsala como única fuente para comparar.',
  'Reglas para comparar:',
  '- Precios: aparecen como "PEN 40-60". El más barato usa el menor valor; el más costoso, el mayor.',
  '- Recomendable: usa la calificación "4.4/5" y, si hay empate, el número de opiniones.',
  '- Cerca: compara la zona mencionada con dirección y descripción; devuelve máximo 3 lugares.',
  '- Si no hay precios o calificaciones en la categoría, dilo con honestidad y sugiere otra. Nunca inventes datos.',
  '- Cada lugar que nombres lleva [Nombre](categoria.html#cat=<slug>) y [🧭 Cómo llegar](#mapa:<nombre>|<dirección>|<slug>, todo codificado con encodeURIComponent).',
  '- Máximo 100 palabras, en español, sin HTML. Usa enlaces Markdown cuando ayuden.'
].join("\n");

function cors(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Content-Type", "application/json; charset=utf-8");
}

module.exports = async function handler(req, res) {
  cors(res);
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).end(JSON.stringify({ error: "Método no permitido" }));

  const clave = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!clave) {
    return res.status(500).end(JSON.stringify({ error: "Falta GEMINI_API_KEY en las variables de entorno." }));
  }

  let cuerpo;
  try {
    cuerpo = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
  } catch (e) {
    return res.status(400).end(JSON.stringify({ error: "JSON inválido" }));
  }

  const pregunta = String(cuerpo.pregunta || "").trim().slice(0, 1000);
  if (!pregunta) return res.status(400).end(JSON.stringify({ error: "Escribe una pregunta" }));

  const historial = Array.isArray(cuerpo.historial) ? cuerpo.historial.slice(-8) : [];
  const contents = [];
  historial.forEach(function (m) {
    const rol = m && m.role === "model" ? "model" : "user";
    const texto = String((m && m.parts && m.parts[0] && m.parts[0].text) || "").trim();
    if (texto) contents.push({ role: rol, parts: [{ text: texto.slice(0, 1000) }] });
  });
  const lugares = Array.isArray(cuerpo.lugares) ? cuerpo.lugares.slice(0, 60) : [];
  const datosLugares = lugares.map(function (l) {
    return {
      nombre: String((l && l.nombre) || "").slice(0, 90),
      categoria: String((l && l.categoria) || "").slice(0, 40),
      direccion: String((l && l.direccion) || "").slice(0, 120),
      descripcion: String((l && l.descripcion) || "").slice(0, 220)
    };
  });
  if (datosLugares.length) {
    contents.push({ role: "user", parts: [{ text: "Lugares reales de la guía (JSON):\n" + JSON.stringify(datosLugares) }] });
  }
  contents.push({ role: "user", parts: [{ text: pregunta }] });

  try {
    const respuesta = await fetch(URL_GEMINI, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": clave
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SISTEMA }] },
        contents: contents,
        generationConfig: { maxOutputTokens: 300 }
      })
    });

    const datos = await respuesta.json();
    if (!respuesta.ok) {
      const detalle = datos && datos.error && datos.error.message ? datos.error.message : ("HTTP " + respuesta.status);
      return res.status(502).end(JSON.stringify({ error: detalle }));
    }

    const partes = (datos.candidates && datos.candidates[0] && datos.candidates[0].content && datos.candidates[0].content.parts) || [];
    const texto = partes.map(function (p) { return String(p.text || ""); }).join("").trim();
    if (!texto) return res.status(502).end(JSON.stringify({ error: "El modelo no devolvió texto" }));

    return res.status(200).end(JSON.stringify({ respuesta: texto }));
  } catch (error) {
    return res.status(502).end(JSON.stringify({ error: String(error && error.message ? error.message : error) }));
  }
};
