/* Abre el mapa dentro de la misma página, en una ventana con X. */
(function () {
  "use strict";

  var modal, dialog, titulo, iframe, pie, botonCerrar, botonVolver, botonGoogle, enlaceExterno, ultimoFoco, temporizador;
  var datosActuales = null;
  var CENTRO = { lat: -3.749365, lon: -73.2444145 };

  function crear() {
    modal = document.createElement("div");
    modal.className = "mapa-modal";
    modal.id = "mapa-modal";
    modal.hidden = true;

    dialog = document.createElement("div");
    dialog.className = "mapa-dialog";
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-modal", "true");
    dialog.setAttribute("aria-label", "Mapa del lugar");
    dialog.innerHTML =
      '<div class="mapa-head">' +
        '<button class="mapa-volver" type="button" id="mapa-volver" aria-label="Volver a la guía">← Volver a la guía</button>' +
        '<h2 class="mapa-titulo" id="mapa-titulo">🧭 Cómo llegar</h2>' +
        '<button class="mapa-cerrar" type="button" id="mapa-cerrar" aria-label="Cerrar mapa" title="Cerrar mapa">×</button>' +
      '</div>' +
      '<iframe class="mapa-frame" id="mapa-frame" title="Mapa del lugar" referrerpolicy="no-referrer-when-downgrade"></iframe>' +
      '<div class="mapa-pie"><span id="mapa-estado">Abriendo Google Maps…</span>' +
        '<button class="mapa-retry" type="button" id="mapa-google" hidden>Reintentar Google</button>' +
        '<a class="mapa-retry" id="mapa-externo" href="#" target="_blank" rel="noopener">Abrir en Google Maps ↗</a>' +
        '<small class="mapa-ayuda">Mueve el mapa con el dedo o el ratón; + y − acercan. Si sales a Google Maps, regresa con la flecha ← de tu navegador.</small>' +
      '</div>';

    modal.appendChild(dialog);
    document.body.appendChild(modal);

    titulo = document.getElementById("mapa-titulo");
    iframe = document.getElementById("mapa-frame");
    pie = modal.querySelector(".mapa-pie");
    botonCerrar = document.getElementById("mapa-cerrar");
    botonVolver = document.getElementById("mapa-volver");
    botonGoogle = document.getElementById("mapa-google");
    enlaceExterno = document.getElementById("mapa-externo");

    botonCerrar.addEventListener("click", cerrar);
    botonVolver.addEventListener("click", cerrar);
    botonGoogle.addEventListener("click", function () { cargarGoogle(datosActuales, false); });
    modal.addEventListener("click", function (e) { if (e.target === modal) cerrar(); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !modal.hidden) cerrar();
    });
  }

  function interpretar(raw) {
    var s;
    try { s = decodeURIComponent(String(raw || "")); }
    catch (e) { s = String(raw || ""); }
    if (s.charAt(0) === "{") {
      try { return JSON.parse(s); }
      catch (e) { return { nombre: s }; }
    }
    var partes = s.split("|");
    return { nombre: partes[0] || "", direccion: partes[1] || "", categoria: partes[2] || "todos" };
  }

  function consultaDe(datos) {
    var nombre = String(datos.nombre || "Lugar de Iquitos");
    var direccion = String(datos.direccion || "Iquitos, Perú");
    return [nombre, direccion, /iquitos/i.test(direccion) ? "" : "Iquitos", "Perú"].filter(Boolean).join(", ");
  }

  function cargarGoogle(datos, programarRespaldo) {
    if (!datos || modal.hidden) return;
    clearTimeout(temporizador);
    document.getElementById("mapa-estado").textContent = "Google Maps · " + datos.nombre;
    botonGoogle.hidden = true;
    iframe.src = "https://www.google.com/maps?q=" + encodeURIComponent(consultaDe(datos)) + "&z=15&output=embed";
    if (programarRespaldo !== false) {
      temporizador = setTimeout(function () {
        if (!modal.hidden) cargarRespaldo(datos);
      }, 7000);
    }
  }

  function geocodificar(datos) {
    var calle = String(datos.direccion || "").split(",")[0].trim();
    if (!calle) return Promise.resolve(null);
    var url = "https://nominatim.openstreetmap.org/search?format=json&limit=1&street=" +
      encodeURIComponent(calle) + "&city=Iquitos&country=Peru";
    return fetch(url).then(function (r) { return r.json(); })
      .then(function (j) {
        return j && j[0] && j[0].lat && j[0].lon ? { lat: parseFloat(j[0].lat), lon: parseFloat(j[0].lon) } : null;
      })
      .catch(function () { return null; });
  }

  function cargarRespaldo(datos) {
    geocodificar(datos).then(function (p) {
      if (modal.hidden) return;
      var punto = p || CENTRO;
      var bbox = [
        (punto.lon - 0.014).toFixed(5), (punto.lat - 0.010).toFixed(5),
        (punto.lon + 0.014).toFixed(5), (punto.lat + 0.010).toFixed(5)
      ].join(",");
      iframe.src = "https://www.openstreetmap.org/export/embed.html?bbox=" + bbox +
        "&layer=mapnik&marker=" + punto.lat + "," + punto.lon;
      document.getElementById("mapa-estado").textContent = "Mapa de " + datos.nombre + " · Google Maps tardó en cargar";
      botonGoogle.hidden = false;
    });
  }

  function abrir(op) {
    var datos = op || {};
    datos.nombre = String(datos.nombre || "Lugar de Iquitos");
    datos.direccion = String(datos.direccion || "Iquitos, Perú");
    if (!modal) crear();
    ultimoFoco = document.activeElement;
    datosActuales = datos;
    titulo.textContent = "🧭 " + datos.nombre;
    enlaceExterno.href = "https://www.google.com/maps/dir/?api=1&destination=" +
      encodeURIComponent(consultaDe(datos)) + "&travelmode=driving";
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    cargarGoogle(datos, true);
    botonCerrar.focus();
  }

  function cerrar() {
    if (!modal || modal.hidden) return;
    clearTimeout(temporizador);
    modal.hidden = true;
    iframe.src = "about:blank";
    document.body.style.overflow = "";
    if (ultimoFoco && ultimoFoco.focus) ultimoFoco.focus();
  }

  window.abrirMapa = abrir;
  window.cerrarMapa = cerrar;

  document.addEventListener("click", function (e) {
    var el = e.target && e.target.closest ? e.target.closest("[data-mapa]") : null;
    if (!el) return;
    e.preventDefault();
    abrir(interpretar(el.getAttribute("data-mapa")));
  });
})();
