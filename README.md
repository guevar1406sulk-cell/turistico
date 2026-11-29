# 🌿 Iquitos Turístico — Guía participativa

Una guía sencilla para descubrir Iquitos y dar a conocer negocios locales. Tiene páginas separadas por categoría, fotos reales y el asistente Yaku.

## Cómo verlo

1. Abre la carpeta del proyecto.
2. Haz doble clic en `index.html`.
3. Se abre en Chrome, Edge o Firefox.

No necesitas instalar nada para verlo. Las páginas son `index.html`, `categoria.html`, `registro.html` e `historia.html`, junto con `datos.js`, `chat.css`, `chat.js`, `mapa.css`, `mapa.js`, `tema.css` y la carpeta `assets`. Para el chat con IA real se agrega `api/chat.js` (Vercel) o `netlify/functions/chat.js` (Netlify).

## Qué incluye

- **Diseño responsive:** se ve bien en celular, tablet y computadora.
- **Paleta «Río Amazonas»:** blanco puro, verde profundo del río (`#0C5C66`), turquesa (`#12A3A3`), coral (`#E4573D`) y dorado (`#EDA62E`). Sin crema ni beige. Las fotos de los lugares se mantienen. Solo el encabezado de la portada usa `assets/iquitos-malecon-atardecer.jpg` con velo degradado oscuro y un desenfoque mínimo. En la galería de `historia.html`, la foto «La vida cotidiana de Iquitos junto al Amazonas» se reemplazó por `assets/selva-amazonica-aerea.jpg`. Las categorías mantienen `assets/hero-iquitos.jpg`. `historia.html` tiene su propia imagen (`assets/fondo-historia.jpg`) con el texto «Bienvenidos a Iquitos, la perla del Amazonas. Aquí encontrarás historia, cultura y vida amazónica.». La parte clara de contenido mantiene `assets/fondo-rio-suave.jpg` con velo blanco del 70%, sin cambios. En gastronomía, la imagen principal «Cultura gastronómica de Iquitos» usa `assets/juane-tradicional.jpg` y la tarjeta «Sabores de la selva» usa `assets/pescado-rio-parrilla.jpg`. En «Qué visitar en Iquitos», «Malecón Tarapacá» usa `assets/malecon-tarapaca-ciudad.jpg` y «Mercado de Belén» usa `assets/mercado-belen-nuevo.jpg` (antes había una cancha de fútbol y una foto genérica). En la galería «Así se ve Iquitos» se borró la cuarta tarjeta («Experiencia / Un destino para explorar y recordar»), por lo que ahora hay tres. «Religión y espiritualidad» usa `assets/religion-ayahuasca.webp` (el señor con ayahuasca) y «Naturaleza y biodiversidad» usa `assets/naturaleza-animalitos.jpg` (los animales), ambas aportadas por el usuario. El fondo de bienvenida no se cambió. Se eliminó el botón «Volver a la guía» del bloque «Iquitos te espera con los brazos abiertos»; queda el botón dorado del final. Las fotos nuevas son de iStock (IDs 2232421755, 1454581656, 2148646712 y 1547755915) y las aportadas por el usuario; su uso público requiere la licencia correspondiente.
- **Tema reversible:** todos los colores y el estilo de los cuadros están en `tema.css`. Para volver al diseño anterior basta con borrar la línea `<link rel="stylesheet" href="tema.css">` de las cuatro páginas (o el propio archivo).
- **Portada ordenada:** en `index.html` están las cuatro categorías, una galería y un mensaje de despedida. No aparece el directorio completo ni el formulario.
- **4 categorías:** hospedaje, recreativo, restaurantes y mercados. Al elegir una se abre una pestaña nueva con solo los lugares de esa categoría en `categoria.html`.
- **`categoria.html`:** buscador interno, contador y tarjetas con foto, «Cómo llegar», WhatsApp, correo y enlace al registro. Incluye flecha «←» fija para volver a la guía.
- **Mapa sin salir de la página:** al pulsar «Cómo llegar» se abre Google Maps dentro de una ventana sobre la categoría (`mapa.js` y `mapa.css`). Tiene **← Volver a la guía** y una **X** para cerrarla; no se abre pestaña nueva ni página intermedia. Si Google tarda, la misma ventana muestra un mapa de respaldo de la zona con botón para reintentar Google. Como opción opcional, «Abrir en Google Maps ↗» lleva a la app de Maps en otra pestaña; para regresar se usa la flecha ← del navegador o se cierra esa pestaña (la guía sigue abierta).
- **`datos.js`:** información compartida de los 34 lugares y textos en español e inglés. El idioma visible es el español; el navegador puede traducirlo si el visitante lo solicita.
- **Buscador de la portada:** escribe «hotel», «mercado», «piscina», etc. y abre la categoría correspondiente en pestaña nueva.
- **`registro.html`:** formulario en pestaña nueva con flecha «←» de regreso. Pide nombre, correo, nombre del negocio, categoría, dirección, descripción, contacto y foto (por enlace o subiendo el archivo). Al guardar, muestra una vista previa real de la publicación con enlace a su categoría.
- **`historia.html`:** página separada con bienvenida, línea de tiempo, gastronomía, religión, naturaleza y recomendaciones. Incluye flecha de regreso.
- **Botón esquinero «👋 Historia y bienvenida»:** lleva a `historia.html`.
- **Fotos locales:** las imágenes de lugares, galería y fondos están guardadas en `assets/`. Hay una foto distinta para cada lugar.
- **Registro local:** los negocios se guardan en `localStorage` con la clave `iquitos_turistico_lugares_v1`, en este dispositivo.
- **Yaku, asistente 💧:** está en todas las páginas. Saluda con «¡Hola! 👋 Bienvenido a Iquitos…», responde sin límite de preguntas y compara lugares por precio, recomendación o cercanía. Cada respuesta incluye enlaces a la categoría y al mapa dentro de la página. Usa Gemini cuando hay servidor y, si no, responde con los datos locales.
- **Mensaje final:** todas las páginas terminan con «🌿 Es un gusto tenerte aquí con nosotros».

## Asistente IA con Gemini

El botón **💬** aparece en todas las páginas. El frontend está en `chat.js` y `chat.css`; la clave se guarda solo en el servidor, nunca en el HTML.

### 1. Crear la clave

1. Entra a https://aistudio.google.com/apikey con tu cuenta de Google.
2. Crea una clave API y cópiala.
3. No la pegues en el chat ni en GitHub. Si se filtra, bórrala y crea otra.
4. Modelo por defecto: `gemini-3.5-flash-lite`. Puedes cambiarlo con la variable `GEMINI_MODEL`.

### 2. Publicar

- **Vercel:** importa el repositorio en https://vercel.com/new. El archivo `api/chat.js` se publica automáticamente. En *Settings → Environment Variables* agrega `GEMINI_API_KEY` con tu clave. La URL será `/api/chat`.
- **Netlify:** importa el repositorio en https://app.netlify.com/start. La función `netlify/functions/chat.js` se publica automáticamente. En *Site configuration → Environment variables* agrega `GEMINI_API_KEY`. La URL será `/.netlify/functions/chat`.

El frontend prueba ambas URLs automáticamente, así que el mismo `chat.js` sirve para Vercel y Netlify.

### 3. Probarlo

Abre la web publicada, pulsa **💬** y pregunta, por ejemplo: «¿cuál restaurante es más recomendable?», «cuéntame la historia» o «¿cuál está más cerca?». En el encabezado debe decir **«Yaku con Gemini ✓»**. Si dice **«Yaku · modo local»**, estás abriendo el HTML directamente o falta la clave/servidor; Yaku igual responde con los datos de la guía.

> En GitHub Pages no hay servidor, así que allí Yaku funciona en modo local. Para IA real usa Vercel o Netlify.

## Publicar en GitHub Pages

1. Entra a https://github.com y crea un repositorio público, por ejemplo `iquitos-turistico`.
2. Sube `index.html`, `categoria.html`, `registro.html`, `historia.html`, `datos.js`, `chat.css`, `chat.js`, `mapa.css`, `mapa.js`, `tema.css`, la carpeta `assets` y este README.
3. Ve a **Settings → Pages**.
4. Elige **Deploy from a branch** → rama `main` → carpeta `/ (root)` → **Save**.
5. En 1–2 minutos tendrás una URL como `https://TU-USUARIO.github.io/iquitos-turistico/`.

Si prefieres publicar desde Git con el repo ya configurado, usa `git push -u origin main` después de iniciar sesión en GitHub.
