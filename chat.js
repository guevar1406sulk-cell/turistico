/* Yaku — asistente amigable de Iquitos Turístico.
   Responde preguntas generales y compara lugares (barato, costoso, recomendable, cerca).
   Usa Gemini vía /api/chat o /.netlify/functions/chat; si no hay servidor, usa los datos locales. */
(function () {
  "use strict";

  var ENDPOINTS = ["/api/chat", "/.netlify/functions/chat"];
  var state = { mensajes: [], ocupado: false, endpoint: null, abierto: false };
  var panel, boton, caja, entrada, enviarBtn, estadoEl;

  var SALUDO = "¡Hola! 👋 Bienvenido a Iquitos. Espero disfrute su estadía. Soy **Yaku**, su asistente. ¿Tiene alguna pregunta para empezar? 🌿";

  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function decodeEntities(s) {
    var ta = document.createElement("textarea");
    ta.innerHTML = String(s == null ? "" : s);
    return ta.value;
  }
  function urlSegura(u) {
    var raw = decodeEntities(u);
    if (!raw || /^\s*javascript:/i.test(raw)) return "";
    try {
      var url = new URL(raw, document.baseURI || location.href);
      var ok = url.protocol === "http:" || url.protocol === "https:" || url.protocol === "file:" || url.protocol === "oc-preview:";
      return ok ? esc(raw) : "";
    } catch (e) { return ""; }
  }
  function formato(texto) {
    var s = esc(texto);
    s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, function (all, label, url) {
      if (/^#mapa:/.test(url)) {
        return '<a href="#" data-mapa="' + esc(url.slice(6)) + '">' + label + "</a>";
      }
      var safe = urlSegura(url);
      return safe ? '<a href="' + safe + '" target="_blank" rel="noopener">' + label + "</a>" : label;
    });
    s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    return s.replace(/\n/g, "<br>");
  }
  function normaliza(s) {
    return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }
  function lugares() {
    var base = (window.BASE || []).slice();
    var extra = [];
    try {
      var raw = localStorage.getItem("iquitos_turistico_lugares_v1");
      var data = raw ? JSON.parse(raw) : [];
      if (Array.isArray(data)) extra = data;
    } catch (e) { extra = []; }
    return extra.concat(base);
  }
  function categoriaDe(q) {
    if (/hosped|hotel|hostal|aloj|posada|resort/.test(q)) return "hospedaje";
    if (/restaur|comida|ceviche|juane|restobar|cafeter|picanter/.test(q)) return "restaurantes";
    if (/mercado|supermer|mini market|tienda|abarrot/.test(q)) return "mercados";
    if (/recre|parque|piscina|diversion|familia|zoolog/.test(q)) return "recreativo";
    return "";
  }
  function precioDe(l) {
    var m = String(l.descripcion || "").match(/pen\s*(\d+)(?:\s*[-–a]\s*(\d+))?/i);
    return m ? parseInt(m[1], 10) : null;
  }
  function precioMax(l) {
    var m = String(l.descripcion || "").match(/pen\s*(\d+)(?:\s*[-–a]\s*(\d+))?/i);
    return m ? parseInt(m[2] || m[1], 10) : null;
  }
  function ratingDe(l) {
    var m = String(l.descripcion || "").match(/(\d[.,]\d)\s*\/\s*5/);
    return m ? parseFloat(m[1].replace(",", ".")) : null;
  }
  function opinionesDe(l) {
    var m = String(l.descripcion || "").match(/(\d+(?:[.,]\d+)?)\s*(mil)?\s*opiniones/i);
    if (!m) return 0;
    return parseFloat(m[1].replace(",", ".")) * (m[2] ? 1000 : 1);
  }
  function datosMapa(l) {
    var dir = String(l.direccion || "");
    return "#mapa:" + encodeURIComponent([
      String(l.nombre || "Lugar de Iquitos"),
      dir || "Iquitos, Perú",
      String(l.categoria || "todos")
    ].join("|"));
  }
  function ref(l, conRuta) {
    var texto = "[" + l.nombre + "](categoria.html#cat=" + l.categoria + ")";
    if (conRuta) texto += " · [🧭 Cómo llegar](" + datosMapa(l) + ")";
    return texto;
  }
  function listaParaServer() {
    return lugares().slice(0, 60).map(function (l) {
      return {
        nombre: String(l.nombre || "").slice(0, 90),
        categoria: String(l.categoria || ""),
        direccion: String(l.direccion || "").slice(0, 120),
        descripcion: String(l.descripcion || "").slice(0, 220)
      };
    });
  }

  function respuestaLocal(pregunta) {
    var q = normaliza(pregunta);
    var cat = categoriaDe(q);
    if (!cat) {
      var m = String(location.hash || "").match(/cat=([a-z]+)/i);
      if (m && /^(hospedaje|recreativo|restaurantes|mercados)$/i.test(m[1])) cat = m[1].toLowerCase();
    }
    var todos = lugares().filter(function (l) { return !cat || l.categoria === cat; });
    var etiqueta = cat ? ({ hospedaje: "hospedaje", restaurantes: "restaurante", mercados: "mercado", recreativo: "centro recreativo" })[cat] : "lugar";

    if (/mas barat|barato|econom|mas bajo/.test(q)) {
      var baratos = todos.filter(function (l) { return precioDe(l) != null; }).sort(function (a, b) { return precioDe(a) - precioDe(b); });
      if (!baratos.length) return "No tengo precios para " + etiqueta + ". Sí tengo en [Restaurantes](categoria.html#cat=restaurantes). ¿Quiere que veamos ahí? 🍽️";
      return "El " + etiqueta + " más barato es " + ref(baratos[0], true) + " — desde **PEN " + precioDe(baratos[0]) + "**.\nTambién: " +
        baratos.slice(1, 3).map(function (l) { return l.nombre + " (PEN " + precioDe(l) + ")"; }).join(", ") + ".";
    }
    if (/mas car|costos|costoso|mas alto|mas caro/.test(q)) {
      var caros = todos.filter(function (l) { return precioMax(l) != null; }).sort(function (a, b) { return precioMax(b) - precioMax(a); });
      if (!caros.length) return "No tengo precios para " + etiqueta + ". Sí tengo en [Restaurantes](categoria.html#cat=restaurantes).";
      return "El " + etiqueta + " más costoso es " + ref(caros[0], true) + " — hasta **PEN " + precioMax(caros[0]) + "**.\nTambién: " +
        caros.slice(1, 3).map(function (l) { return l.nombre + " (hasta PEN " + precioMax(l) + ")"; }).join(", ") + ".";
    }
    if (/recomend|mejor valorad|mejor opinion|mas recomendado|mejor calificad/.test(q)) {
      var valorados = todos.filter(function (l) { return ratingDe(l) != null; })
        .sort(function (a, b) { return ratingDe(b) - ratingDe(a) || opinionesDe(b) - opinionesDe(a); });
      if (!valorados.length) {
        var verificados = todos.filter(function (l) { return l.verificado; }).slice(0, 3);
        return "No tengo calificaciones en " + etiqueta + ", pero estos son verificados:\n" + verificados.map(function (l) { return "• " + ref(l, true); }).join("\n");
      }
      return "El " + etiqueta + " más recomendable es " + ref(valorados[0], true) + " — **" + ratingDe(valorados[0]).toFixed(1) + "/5**.\nTambién: " +
        valorados.slice(1, 3).map(function (l) { return l.nombre + " (" + ratingDe(l).toFixed(1) + "/5)"; }).join(", ") + ".";
    }
    if (/cerca|mas cercano|cercania|como llegar|donde queda|direccion/.test(q)) {
      var zona = normaliza(pregunta).replace(/[¿?.,!]/g, " ")
        .replace(/\b(cual|esta|el|la|los|las|mas|lugar|lugares|restaurante|restaurantes|hotel|hoteles|hospedaje|mercado|mercados|centro|recreativo|cerca|de|del|por|hay|que|busco|algo|uno|una|donde|segun|opiniones|estan|son|como|llegar|queda|direccion|tiene)\b/g, " ")
        .replace(/\s+/g, " ").trim();
      var terminos = zona.split(/\s+/).filter(function (p) { return p.length > 2; });
      var puntuados = todos.map(function (l) {
        var texto = normaliza((l.nombre || "") + " " + (l.direccion || "") + " " + (l.descripcion || ""));
        return { l: l, pts: terminos.reduce(function (n, t) { return n + (texto.indexOf(t) !== -1 ? 1 : 0); }, 0) };
      }).filter(function (x) { return x.pts > 0; }).sort(function (a, b) { return b.pts - a.pts; });
      if (!puntuados.length) return "¿Cerca de qué zona? Puede decir Belén, Plaza de Armas, Malecón Tarapacá o Av. La Marina. Con el botón **🧭 Cómo llegar** de cada tarjeta se abre Google Maps dentro de la página; ciérrelo con la X.";
      return "Cerca de «" + zona + "» están:\n" + puntuados.slice(0, 3).map(function (x) {
        return "• " + ref(x.l, true) + " — " + (x.l.direccion || "Iquitos");
      }).join("\n");
    }

    if (/\b(hola|buenas|buenos dias|buen dia|hey|hi|saludos)\b/.test(q))
      return "¡Hola de nuevo! 😊 Soy **Yaku**. Estoy aquí para ayudarle con lugares, precios, historia o su registro. ¿Qué le gustaría saber?";

    if (/registr|publicar|negocio|tienda|anunci|emprend|gratis|cuanto cuesta/.test(q))
      return "Si tiene un negocio, puede sumarlo gratis en [Registro de negocios](registro.html). Solo pide su nombre, email, nombre del lugar, categoría, dirección, descripción y foto (opcional). Al guardar, verá cómo queda y podrá abrirlo en su categoría. 🌿";

    if (/historia|fund|caucho|origen|pasado|misio/.test(q))
      return "Iquitos nació como misión jesuita en el siglo XVIII y creció con el auge del caucho. Puede leer más en [Historia y bienvenida](historia.html).";

    if (/hosped|hotel|hostal|dormir|aloj/.test(q))
      return "En [Hospedaje](categoria.html#cat=hospedaje) hay hoteles y hostales céntricos. Puede preguntarme cuál es el más barato o el más recomendable, y yo le paso el enlace de ruta. 🛏️";

    if (/comer|restaur|comida|juane|ceviche|gastronom/.test(q))
      return "En [Restaurantes](categoria.html#cat=restaurantes) hay desde restobars flotantes hasta picanterías. Pruebe: «¿cuál es el más recomendable?» 🍽️";

    if (/mercado|comprar|supermer|mini market|belen/.test(q))
      return "En [Mercados y mini market](categoria.html#cat=mercados) están desde Belén hasta los supermercados de la ciudad. 🛒";

    if (/selva|expedici|reserva|viaje|paseo|rio/.test(q))
      return "Para conocer la selva y los ríos, mire [Recomendaciones](historia.html#recomendaciones). 🧭";

    if (/recre|parque|piscina|familia|juego|diversion/.test(q))
      return "Los [centros recreativos](categoria.html#cat=recreativo) tienen parques, piscinas y espacios para la familia. 🎡";

    if (/categoria|lugares|que hay|que hacer|visitar/.test(q))
      return "Hay cuatro categorías: [Hospedaje](categoria.html#cat=hospedaje), [Recreativo](categoria.html#cat=recreativo), [Restaurantes](categoria.html#cat=restaurantes) y [Mercados](categoria.html#cat=mercados). ¿Cuál quiere explorar?";

    if (/gracias|genial|perfecto|excelente/.test(q)) return "¡Con gusto! 🌿 Si quiere saber más, pregunte por los precios, la historia o los lugares de Iquitos.";

    return "¡Buena pregunta! 😊 Puedo ayudarle a comparar lugares (el más barato, el más costoso, el más recomendable o cuál está más cerca), contarle la historia o explicar cómo registrar su negocio. ¿Por dónde empezamos?";
  }

  function crearInterfaz() {
    panel = document.createElement("div");
    panel.className = "ia-panel";
    panel.id = "ia-panel";
    panel.hidden = true;
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", "Yaku, asistente de Iquitos");
    panel.innerHTML =
      '<div class="ia-head">' +
        '<span class="ia-avatar" aria-hidden="true">💧</span>' +
        '<span class="ia-titulo"><b>Yaku · Asistente</b><small id="ia-estado">Guía de Iquitos · pregunte lo que quiera</small></span>' +
        '<button class="ia-cerrar" type="button" aria-label="Cerrar chat">×</button>' +
      '</div>' +
      '<div class="ia-mensajes" id="ia-mensajes" aria-live="polite"></div>' +
      '<div class="ia-chips">' +
        '<button type="button">¿Cuál es el más barato?</button>' +
        '<button type="button">¿Cuál es el más recomendable?</button>' +
        '<button type="button">¿Cuál está más cerca?</button>' +
        '<button type="button">Historia de Iquitos</button>' +
      '</div>' +
      '<form class="ia-form" id="ia-form">' +
        '<input id="ia-input" type="text" autocomplete="off" maxlength="500" placeholder="Pregunte lo que quiera..." aria-label="Escribe tu pregunta">' +
        '<button id="ia-enviar" type="submit" aria-label="Enviar">➤</button>' +
      '</form>';

    boton = document.createElement("button");
    boton.type = "button";
    boton.id = "ia-boton";
    boton.setAttribute("aria-label", "Abrir chat con Yaku");
    boton.title = "Yaku · Asistente";
    boton.textContent = "💬";

    document.body.appendChild(panel);
    document.body.appendChild(boton);

    caja = document.getElementById("ia-mensajes");
    entrada = document.getElementById("ia-input");
    enviarBtn = document.getElementById("ia-enviar");
    estadoEl = document.getElementById("ia-estado");

    panel.querySelector(".ia-cerrar").addEventListener("click", cerrar);
    boton.addEventListener("click", function () { state.abierto ? cerrar() : abrir(); });
    panel.querySelectorAll(".ia-chips button").forEach(function (b) {
      b.addEventListener("click", function () { enviar(b.textContent); });
    });
    panel.querySelector(".ia-form").addEventListener("submit", function (e) {
      e.preventDefault();
      enviar(entrada.value);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && state.abierto) cerrar();
    });
  }

  function abrir() {
    state.abierto = true;
    panel.hidden = false;
    boton.hidden = true;
    if (!caja.children.length) agregar("bot", SALUDO);
    setTimeout(function () { entrada.focus(); }, 40);
  }
  function cerrar() {
    state.abierto = false;
    panel.hidden = true;
    boton.hidden = false;
  }

  function agregar(rol, texto) {
    var div = document.createElement("div");
    div.className = "ia-msg " + (rol === "user" ? "user" : "bot");
    div.innerHTML = formato(texto);
    caja.appendChild(div);
    caja.scrollTop = caja.scrollHeight;
    state.mensajes.push({ role: rol === "user" ? "user" : "model", text: texto });
    if (state.mensajes.length > 12) state.mensajes.shift();
    return div;
  }
  function typing() {
    var div = document.createElement("div");
    div.className = "ia-msg bot";
    div.innerHTML = '<span class="ia-typing"><i></i><i></i><i></i></span>';
    caja.appendChild(div);
    caja.scrollTop = caja.scrollHeight;
    return div;
  }

  function llamarAPI(pregunta) {
    if (location.protocol === "file:" || location.protocol === "oc-preview:") {
      return Promise.reject(new Error("Sin servidor local"));
    }
    var historial = state.mensajes.slice(0, -1).slice(-8).map(function (m) {
      return { role: m.role === "model" ? "model" : "user", parts: [{ text: m.text }] };
    });
    var body = JSON.stringify({ pregunta: pregunta, historial: historial, lugares: listaParaServer() });
    var lista = state.endpoint ? [state.endpoint] : ENDPOINTS;
    var fallos = [];

    function intentar(i) {
      if (i >= lista.length) return Promise.reject(new Error(fallos.join(" | ") || "Sin servidor"));
      var control = new AbortController();
      var timer = setTimeout(function () { control.abort(); }, 15000);
      return fetch(lista[i], {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: body,
        signal: control.signal
      }).then(function (res) {
        clearTimeout(timer);
        if ((res.status === 404 || res.status === 405) && !state.endpoint) return intentar(i + 1);
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json().then(function (data) {
          var texto = String(data.respuesta || "").trim();
          if (!texto) throw new Error("Respuesta vacía");
          state.endpoint = lista[i];
          return texto;
        });
      }).catch(function (err) {
        clearTimeout(timer);
        fallos.push(String(err && err.message ? err.message : err));
        if (!state.endpoint && /404|405/.test(String(err && err.message))) return intentar(i + 1);
        throw err;
      });
    }
    return intentar(0);
  }

  function enviar(texto) {
    var pregunta = String(texto || "").trim();
    if (!pregunta || state.ocupado) return;
    if (!state.abierto) abrir();
    agregar("user", pregunta);
    entrada.value = "";
    state.ocupado = true;
    enviarBtn.disabled = true;
    var wait = typing();

    llamarAPI(pregunta).then(function (respuesta) {
      wait.remove();
      agregar("bot", respuesta);
      if (estadoEl) estadoEl.textContent = "Yaku con Gemini ✓";
    }).catch(function () {
      return Promise.resolve(respuestaLocal(pregunta)).then(function (respuesta) {
        wait.remove();
        agregar("bot", respuesta);
        if (estadoEl) estadoEl.textContent = "Yaku · modo local";
      });
    }).then(function () {
      state.ocupado = false;
      enviarBtn.disabled = false;
      entrada.focus();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", crearInterfaz);
  } else {
    crearInterfaz();
  }
})();
