"use strict";
const $ = (id) => document.getElementById(id),
  root = $("main"),
  modal = $("dialog");
const modes = { N: "Nación", C: "CABA", P: "PBA" };
const names = {
  N1: "Presidencia",
  N3: "Diputados nacionales",
  N2: "Senado nacional",
  C4: "Jefatura de Gobierno",
  C6: "Legislatura",
  C10: "Juntas comunales",
  P4: "Gobernación",
  P10: "Concejales",
  P7: "Intendencias",
  P6: "Diputados provinciales",
  P5: "Senado provincial",
};
const sections = {
  observatorio: "Observatorio",
  encuestas: "Encuestas",
  poder: "Mapa del poder",
  dinamica: "Dinámica",
  precision: "Auditoría",
  inicio: "Atlas electoral",
  personas: "Precandidaturas",
  agenda: "Calendario",
  bancas: "Bancas y fórmulas",
  mesas: "Escrutinio",
  archivo: "Históricos",
  fuentes: "Fuentes",
};
const places = {
  N: "Argentina",
  C: "Ciudad de Buenos Aires",
  P: "Provincia de Buenos Aires",
};
let J = "N",
  page = "inicio",
  ticket = 0,
  map,
  shape,
  meta,
  barr,
  sec,
  people,
  ds,
  ref,
  groups,
  refGroups,
  summary,
  filtered,
  selected = "",
  runs = {},
  custom = {},
  imports = {},
  geos = {},
  tour = -1,
  stopTimer;
let state = {};
const cache = new Map(),
  link = (url, label) =>
    '<a rel="noopener noreferrer" target="_blank" href="' +
    clean(url) +
    '">' +
    clean(label) +
    " ↗</a>";
const options = (dict, val) =>
  Object.entries(dict)
    .map(
      ([k, v]) =>
        '<option value="' +
        clean(k) +
        '" ' +
        (String(k) === String(val) ? "selected" : "") +
        ">" +
        clean(v) +
        "</option>",
    )
    .join("");
function sel(id, title, d, v) {
  return (
    "<label>" +
    title +
    '<select id="' +
    id +
    '">' +
    options(d, v) +
    "</select></label>"
  );
}
const text = (id, title, value = "", type = "text") =>
  "<label>" +
  title +
  '<input id="' +
  id +
  '" type="' +
  type +
  '" value="' +
  clean(value) +
  '"></label>';
const codes = () =>
  Object.fromEntries(Object.entries(names).filter(([k]) => k[0] === J));
const list = (a) => Object.fromEntries(a.map((x, i) => [i, party(x, i)[0]]));
const date = (x) => x.split("-").reverse().join("/");
const subtitle = (tag, title, sub) =>
  '<div class="heading"><div class="eyebrow">' +
  tag +
  "</div><h1>" +
  title +
  "</h1><p>" +
  sub +
  "</p></div>";
const dot = (c) => '<i class="dot" style="background:' + c + '"></i>';
const msg = (m) => '<p class="notice">' + clean(m) + "</p>";
const go = (p) => {
  if (location.hash === "#" + p) render();
  else location.hash = p;
};
const palette = ["#d9eef2", "#9ecddf", "#5ba5cb", "#296a9e", "#123961"];
const diverge = ["#ac4837", "#df9176", "#f2e3c6", "#7db7d0", "#21638c"];
const schedules = {
  58: ["02-14", "General"],
  26: ["03-21", "General"],
  54: ["04-04", "General"],
  90: ["05-09", "General"],
  66: ["05-16", "General"],
  82: ["06-13", "General"],
  10: ["10-24", "Conjunta anunciada"],
};
const timing = (id) =>
  schedules[id]
    ? id === "10"
      ? 2
      : 0
    : ["62", "22", "50", "38", "18", "94"].includes(id)
      ? 1
      : id === "86"
        ? 3
        : 4;
const dates = [
    "Fecha separada",
    "Separada sin fecha cargada",
    "Conjunta anunciada",
    "Sin provincial prevista",
    "Sin definición relevada",
  ],
  dateColors = ["#247cac", "#96cde5", "#d99457", "#8a779b", "#d8dede"];
const media = [
  "https://noticiasargentinas.com/politica/misiones-anuncio-sus-elecciones-para-2027--como-queda-el-cronograma-electoral-de-las-provincias_a6b257ca6384cc2f57cce5347",
  "https://www.dataclave.com.ar/poder/ya-son-seis-las-provincias-que-adelantaron-sus-elecciones-de-2027-y-se-despegan-de-la-pelea-nacional_a6b26a4047f092d49510fbf31",
];
const sources = {
  21: "https://www.argentina.gob.ar/dine/resultados-electorales/elecciones-2021",
  19: "https://www.argentina.gob.ar/dine/resultados-electorales/elecciones-2019",
  23: "https://www.argentina.gob.ar/dine/resultados-electorales/elecciones-2023",
  25: "https://datos.mininterior.gob.ar/dataset/elecciones_legislativas_2025",
  C25: "https://data.buenosaires.gob.ar/dataset/elecciones-2025",
};
const origin = () =>
  link(
    sources[J === "C" && state.year == 25 ? "C25" : state.year],
    J === "C" && state.year == 25 ? "Buenos Aires Data" : "DINE",
  );
function reset() {
  state = {
    code: { P: "P4", N: "N1", C: "C4" }[J],
    year: "23",
    layer: J === "N" ? "prov" : "deps",
    area: "",
    mode: "win",
    idx: 0,
    base: 0,
    previous: "19",
  };
  selected = "";
}
async function load(k) {
  if (!cache.has(k)) {
    if (cache.size > 8) cache.delete(cache.keys().next().value);
    cache.set(
      k,
      fetch("data/" + k + ".bin")
        .then((r) => {
          if (!r.ok) throw Error("Datos no disponibles");
          return new Response(
            r.body.pipeThrough(new DecompressionStream("gzip")),
          ).json();
        })
        .catch((e) => {
          cache.delete(k);
          throw e;
        }),
    );
  }
  return cache.get(k);
}
function show(html) {
  modal.innerHTML =
    '<button class="x" aria-label="Cerrar" id="close">×</button>' + html;
  $("close").onclick = () => modal.close();
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
function download(name, rows) {
  let s = rows
    .map((a) =>
      a
        .map((x) =>
          String(x ?? "")
            .replace(/[;\r\n]/g, ",")
            .replace(/^[=+@-]/, "'$&"),
        )
        .join(";"),
    )
    .join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(["\uFEFF" + s], { type: "text/csv;charset=utf-8" }),
  );
  a.download = name + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}
function off() {
  try {
    return localStorage.getItem("guiaAE") === "off";
  } catch {
    return false;
  }
}
function hideGuide() {
  try {
    localStorage.setItem("guiaAE", "off");
  } catch {}
  $("hint")?.remove();
}
const steps = [
  ["Consultá el poder político", "En Mapa del poder vas a encontrar bloques, hemiciclos, autoridades territoriales, corrientes y vínculos documentados. Seleccioná bloques para sumar sus bancas.", "poder"],
  ["Seguí la actualidad", "La portada reúne el calendario, los hitos institucionales y los últimos sondeos. En Encuestas podés filtrar escenarios, comparar fichas y cargar tus propios estudios.", "encuestas"],
  [
    "Elegí una jurisdicción",
    "Usá Nación, CABA o PBA en la cabecera. Al cambiar, el atlas adapta los cargos y las divisiones territoriales.",
    "inicio",
  ],
  [
    "Leé el territorio",
    "Elegí cargo y año. Tocá una región o usá el selector para ver sus mesas. En Comparar podés elegir dos listas del mismo cargo y medir la variación en puntos porcentuales.",
    "inicio",
  ],
  [
    "Comprobá una postulación",
    "Filtrá por espacio o cargo y abrí una ficha. Revisá la fecha y el medio antes de interpretar una mención como anuncio.",
    "personas",
  ],
  [
    "Probá un escenario",
    "En Bancas y fórmulas podés ajustar votos y ver el reparto. En Escrutinio podés revisar las mesas de una elección anterior o importar un corte local.",
    "bancas",
  ],
];
function guide(i = 0) {
  tour = i;
  let [title, body, p] = steps[i];
  show(
    '<div class="eyebrow">Guía breve · ' +
      (i + 1) +
      " / " + steps.length + "</div><h2>" +
      title +
      "</h2><p>" +
      body +
      '</p><div class="flex"><button id="see">Explorar ahora</button><button id="next" class="primary">' +
      (i === steps.length - 1 ? "Finalizar" : "Siguiente →") +
      '</button></div><p><label class="inline"><input id="never" type="checkbox" ' +
      (off() ? "checked" : "") +
      "> No mostrar la invitación al entrar</label></p>",
  );
  $("never").onchange = (e) => {
    if (e.target.checked) hideGuide();
    else {
      try {
        localStorage.removeItem("guiaAE");
      } catch {}
    }
  };
  $("next").onclick = () =>
    i < steps.length - 1 ? guide(i + 1) : (hideGuide(), modal.close());
  $("see").onclick = () => {
    modal.close();
    go(p);
  };
}
$("guide").onclick = $("tutorial").onclick = () => guide();
function switchJ(j) {
  sample = null;
  J = j;
  reset();
  render();
}
function cleanup() {
  if (map) map.remove();
  map = null;
  shape = null;
}
function render() {
  clearInterval(stopTimer);
  stopTimer = null;
  cleanup();
  ticket++;
  if (modal.open) modal.close();
  page = Object.hasOwn(sections, location.hash.slice(1))
    ? location.hash.slice(1)
    : "observatorio";
  $("jur").innerHTML = Object.entries(modes)
    .map(
      ([k, v]) =>
        '<button data-j="' +
        k +
        '" aria-pressed="' +
        (J === k) +
        '">' +
        v +
        "</button>",
    )
    .join("");
  $("jur")
    .querySelectorAll("button")
    .forEach((b) => (b.onclick = () => switchJ(b.dataset.j)));
  $("nav").innerHTML = Object.entries(sections)
    .map(
      ([k, v]) =>
        "<a " +
        (page === k ? 'aria-current="page"' : "") +
        ' href="#' +
        k +
        '">' +
        v +
        "</a>",
    )
    .join("");
  document.title =
    sections[page] + " · " + modes[J] + " | Argentina Electoral 2027";
  const active = $("nav").querySelector("[aria-current]");
  if (
    active.offsetLeft < $("nav").scrollLeft ||
    active.offsetLeft + active.offsetWidth >
      $("nav").scrollLeft + $("nav").clientWidth
  )
    $("nav").scrollLeft = active.offsetLeft - 50;
  ({
    observatorio: observatory,
    encuestas: pollsPage,
    poder: powerPage,
    dinamica: dynamicsPage,
    precision: precisionPage,
    inicio: atlas,
    personas: directory,
    agenda: agenda,
    bancas: seats,
    mesas: count,
    archivo: archive,
    fuentes: method,
  })[page]();
}
const layers = () => ({
  ...(J === "N" ? { prov: "Provincias" } : {}),
  deps:
    J === "N"
      ? "Departamentos y equivalentes"
      : J === "C"
        ? "Comunas"
        : "Partidos",
  ...(J === "P" ? { sec: "Secciones electorales" } : {}),
  ...(J === "C" ? { barrios: "Barrios" } : {}),
  ...(J !== "P" ? { cgeo: "Circuitos de CABA" } : {}),
  ...(J !== "C" ? { pgeo: "Circuitos de PBA" } : {}),
  ...(J === "N"
    ? Object.fromEntries(
        Object.keys(meta)
          .filter((k) => k.length === 2 && !["02", "06"].includes(k))
          .sort((a, b) => meta[a].localeCompare(meta[b], "es"))
          .map((k) => ["cir" + k, "Circuitos · " + meta[k]]),
      )
    : {}),
  ...(geos[J] ? { local: "GeoJSON importado" } : {}),
});
const views = {
  win: "Lista ganadora",
  int: "Intensidad del voto",
  diff: "Comparar elecciones",
  part: "Participación",
  load: "Carga por mesas",
  pad: "Cobertura del padrón",
  gap: "Ventaja del primero",
  blank: "Voto en blanco",
  null: "Voto nulo",
};
const yearList = (c) =>
  ["N3", "N2", "C6"].includes(c)
    ? ["25", "23", "21", "19"]
    : ["P5", "P6"].includes(c)
      ? ["23", "21", "19"]
      : c === "P10"
        ? ["21"]
        : ["23", "19"];
const years = () => yearList(state.code);
const yr = (a) => Object.fromEntries(a.map((x) => [x, "20" + x]));
function atlas() {
  root.innerHTML =
    '<div class="hero"><div><div class="eyebrow">Observatorio independiente &nbsp; · &nbsp; Elecciones 2027</div><h1>El mapa del voto</h1><p>Explorá los resultados mesa por mesa y compará cómo votó cada territorio.</p><a href="#personas">Quiénes se perfilan para 2027 →</a></div><img alt="Grabado del Congreso de la Nación y la Casa Rosada" src="grabado.webp"></div>' +
    (!off()
      ? '<div class="hint" id="hint"><button id="start">¿Primera visita? <u>Hacé el recorrido breve</u></button><button id="dismiss" aria-label="Desactivar invitación">No volver a mostrar &nbsp; ×</button></div>'
      : "") +
    '<div id="board"></div>';
  if ($("start")) {
    $("start").onclick = () => guide();
    $("dismiss").onclick = hideGuide;
  }
  board();
}
let savedSelection = "",
  mapLayer = "",
  mapArea = "";
function board(live = false) {
  const sameLevel = map && mapLayer === state.layer && mapArea === state.area;
  const viewport = sameLevel ? [map.getCenter(), map.getZoom()] : null;
  const prior = sameLevel ? selected : savedSelection;
  savedSelection = "";
  cleanup();
  selected = "";
  let id = ++ticket;
  if (!years().includes(state.year)) state.year = years()[0];
  let alt = years().filter((y) => y !== state.year);
  if (["N2", "P6", "P5"].includes(state.code))
    alt = alt.filter(
      (y) => Math.abs(y - state.year) === (state.code === "N2" ? 6 : 4),
    );
  if (["cir82", "cir94"].includes(state.layer))
    alt = alt.filter((y) => y < 23 === state.year < 23);
  if (!alt.length && state.mode === "diff") state.mode = "win";
  if (!alt.includes(state.previous)) state.previous = alt[0];
  if ((live || !alt.length) && state.mode === "diff") state.mode = "load";
  const box = $("board");
  box.innerHTML =
    '<div class="tools">' +
    (live
      ? ""
      : sel("contest", "Cargo", codes(), state.code) +
        sel("year", "General", yr(years()), state.year)) +
    sel("level", "Territorio", layers(), state.layer) +
    sel(
      "mode",
      "Indicador",
      live || !alt.length
        ? Object.fromEntries(
            Object.entries(views).filter(([k]) => k !== "diff"),
          )
        : views,
      state.mode,
    ) +
    '</div><div id="extra"></div><div id="output"><p role="status">Preparando la cartografía…</p></div>';
  function again() {
    board(live);
  }
  if (!live) {
    $("contest").onchange = (e) => {
      state.code = e.target.value;
      state.year = years()[0];
      state.previous =
        state.code === "N2"
          ? "19"
          : state.code === "P5" || state.code === "P6"
            ? "19"
            : years()[1];
      state.idx = 0;
      again();
    };
    $("year").onchange = (e) => {
      state.year = e.target.value;
      state.idx = 0;
      again();
    };
  }
  $("level").onchange = (e) => {
    state.layer = e.target.value;
    state.area = "";
    again();
  };
  $("mode").onchange = (e) => {
    state.mode = e.target.value;
    again();
  };
  const { code, year, previous, layer, mode } = state;
  Promise.all([
    live ? runs[J].data : load(code + "-" + year),
    mode === "diff" ? load(code + "-" + previous) : null,
    layer === "local"
      ? geos[J]
      : load(
          layer.startsWith("cir")
            ? "c" + (live || +year >= 23 ? 25 : 21) + "-" + layer.slice(3)
            : layer === "sec"
              ? "deps"
              : layer,
        ),
  ])
    .then(([data, prev, geo]) => {
      if (ticket !== id) return;
      ds = data;
      ref = prev;
      if (state.idx >= ds[0].length) state.idx = 0;
      if (ref && state.base >= ref[0].length) state.base = 0;
      const a = layer.startsWith("cir")
        ? layer.slice(3)
        : layer === "pgeo"
          ? "06"
          : layer === "cgeo" || layer === "barrios"
            ? "02"
            : J === "P"
              ? "06"
              : J === "C"
                ? "02"
                : "";
      const areas = { all: "Todo el territorio" };
      const filter = (r) => !a || r[0].startsWith(a);
      if (
        (["deps", "pgeo", "cgeo"].includes(layer) &&
          J === "N" &&
          layer === "deps") ||
        ["cgeo", "pgeo"].includes(layer) ||
        layer.startsWith("cir")
      ) {
        let sub = layer === "deps" ? 2 : 5;
        for (let key of [
          ...new Set(ds[1].filter(filter).map((r) => r[0].slice(0, sub))),
        ].sort((a, b) =>
          meta[a].localeCompare(meta[b], "es", { numeric: true }),
        ))
          areas[key] = meta[key];
      }
      if (!Object.hasOwn(areas, state.area)) state.area = "all";
      $("extra").innerHTML =
        '<div class="tools mini">' +
        (Object.keys(areas).length > 1
          ? sel(
              "area",
              layer === "deps" ? "Distrito" : "Acercar a",
              areas,
              state.area,
            )
          : "") +
        (["diff", "int"].includes(mode)
          ? sel(
              "list",
              "Lista " + (live ? "" : "20" + year),
              list(ds[0]),
              state.idx,
            )
          : "") +
        (ref
          ? sel("prev", "Referencia", yr(alt), previous) +
            sel("base", "Lista 20" + previous, list(ref[0]), state.base)
          : "") +
        "</div>";
      for (let [key, k] of [
        ["list", "idx"],
        ["base", "base"],
        ["prev", "previous"],
        ["area", "area"],
      ])
        if ($(key))
          $(key).onchange = (e) => {
            state[k] = ["idx", "base"].includes(k)
              ? +e.target.value
              : e.target.value;
            again();
          };
      function include(r) {
        return (
          filter(r) && (state.area === "all" || r[0].startsWith(state.area))
        );
      }
      filtered = ds[1].filter(include);
      groups = aggregate(ds, filtered, layer);
      refGroups = prev ? aggregate(ref, ref[1].filter(include), layer) : null;
      summary = groups.get("");
      let features = geo.features.filter(
        (f) =>
          layer === "local" ||
          layer === "barrios" ||
          (f.properties.id.startsWith(a) &&
            (state.area === "all" ||
              f.properties.id.startsWith(
                state.area + (layer.endsWith("geo") ? "/" : ""),
              ))),
      );
      let keys = new Set(features.map((f) => shapeKey(f, layer)));
      let matched = [...groups.keys()].filter((k) => k && keys.has(k)).length;
      let all = groups.size - 1;
      $("output").innerHTML =
        '<div class="atlas"><section class="plate"><div class="platehead"><strong>' +
        views[mode] +
        '</strong><button id="fit">Centrar mapa</button></div><div id="map" aria-label="Mapa de ' +
        views[mode] +
        '"></div><div id="legend"></div></section><section id="side"></section></div><div class="footnote"><div>' +
        (live
          ? "Corte local · " + clean(runs[J].name)
          : "Escrutinio provisorio · " + origin() + " · Generales 20" + year) +
        " &nbsp; / &nbsp; " +
        matched +
        " de " +
        all +
        " unidades con datos vinculadas al mapa. " +
        (matched < all ? "Las restantes se incluyen en el total. " : "") +
        (layer.startsWith("cir")
          ? "Cartografía complementaria · corte " +
            (live || +year >= 23 ? "2025" : "2021") +
            " · límites parcialmente reconstruidos. "
          : "") +
        (layer === "barrios"
          ? "Agrupación aproximada por barrio de referencia del circuito. "
          : "") +
        (ref
          ? "Cambio en puntos porcentuales entre las listas elegidas. Verificá las alianzas y los límites de cada año. "
          : "") +
        '<a href="#fuentes">Método y límites</a></div><button id="csv">Descargar CSV ↓</button></div><div id="bottom"></div>';
      if (!filtered.length) {
        $("output").innerHTML = msg(
          "No hay registros para esa categoría y ese territorio. Probá otro nivel territorial.",
        );
        return;
      }
      $("csv").onclick = () =>
        download("atlas-" + J + "-" + code + "-" + (live ? "local" : year), [
          [
            "Unidad",
            "Nombre",
            "Mesas",
            "Con votos o cargadas",
            "Padrón",
            "Emitidos",
            "Blancos",
            "Nulos",
            "Otros",
            ...ds[0],
          ],
          ...[...groups]
            .filter(([k]) => k)
            .map(([k, v]) => [
              k,
              areaName(k),
              v.n,
              v.k,
              v.e,
              v.v,
              v.b,
              v.z,
              v.o,
              ...v.l,
            ]),
        ]);
      selected = groups.has(prior) ? prior : "";
      side(live);
      drawMap(features, live);
      mapLayer = state.layer;
      mapArea = state.area;
      const instance = map;
      if (viewport)
        requestAnimationFrame(() => {
          if (instance === map)
            map.setView(viewport[0], viewport[1], { animate: false });
        });
      if (!live) {
        homeExtras();
        if (layer !== "local") {
          const btn = document.createElement("button");
          btn.textContent = "Compartir vista";
          $("csv").before(btn);
          btn.onclick = async () => {
            const url = new URL(location.href);
            url.search = new URLSearchParams({
              j: J,
              ...state,
              selected,
            }).toString();
            url.hash = "inicio";
            try {
              await navigator.clipboard.writeText(url.href);
              btn.textContent = "Enlace copiado ✓";
            } catch {
              show(
                '<h2>Enlace a la vista</h2><input aria-label="Enlace" id="copyLink" readonly>',
              );
              $("copyLink").value = url.href;
              $("copyLink").select();
            }
          };
        }
      } else showEvolution(runs[J]);
    })
    .catch((e) => {
      if (ticket === id) {
        console.error(e);
        $("output").innerHTML =
          msg(
            "No se pudo abrir la capa. Revisá la conexión y usá un navegador actualizado.",
          ) + '<button id="retry">Reintentar</button>';
        $("retry").onclick = again;
      }
    });
}
function rowKey(r, layer) {
  let i = r[0] + "/" + r[1];
  return layer === "prov"
    ? r[0].slice(0, 2)
    : layer === "deps"
      ? r[0]
      : layer === "barrios"
        ? barr[i] || "sin barrio"
        : layer === "sec"
          ? String(sec[r[0]])
          : i;
}
function shapeKey(f, layer) {
  return layer === "sec"
    ? String(sec[f.properties.id])
    : String(f.properties.id);
}
function aggregate(data, rows, layer) {
  const all = totals(data[0].length),
    m = new Map([["", all]]);
  for (let r of rows) {
    let k = rowKey(r, layer);
    if (!m.has(k)) m.set(k, totals(data[0].length));
    add(m.get(k), r);
    add(all, r);
  }
  return m;
}
function areaName(k) {
  return !k
    ? state.area !== "all"
      ? meta[state.area]
      : state.layer.startsWith("cir")
        ? meta[state.layer.slice(3)]
        : state.layer === "pgeo"
          ? places.P
          : state.layer === "cgeo"
            ? places.C
            : places[J]
    : state.layer === "sec"
      ? "Sección " + k
      : k.includes("/")
        ? (meta[k.split("/")[0]] || k.split("/")[0]) +
          " · Circ. " +
          k.split("/")[1]
        : meta[k] || k;
}
const metric = (k) =>
  measure(groups.get(k), state.mode, state.idx, refGroups?.get(k), state.base);
function scale() {
  const m = state.mode;
  if (m === "win") {
    let keys = [
      ...new Set([...groups].filter(([k]) => k).map(([k]) => metric(k))),
    ]
      .filter((i) => i >= 0)
      .sort((a, b) => b - a)
      .reverse();
    return [
      (v) => (v === -2 ? "#687887" : v < 0 ? null : party(ds[0][v], v)[1]),
      keys
        .map((i) => [party(ds[0][i], i)[1], party(ds[0][i], i)[2]])
        .concat(
          [...groups.values()].some((t) => winner(t) === -2)
            ? [["#687887", "Empate"]]
            : [],
        ),
    ];
  }
  let breaks = {
    diff: [-10, -2, 2, 10],
    part: [50, 60, 70, 80],
    load: [50, 80, 95, 99],
    pad: [50, 80, 95, 99],
    blank: [1, 3, 5, 10],
    null: [0.5, 1, 2, 3],
    gap: [3, 7, 15, 25],
  }[m] || [10, 20, 30, 40];
  let colors = m === "diff" ? diverge : palette;
  return [
    (v) => colors[breaks.filter((x) => v >= x).length],
    colors.map((c, i) => [
      c,
      (i === 0
        ? "&lt; " + breaks[0]
        : i === 4
          ? "≥ " + breaks[3]
          : breaks[i - 1] + " a < " + breaks[i]) +
        (m === "diff" ? " pp" : " %"),
    ]),
  ];
}
function newMap(features, render, layer) {
  map = L.map("map", {
    zoomSnap: 0.1,
    scrollWheelZoom: false,
    attributionControl: false,
    preferCanvas: true,
    minZoom: 2,
    maxZoom: 18,
  });
  shape = L.geoJSON(features, {
    style: render,
    onEachFeature: (f, l) => layer(f, l),
  }).addTo(map);
  const fit = () => {
    map.invalidateSize({ pan: false });
    let bounds = shape.getBounds();
    if (!bounds.isValid()) return;
    if (bounds.getSouth() < -56 && bounds.getNorth() > -53)
      bounds = L.latLngBounds([
        [-55.45, bounds.getWest()],
        [bounds.getNorth(), -53.5],
      ]);
    map.fitBounds(bounds, {
      paddingTopLeft: [18, 54],
      paddingBottomRight: [18, 20],
      animate: false,
    });
  };
  $("fit").onclick = fit;
  fit();
  const target = map;
  requestAnimationFrame(() => {
    if (target === map) fit();
  });
  L.control.scale({ imperial: false, position: "bottomleft" }).addTo(map);
}
function drawMap(features, live) {
  let [color, legend] = scale();
  const key = (f) => shapeKey(f, state.layer);
  const style = (f) => {
    let k = key(f),
      v = metric(k);
    return {
      fillColor: (Number.isFinite(v) && color(v)) || "#d9dfe0",
      fillOpacity: 0.95,
      color: selected === k ? "#142c44" : "#fffefa",
      weight: selected === k ? 2.6 : state.layer === "prov" ? 1.4 : 0.65,
    };
  };
  newMap(features, style, (f, l) => {
    let k = key(f),
      v = metric(k),
      label =
        state.mode === "win"
          ? v === -2
            ? "Empate"
            : v >= 0
              ? party(ds[0][v], v)[0]
              : "Sin datos"
          : state.mode === "diff"
            ? pp(v)
            : pct(v);
    l.bindTooltip("<b>" + clean(areaName(k)) + "</b><br>" + clean(label), {
      sticky: true,
    });
    l.on("mouseover", () => l.setStyle({ weight: 2, color: "#152d49" }))
      .on("mouseout", () => l.setStyle(style(f)))
      .on("click", () => {
        if (groups.has(k)) pick(k);
      });
  });
  function pick(k) {
    selected = k;
    shape.setStyle(style);
    shape.eachLayer((l) => {
      if (key(l.feature) === k) l.bringToFront();
    });
    side(live);
    if (innerWidth < 760) $("side").scrollIntoView({ block: "nearest" });
  }
  map.pick = pick;
  if (state.layer === "prov" && state.mode === "win" && features.length > 10) {
    const leaders = new Map();
    for (const [k, v] of groups) {
      if (!k) continue;
      const w = winner(v);
      if (w >= 0) leaders.set(w, (leaders.get(w) || 0) + 1);
    }
    if (leaders.size && leaders.size < 7) {
      let key = L.control({ position: "bottomright" });
      key.onAdd = () => {
        let div = L.DomUtil.create("div", "badge");
        div.innerHTML =
          "<small>Distritos ganados</small>" +
          [...leaders]
            .sort((a, b) => b[1] - a[1])
            .map(
              ([i, n]) =>
                "<div>" +
                dot(party(ds[0][i], i)[1]) +
                clean(party(ds[0][i], i)[2]) +
                " <b>" +
                n +
                "</b></div>",
            )
            .join("");
        return div;
      };
      key.addTo(map);
    }
  }
  $("legend").innerHTML =
    legend
      .map(
        ([c, v]) =>
          "<span>" + dot(c) + clean(v).replace("&amp;lt;", "&lt;") + "</span>",
      )
      .join("") +
    "<span>" +
    dot("#d9dfe0") +
    "Sin dato</span>";
}
function bars(t, lists) {
  return rank(t)
    .map((i) => {
      const [label, color] = party(lists[i], i);
      return (
        '<div class="bar"><div class="spread"><strong>' +
        dot(color) +
        clean(label) +
        "</strong><b>" +
        pct(share(t, i)) +
        '</b></div><div class="spread"><div class="track"><div style="width:' +
        (share(t, i) || 0) +
        "%;background:" +
        color +
        '"></div></div><small>' +
        fmt(t.l[i]) +
        "</small></div></div>"
      );
    })
    .join("");
}
function stat(label, value) {
  return "<div><small>" + label + "</small><b>" + value + "</b></div>";
}
function side(live) {
  let t = groups.get(selected),
    v = metric(selected),
    prev = refGroups?.get(selected),
    choices = Array.from(groups.keys())
      .slice(1)
      .sort((a, b) =>
        areaName(a).localeCompare(areaName(b), "es", { numeric: true }),
      );
  let headline =
    state.mode === "win"
      ? v === -2
        ? "Empate"
        : v >= 0
          ? party(ds[0][v], v)[0]
          : "Sin votos afirmativos"
      : state.mode === "diff"
        ? pp(v)
        : pct(v);
  let breakdown = ref
    ? '<p class="note">' +
      clean(party(ds[0][state.idx])[0]) +
      " · 20" +
      state.year +
      " → " +
      pct(share(t, state.idx)) +
      "<br>" +
      clean(party(ref[0][state.base])[0]) +
      " · 20" +
      state.previous +
      " → " +
      pct(share(prev, state.base)) +
      "</p>"
    : "";
  $("side").innerHTML =
    '<div class="eyebrow">' +
    (live
      ? "Corte de " + names[runs[J].code]
      : names[state.code] + " · 20" + state.year) +
    '</div><select aria-label="Ver resultados del territorio" id="territory"><option value="">' +
    clean(areaName("")) +
    " · Total</option>" +
    choices
      .map(
        (k) =>
          "<option " +
          (k === selected ? "selected" : "") +
          ' value="' +
          clean(k) +
          '">' +
          clean(areaName(k)) +
          "</option>",
      )
      .join("") +
    '</select><div class="summary">' +
    views[state.mode] +
    " &nbsp; <strong>" +
    clean(headline) +
    "</strong></div>" +
    breakdown +
    '<div class="results">' +
    bars(t, ds[0]) +
    '</div><div class="stats">' +
    stat("Afirmativos", fmt(t.a)) +
    stat("Participación¹", pct(ratio(t.v, t.ek))) +
    stat(
      live ? "Mesas cargadas" : "Mesas con votos",
      fmt(t.k) + " / " + fmt(t.n),
    ) +
    stat("Padrón cubierto", pct(ratio(t.ek, t.e))) +
    "</div>" +
    "<details><summary>Ver composición del voto</summary><p>Emitidos " +
    fmt(t.v) +
    " · Blancos " +
    fmt(t.b) +
    " · Nulos " +
    fmt(t.z) +
    " · Otros " +
    fmt(t.o) +
    " · Electores en archivo " +
    fmt(t.e) +
    '</p></details><p class="note">¹ Emitidos sobre electores de las mesas ' +
    (live ? "cargadas." : "con votos.") +
    " Las listas se expresan sobre afirmativos.</p>" +
    '<div class="flex"><button class="primary" id="openTable">Ver mesas →</button><button id="toLab">Simular bancas</button></div>' +
    (live ? projection(t) : "");
  $("territory").onchange = (e) => map.pick(e.target.value);
  $("openTable").onclick = () =>
    tables(
      filtered.filter((r) => !selected || rowKey(r, state.layer) === selected),
      ds[0],
      areaName(selected),
    );
  if (selected && ["prov", "deps"].includes(state.layer)) {
    let k = selected.slice(0, 2),
      l =
        state.layer === "prov"
          ? "deps"
          : k === "02"
            ? "cgeo"
            : k === "06"
              ? "pgeo"
              : "cir" + k;
    let button = document.createElement("button");
    button.textContent =
      l === "deps" ? "Desagregar distrito ↓" : "Ver circuitos ↓";
    button.onclick = () => {
      state.layer = l;
      state.area = selected;
      board(live);
      $("board").scrollIntoView({ block: "start" });
    };
    $("toLab").parentNode.append(button);
  }
  $("toLab").onclick = () => {
    let rows = rank(t)
      .map((i) => ds[0][i] + ";" + t.l[i])
      .join("\n");
    sample = {
      rows,
      e: t.e,
      name:
        areaName(selected) +
        " · " +
        (live ? "corte local" : names[state.code] + " 20" + state.year),
      district:
        selected.length === 2
          ? selected
          : selected.length >= 5
            ? selected.slice(0, 2)
            : state.layer === "sec"
              ? selected
              : state.area,
      code: live ? runs[J].code : state.code,
    };
    go("bancas");
  };
}
function projection(t) {
  if (!t.ek || t.ek >= t.e)
    return msg(
      t.ek
        ? "El corte cubre el padrón del archivo."
        : "Aún no hay padrón cubierto para proyectar.",
    );
  return (
    "<details><summary>Extrapolar votos al padrón del archivo</summary><p>Escenario lineal. Mantiene la participación y las proporciones observadas en las mesas pendientes. Puede tener sesgo territorial. Carece de margen de confianza.</p>" +
    rank(t)
      .map(
        (i) =>
          "<p>" +
          clean(ds[0][i]) +
          " · " +
          fmt(Math.round((t.l[i] * t.e) / t.ek)) +
          "</p>",
      )
      .join("") +
    "</details>"
  );
}
function tables(rows, lists, title) {
  show(
    '<div class="eyebrow">Consulta por mesa</div><h2>' +
      clean(title) +
      '</h2><div class="tools">' +
      text("tableQ", "Mesa, localidad o circuito") +
      '<button id="down">CSV de mesas ↓</button></div><div id="found"></div>',
  );
  let q = 0,
    match = rows;
  function draw() {
    const a = match.slice(q, q + 15);
    $("found").innerHTML =
      '<p class="spread"><button id="back" ' +
      (!q ? "disabled" : "") +
      ">←</button> " +
      fmt(match.length) +
      " mesas · página " +
      (q / 15 + 1) +
      ' <button id="forward" ' +
      (q + 15 >= match.length ? "disabled" : "") +
      '>→</button></p><div class="scroll"><table><thead><tr><th>Mesa</th><th>Territorio y circuito</th><th>Electores</th><th>Emitidos</th></tr></thead><tbody>' +
      a
        .map((r, i) => {
          let t = totals(lists.length);
          add(t, r);
          return (
            '<tr><td><button data-i="' +
            i +
            '">' +
            clean(r[2]) +
            (r[7] ? " E" : "") +
            "</button></td><td>" +
            clean(meta[r[0]] + " · " + r[1]) +
            "</td><td>" +
            fmt(r[3]) +
            "</td><td>" +
            fmt(t.v) +
            "</td></tr>"
          );
        })
        .join("") +
      '</tbody></table></div><div class="note">Seleccioná el número para ver las listas. E indica mesa de electores extranjeros.</div>';
    $("back").onclick = () => {
      q -= 15;
      draw();
    };
    $("forward").onclick = () => {
      q += 15;
      draw();
    };
    $("found")
      .querySelectorAll("[data-i]")
      .forEach(
        (b) =>
          (b.onclick = () => {
            let r = a[b.dataset.i],
              t = totals(lists.length);
            add(t, r);
            $("found").innerHTML =
              '<p><button id="return">← Volver al listado</button></p><h3>Mesa ' +
              clean(r[2]) +
              " · " +
              clean(areaName(r[0] + "/" + r[1])) +
              "</h3>" +
              bars(t, lists) +
              "<p>Electores " +
              fmt(t.e) +
              " · Emitidos " +
              fmt(t.v) +
              " · Blancos " +
              t.b +
              " · Nulos " +
              t.z +
              " · Otros " +
              t.o +
              "</p>";
            $("return").onclick = draw;
          }),
      );
  }
  $("tableQ").oninput = (e) => {
    let s = norm(e.target.value);
    match = rows.filter(
      (r) =>
        !s || String(r[2]) === s || norm(meta[r[0]] + " " + r[1]).includes(s),
    );
    q = 0;
    draw();
  };
  $("down").onclick = () =>
    download("mesas-" + J, [
      [
        "Departamento",
        "Circuito",
        "Mesa",
        "Electores",
        "Blancos",
        "Nulos",
        "Otros",
        "Extranjera",
        ...lists,
      ],
      ...match,
    ]);
  draw();
}
function groupPeople() {
  let m = new Map();
  for (let x of people.registros.filter((x) => x.jurisdiccion === modes[J])) {
    let key = [x.persona, x.partido, x.cargo, x.distrito].join("|");
    if (!m.has(key)) m.set(key, []);
    m.get(key).push(x);
  }
  return [...m.values()]
    .map((a) => a.sort((x, y) => y.fecha.localeCompare(x.fecha)))
    .sort(
      (a, b) =>
        b[0].fecha.localeCompare(a[0].fecha) ||
        a[0].persona.localeCompare(b[0].persona),
    );
}
function avatar(p) {
  return p.foto
    ? '<img class="avatar" src="' +
        clean(p.foto) +
        '" alt="' +
        clean(p.persona) +
        '">'
    : '<span class="avatar">' +
        p.persona
          .split(" ")
          .map((w) => w[0])
          .join("") +
        "</span>";
}
function profile(g) {
  const x = g[0];
  show(
    '<div class="flex">' +
      avatar(x) +
      '<div><div class="eyebrow">' +
      x.jurisdiccion +
      " · " +
      x.cargo +
      "</div><h2>" +
      x.persona +
      "</h2>" +
      x.partido +
      " " +
      x.distrito +
      "</div></div><h3>Historia de la postulación</h3>" +
      g
        .map(
          (r) =>
            '<article class="entry"><b>' +
            date(r.fecha) +
            " · " +
            r.estado +
            "</b><p>" +
            r.nota +
            "</p>" +
            link(r.url, r.fuente) +
            "</article>",
        )
        .join("") +
      '<p class="note">Un anuncio público no implica oficialización electoral. Las agrupaciones corresponden al momento de la nota.</p>' +
      (x.archivo
        ? "<small>Retrato · " +
          link(x.archivo, x.atribucion_foto + " · Wikimedia Commons") +
          " · Formato web</small>"
        : ""),
  );
}
function cards(a) {
  return (
    '<div class="cards">' +
    a
      .map(
        ([x], i) =>
          '<button class="card" data-profile="' +
          i +
          '">' +
          avatar(x) +
          "<div><small>" +
          x.cargo +
          " " +
          x.distrito +
          "</small><h3>" +
          x.persona +
          "</h3>" +
          x.partido +
          '</div><div class="caption">' +
          x.estado +
          " <span>↗</span></div></button>",
      )
      .join("") +
    "</div>"
  );
}
function bindCards(a) {
  root
    .querySelectorAll("[data-profile]")
    .forEach((b) => (b.onclick = () => profile(a[b.dataset.profile])));
}
function homeExtras() {
  let a = groupPeople().slice(0, 3);
  $("bottom").innerHTML =
    '<div class="spread sub"><h2>Rumbo a 2027</h2><a href="#personas">Ver directorio →</a></div>' +
    cards(a);
  bindCards(a);
}
function directory() {
  let a = groupPeople(),
    vals = (k) =>
      Object.fromEntries([
        ["", "Todos"],
        ...[...new Set(a.map((g) => g[0][k]))].sort().map((v) => [v, v]),
      ]);
  root.innerHTML =
    subtitle(
      "Relevamiento de prensa · " + modes[J],
      "Precandidaturas",
      "Consultá declaraciones, respaldos y menciones con sus fuentes. En Nación se incluyen cargos provinciales del interior. Corte: 22/12/2026. Cobertura parcial.",
    ) +
    '<div class="tools">' +
    text("q", "Buscar persona o espacio") +
    sel("position", "Cargo", vals("cargo")) +
    sel("district", "Distrito", Object.fromEntries([["","Todos"],...Object.keys(vals("distrito")).filter(Boolean).map(k=>[k,k])])) +
    sel("party", "Espacio", vals("partido")) +
    sel("status", "Último estado", vals("estado")) +
    '<button id="clear">Limpiar</button></div><div id="dir"></div>';
  function draw() {
    let b = a.filter(
      ([x]) =>
        norm(x.persona + " " + x.partido + " " + x.distrito).includes(
          norm($("q").value),
        ) &&
        [
          ["position", "cargo"],
          ["district", "distrito"],
          ["party", "partido"],
          ["status", "estado"],
        ].every(([id, k]) => !$(id).value || $(id).value === x[k]),
    );
    $("dir").innerHTML =
      '<div class="spread sub"><strong>' +
      b.length +
      " fichas · " +
      b.flat().length +
      ' registros de prensa</strong><button id="peoplecsv">Exportar fuentes ↓</button></div>' +
      (b.length
        ? cards(b)
        : msg("No se encontraron coincidencias. Revisá los filtros.")) +
      '<p class="note">La fecha y las fuentes de cada registro están en la ficha. Se distingue una mención de una aspiración propia o un anuncio. Los nombres de espacios no anticipan alianzas oficiales.</p>';
    bindCards(b);
    $("peoplecsv").onclick = () =>
      download("prensa-" + J, [
        [
          "Nombre",
          "Espacio",
          "Cargo",
          "Distrito",
          "Estado",
          "Fecha",
          "Medio",
          "Enlace",
        ],
        ...b
          .flat()
          .map((x) => [
            x.persona,
            x.partido,
            x.cargo,
            x.distrito || x.jurisdiccion,
            x.estado,
            x.fecha,
            x.fuente,
            x.url,
          ]),
      ]);
  }
  root.querySelector(".tools").oninput = draw;
  $("clear").onclick = directory;
  draw();
}
async function agenda() {
  let id = ticket;
  root.innerHTML =
    subtitle(
      "Agenda federal · 22 de diciembre de 2026",
      "Calendario electoral",
      "El 24 de octubre es la fecha nacional de referencia por la regla del cuarto domingo. Las fechas locales se distinguen según el grado de confirmación.",
    ) +
    '<div class="atlas"><section class="plate"><div class="platehead"><strong>Desdoblamientos</strong><button id="fit">Centrar mapa</button></div><div id="map"></div><div id="legend">' +
    dates
      .map((x, i) => "<span>" + dot(dateColors[i]) + x + "</span>")
      .join("") +
    '</div></section><section id="side">' +
    sel(
      "ag",
      "Distrito",
      Object.fromEntries(Object.entries(meta).filter(([k]) => k.length === 2)),
      J === "P" ? "06" : J === "C" ? "02" : "58",
    ) +
    '<div id="detail"></div><h3>Fechas anunciadas</h3>' +
    Object.entries({
      ...schedules,
      paso: ["04-18", "Primarias de Santa Fe"],
      pais: ["10-24", "Generales nacionales"],
    })
      .sort((a, b) => a[1][0].localeCompare(b[1][0]))
      .map(
        ([k, [d, x]]) =>
          '<p class="event"><b>' +
          date("2027-" + d).slice(0, 5) +
          "</b> " +
          (meta[k] || x) +
          "</p>",
      )
      .join("") +
    '<button id="ics" class="primary">Guardar agenda .ics ↓</button></section></div><p>Relevamiento de anuncios en ' +
    link(media[0], "Noticias Argentinas") +
    " y " +
    link(media[1], "DataClave") +
    ". La fecha anunciada puede cambiar. Verificá la convocatoria local antes de planificar. " +
    link(
      "https://apnews.com/article/f02cb0699f0354a41672eb1f20ea9a9b",
      "Suspensión de las PASO nacionales en 2027 · AP",
    ) +
    ".</p>";
  function display() {
    let d = $("ag").value;
    $("detail").innerHTML =
      "<p>" +
      dot(dateColors[timing(d)]) +
      dates[timing(d)] +
      (schedules[d] ? " · " + date("2027-" + schedules[d][0]) : "") +
      "</p>" +
      ({
        18: "Corrientes renueva cargos legislativos provinciales.",
        94: "Ventana provincial informada entre mayo y junio.",
        "02": "La fecha de la elección porteña sigue abierta en este relevamiento.",
        "06": "La fecha bonaerense sigue abierta. No se presume simultaneidad ni suspensión de las primarias locales.",
      }[d] || "");
  }
  $("ag").onchange = display;
  display();
  $("ics").onclick = () => {
    let s = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Argentina Electoral//Agenda//ES",
      ...Object.entries({
        ...schedules,
        paso: ["04-18", "Primarias Santa Fe"],
        pais: ["10-24", "Generales nacionales"],
      }).flatMap(([k, [d, x]]) => [
        "BEGIN:VEVENT",
        "UID:ae27-" + k + "@jngopp.github.io",
        "DTSTAMP:20261222T120000Z",
        "DTSTART;VALUE=DATE:2027" + d.replace("-", ""),
        "SUMMARY:Elecciones · " + (meta[k] || x) + " (referencia)",
        "END:VEVENT",
      ]),
      "END:VCALENDAR",
      "",
    ];
    let a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([s.join("\r\n")], { type: "text/calendar" }),
    );
    a.download = "agenda-2027.ics";
    a.click();
  };
  let geo = await load("prov");
  if (id !== ticket) return;
  newMap(
    geo.features,
    (f) => ({
      color: "white",
      weight: 1.5,
      fillOpacity: 1,
      fillColor: dateColors[timing(f.properties.id)],
    }),
    (f, l) => {
      l.bindTooltip(f.properties.nombre);
      l.on("click", () => {
        $("ag").value = f.properties.id;
        display();
      });
    },
  );
}
let sample;
const magnitudes = {
  "02": 12,
  "06": 35,
  10: 2,
  14: 9,
  18: 4,
  22: 3,
  26: 3,
  30: 4,
  34: 3,
  38: 3,
  42: 2,
  46: 3,
  50: 5,
  54: 4,
  58: 2,
  62: 3,
  66: 4,
  70: 3,
  74: 2,
  78: 2,
  82: 10,
  86: 4,
  90: 5,
  94: 3,
};
const sen27 = ["10", "14", "18", "26", "42", "50", "82", "90"];
const pMag = {
  P6: { 1: 15, 4: 14, 5: 11, 7: 6 },
  P5: { 2: 5, 3: 9, 6: 6, 8: 3 },
};
function hemicycle(a, n) {
  let k = Math.max(1, Math.round(Math.sqrt(n / 4))),
    gap = 88 / k;
  let counts = Array.from({ length: k }, (_, i) => 74 + gap * (i + 0.5)),
    total = sum(counts),
    left = 0;
  let points = counts
    .flatMap((r, i) => {
      let start = Math.round((left * n) / total);
      left += r;
      let num = Math.round((left * n) / total) - start;
      return Array.from({ length: num }, (_, i) => ({
        r,
        ang: (Math.PI * (i + 0.5)) / num,
      }));
    })
    .sort((a, b) => a.ang - b.ang);
  const seats = a.flatMap((r, i) =>
    Array.from({ length: r.s }, () => [r.name, party(r.name, i)[1]]),
  );
  return (
    '<svg class="hemi" role="img" aria-label="Hemiciclo de ' +
    n +
    ' bancas" viewBox="0 0 352 185">' +
    points
      .map(
        ({ r, ang }, i) =>
          '<circle cx="' +
          (176 - r * Math.cos(ang)) +
          '" cy="' +
          (171 - r * Math.sin(ang)) +
          '" r="' +
          Math.min(12, gap * 0.4, (125 * k) / n) +
          '" fill="' +
          seats[i][1] +
          '"><title>' +
          clean(seats[i][0]) +
          "</title></circle>",
      )
      .join("") +
    '<text x="176" y="145" text-anchor="middle" font-size="30">' +
    n +
    '</text><text x="176" y="162" text-anchor="middle" font-size="12">BANCAS</text></svg>'
  );
}
function seats() {
  const config = {
    ...codes(),
    ...(J === "P" ? { P9: "Consejo escolar" } : {}),
    free: "Método libre",
  };
  root.innerHTML =
    subtitle(
      "Laboratorio · " + modes[J],
      "Bancas y fórmulas",
      "Probá un escenario por distrito. Las magnitudes de referencia siguen los mandatos en renovación y se pueden ajustar en el modo libre.",
    ) +
    '<div class="split"><section class="paper">' +
    sel(
      "preset",
      "Elección",
      config,
      (sample &&
      (["N1", "P4", "C4", "P7"].includes(sample.code) ||
        (sample.code === "N3" && !magnitudes[sample.district]) ||
        (sample.code === "N2" && !sen27.includes(sample.district)) ||
        (pMag[sample.code] && !pMag[sample.code][sample.district]))
        ? "free"
        : sample?.code) || { N: "N3", C: "C6", P: "P6" }[J],
    ) +
    '<div id="presets"></div><div class="tools">' +
    sel(
      "formula",
      "Método",
      {
        dh: "D’Hondt",
        pba: "Cociente bonaerense",
        sen: "Mayoría y minoría",
        hare: "Hare · restos mayores",
        exec: "Ejecutivo",
      },
      "dh",
    ) +
    text("seats", "Bancas", 30, "number") +
    '</div><div id="floor" class="tools">' +
    text("th", "Umbral (%)", 0, "number") +
    sel("den", "Base", { sum: "Afirmativos", roll: "Padrón" }) +
    text("roll", "Padrón", sample?.e || 120000, "number") +
    '</div><div id="how" class="note"></div><label>Una lista por línea · nombre;votos;continuidad opcional<textarea rows="6" id="votes">' +
    clean(
      sample?.rows ||
        "Lista A;38200\nLista B;32400\nLista C;17200\nLista D;8100\nLista E;4100",
    ) +
    '</textarea></label><p class="note">' +
    (sample
      ? "Datos de " +
        clean(sample.name) +
        ". Revisá que la selección cubra un único distrito completo."
      : "Ejemplo ficticio editable. La tercera columna suma bancas que conservan el mandato.") +
    '</p><div class="flex"><button class="primary" id="run">Calcular escenario</button><button id="fresh">Restablecer</button></div></section><section id="result" class="paper" aria-live="polite"></section></div>';
  const code = () => $("preset").value;
  function configUI() {
    let c = code(),
      ex = ["N1", "P4", "C4", "P7"].includes(c);
    let mag =
      c === "N3"
        ? magnitudes
        : c === "N2"
          ? Object.fromEntries(sen27.map((k) => [k, 3]))
          : pMag[c];
    $("presets").innerHTML = mag
      ? sel(
          "district",
          J === "P" ? "Sección" : "Distrito",
          Object.fromEntries(
            Object.entries(mag).map(([k, v]) => [
              k,
              (J === "P" ? "Sección " + k : meta[k]) + " · " + v + " bancas",
            ]),
          ),
          sample?.district,
        )
      : "";
    $("formula").value = ex
      ? "exec"
      : c === "N2"
        ? "sen"
        : c.startsWith("P")
          ? "pba"
          : "dh";
    $("formula").disabled = c !== "free";
    $("formula").querySelector("[value=exec]").disabled = c === "free";
    $("seats").value = mag
      ? mag[$("district").value]
      : c === "C10"
        ? 7
        : c === "C6"
          ? 30
          : ex
            ? 1
            : 7;
    $("seats").disabled = !["free", "P10", "P9"].includes(c);
    $("th").value = c === "N3" ? 3 : 0;
    $("den").value = c === "N3" ? "roll" : "sum";
    $("th").disabled = $("den").disabled = c !== "free";
    $("floor").hidden = ex || !["N3", "free"].includes(c);
    $("roll").disabled = $("den").value === "sum";
    $("how").textContent = ex
      ? {
          N1: "Primera vuelta con más de 45 % o desde 40 % y más de 10 puntos de ventaja.",
          C4: "Mayoría absoluta de votos afirmativos.",
        }[c] || "Gana la opción con mayor cantidad de votos."
      : c.startsWith("P")
        ? "Ley 5109, arts. 109 y 110. Solo acceden al reparto las listas que alcanzan el cociente. Para cuerpos locales ingresá la magnitud correspondiente."
        : c === "free"
          ? "Los parámetros del ejercicio son editables."
          : "El reparto se calcula para una sola circunscripción.";
    if (mag)
      $("district").onchange = () => {
        $("seats").value = mag[$("district").value];
        invalidate();
      };
  }
  function invalidate() {
    $("result").innerHTML = msg(
      "Presioná Calcular escenario para actualizar el resultado.",
    );
  }
  function run() {
    let out = $("result");
    try {
      let a = $("votes")
        .value.trim()
        .split(/\r?\n/)
        .map((line) => {
          let [name, v, s = "0", ...more] = line
            .split(";")
            .map((x) => x.trim());
          if (
            !name ||
            !/^\d+$/.test(v) ||
            !/^\d+$/.test(s) ||
            +s > 300 ||
            +v > 1e9 ||
            more.length
          )
            throw Error(
              "Ingresá un nombre y cantidades enteras positivas o cero por línea.",
            );
          return { name, v: +v, cont: +s };
        })
        .sort((a, b) => b.v - a.v);
      if (
        a.length > 200 ||
        new Set(a.map((r) => norm(r.name))).size !== a.length
      )
        throw Error("Revisá duplicados. Máximo de 200 listas.");
      let n = +$("seats").value,
        method = $("formula").value,
        total = sum(a.map((r) => r.v));
      if (!total) throw Error("Ingresá votos afirmativos.");
      if (method === "exec") {
        let x = a[0].v,
          y = a[1]?.v || 0,
          win =
            code() === "N1"
              ? 100 * x > 45 * total ||
                (100 * x >= 40 * total && 100 * (x - y) > 10 * total)
              : code() === "C4"
                ? 2 * x > total
                : x > y;
        out.innerHTML =
          '<div class="eyebrow">Escenario de elección directa</div><h2>' +
          (x === y
            ? "Empate en el primer puesto"
            : win
              ? "Gana " + clean(a[0].name)
              : "Se requiere segunda vuelta") +
          "</h2><p>Ventaja de " +
          dec(ratio(x - y, total)) +
          " puntos porcentuales.</p>" +
          bars(
            { l: a.map((r) => r.v), a: total },
            a.map((r) => r.name),
          );
        return;
      }
      if (method === "sen") n = 3;
      let res = allocate(
          a,
          n,
          method,
          +$("th").value,
          $("den").value === "roll" ? +$("roll").value : total,
        ),
        keep = sum(a.map((x) => x.cont)),
        table = res.map((r) => [r.name, r.v, r.s, r.cont, r.cont + r.s]);
      out.innerHTML =
        '<div class="eyebrow">Escenario · bancas en disputa</div>' +
        hemicycle(res, n) +
        '<div class="scroll"><table><thead><tr><th>Lista</th><th>Votos</th><th>Gana</th><th>Retiene¹</th><th>Total</th></tr></thead><tbody>' +
        table
          .map(
            ([name, v, s, k, t], i) =>
              "<tr><td>" +
              dot(party(name, i)[1]) +
              clean(name) +
              "</td><td>" +
              fmt(v) +
              "</td><td><b>" +
              s +
              "</b></td><td>" +
              k +
              "</td><td>" +
              t +
              "</td></tr>",
          )
          .join("") +
        '</tbody></table></div><p class="note">¹ Bancas que continúan según la carga manual. El hemiciclo muestra solo la renovación.</p><p>Mayoría absoluta de las ' +
        (n + keep) +
        " bancas incluidas · <b>" +
        (Math.floor((n + keep) / 2) + 1) +
        '</b></p><button id="saveLab">Exportar reparto ↓</button>';
      $("saveLab").onclick = () =>
        download("bancas", [
          ["Lista", "Votos", "Adjudicadas", "Continuidad", "Total"],
          ...table,
        ]);
    } catch (e) {
      out.innerHTML = msg(e.message);
    }
  }
  $("preset").onchange = configUI;
  $("den").onchange = () => {
    $("roll").disabled = $("den").value === "sum";
  };
  $("formula").onchange = () => {
    $("seats").disabled = $("formula").value === "sen";
    if ($("seats").disabled) $("seats").value = 3;
  };
  $("votes").closest("section").oninput = invalidate;
  $("run").onclick = run;
  $("fresh").onclick = () => {
    sample = null;
    seats();
  };
  configUI();
  run();
}
function showEvolution(r) {
  const history = r.history || [];
  $("bottom").innerHTML =
    '<div class="paper"><h3>Evolución de la carga</h3><p class="note">Cortes de esta sesión para ' +
    clean(names[r.code]) +
    '. Cobertura sobre el universo incluido en cada archivo, sin filtro territorial. Un cambio de universo puede modificar el porcentaje.</p><div class="scroll"><table><thead><tr><th>Hora</th><th>Mesas</th><th>Carga</th><th>Padrón cubierto</th><th>Primera lista</th><th>Voto afirmativo</th></tr></thead><tbody>' +
    history
      .slice(-8)
      .reverse()
      .map(
        (x) =>
          "<tr><td>" +
          clean(x.time) +
          "</td><td>" +
          fmt(x.t.k) +
          " / " +
          fmt(x.t.n) +
          "</td><td>" +
          pct(ratio(x.t.k, x.t.n)) +
          "</td><td>" +
          pct(ratio(x.t.ek, x.t.e)) +
          "</td><td>" +
          clean(x.name) +
          "</td><td>" +
          pct(x.vote) +
          "</td></tr>",
      )
      .join("") +
    '</tbody></table></div><p><button id="historyCsv">Exportar los ' +
    history.length +
    " cortes ↓</button></p></div>";
  const ls = [...new Set(history.flatMap((x) => x.lists))];
  $("historyCsv").onclick = () =>
    download("cortes-" + r.code, [
      [
        "Hora",
        "Mesas",
        "Cargadas",
        "Electores",
        "Cubiertos",
        "Afirmativos",
        ...ls,
      ],
      ...history.map((x) => [
        x.time,
        x.t.n,
        x.t.k,
        x.t.e,
        x.t.ek,
        x.t.a,
        ...ls.map((n) => x.t.l[x.lists.indexOf(n)]),
      ]),
    ]);
}
function count() {
  if (runs[J]) {
    state.mode = "load";
    state.layer = J === "N" ? "prov" : "deps";
    state.area = "all";
  }
  root.innerHTML =
    subtitle(
      "Centro de escrutinio · " + modes[J],
      "Carga por mesa",
      "Revisá las mesas históricas o analizá un archivo de 2027 en tu navegador. No hay una transmisión oficial de 2027 conectada.",
    ) +
    '<div class="paper"><div class="tools">' +
    sel("livecode", "Categoría del corte", codes(), runs[J]?.code) +
    '<label>Archivo de mesas<input id="file" type="file" accept=".csv"></label><button id="model">CSV de prueba ↓</button><button id="historical">Consultar históricas</button></div><details><summary>Formato, controles y actualización</summary><p>Una fila por mesa, UTF-8 separado por punto y coma. Usá el código de departamento Georef de cinco dígitos y el circuito sin ceros iniciales. Agregá una columna por lista. Incluí todas las mesas pendientes con votos en cero para medir cobertura. Cada archivo reemplaza el corte anterior de la misma jurisdicción.</p><p>Los datos se procesan en esta pestaña y se pierden al recargar. La consulta remota necesita una URL HTTPS pública con acceso CORS y el mismo formato CSV.</p><div class="tools">' +
    text("url", "URL pública del corte") +
    '<button id="watch">Actualizar cada 60 s</button></div></details><div id="feedback" role="status"></div></div><div id="board"></div>';
  let j = J,
    serial = 0;
  $("livecode").onchange = () => {
    clearInterval(stopTimer);
    stopTimer = null;
    serial++;
    $("watch").textContent = "Actualizar cada 60 s";
    $("file").value = "";
    if (runs[j])
      $("feedback").innerHTML = msg(
        "El corte visible sigue siendo de " +
          names[runs[j].code] +
          ". Importá un nuevo CSV para cambiarlo.",
      );
  };
  function display() {
    let r = runs[j];
    if (r) {
      $("feedback").innerHTML = msg(
        names[r.code] +
          " · " +
          r.name +
          " · " +
          r.time +
          " · " +
          r.data[1].length +
          " mesas en el archivo. Datos locales sin verificar.",
      );
      board(true);
    }
  }
  async function ingest(src, name) {
    let code = $("livecode").value,
      id = ++serial;
    try {
      let t = await src();
      if (
        page !== "mesas" ||
        J !== j ||
        serial !== id ||
        code !== $("livecode").value
      )
        return;
      const data = readCSV(t, "mesa");
      for (let r of data[1])
        if (
          !meta[r[0]] ||
          (j !== "N" && !r[0].startsWith(j === "P" ? "06" : "02"))
        )
          throw Error(
            "Hay códigos de departamento ajenos a la jurisdicción o sin identificar.",
          );
      if (!runs[j]) {
        state.area = "all";
        state.layer = J === "N" ? "prov" : "deps";
        state.mode = "load";
      }
      let history = runs[j]?.code === code ? runs[j].history : [];
      let all = totals(data[0].length);
      for (let row of data[1]) add(all, row);
      let w = winner(all);
      history.push({
        time: new Date().toLocaleString("es-AR"),
        t: all,
        lists: data[0],
        name: w >= 0 ? data[0][w] : w === -2 ? "Empate" : "Sin dato",
        vote: share(all, w),
      });
      runs[j] = {
        data,
        history,
        code,
        name,
        time: new Date().toLocaleTimeString("es-AR"),
      };
      if (!stopTimer) state.mode = "load";
      display();
    } catch (e) {
      if (page === "mesas" && J === j)
        $("feedback").innerHTML = msg(
          "Corte rechazado. " +
            e.message +
            (runs[j] ? " Sigue visible el último corte válido." : ""),
        );
    }
  }
  $("file").onchange = (e) => {
    let f = e.target.files[0];
    e.target.value = "";
    if (f) {
      clearInterval(stopTimer);
      stopTimer = null;
      $("watch").textContent = "Actualizar cada 60 s";
      ingest(() => f.text(), f.name);
    }
  };
  $("watch").onclick = () => {
    if (stopTimer) {
      clearInterval(stopTimer);
      stopTimer = null;
      $("watch").textContent = "Actualizar cada 60 s";
      serial++;
      return;
    }
    let url = $("url").value;
    if (!/^https:\/\//.test(url)) {
      $("feedback").textContent = "Ingresá una URL HTTPS.";
      return;
    }
    const tick = () =>
      ingest(async () => {
        let res = await fetch(url, {
          cache: "no-store",
          credentials: "omit",
          signal: AbortSignal.timeout(45000),
        });
        if (!res.ok) throw Error("No se pudo leer el CSV.");
        return res.text();
      }, "CSV remoto");
    tick();
    stopTimer = setInterval(tick, 60000);
    $("watch").textContent = "Detener actualización";
  };
  $("model").onclick = () => {
    let d = j === "P" ? "06007" : "02007";
    download("EJEMPLO-ficticio-" + j, [
      [
        "departamento",
        "circuito",
        "mesa",
        "electores",
        "estado",
        "blancos",
        "nulos",
        "otros",
        "Lista A",
        "Lista B",
      ],
      [d, 1, 1, 350, "cargada", 6, 3, 1, 141, 109],
      [d, 2, 2, 330, "pendiente", 0, 0, 0, 0, 0],
    ]);
  };
  $("historical").onclick = () => go("archivo");
  if (runs[j]) display();
}
function archive() {
  let j = J;
  root.innerHTML =
    subtitle(
      "Biblioteca de datos · " + modes[J],
      "Históricos",
      "Abrí una elección en el atlas o consultá directamente las mesas. Las cifras corresponden al escrutinio provisorio de cada elección general.",
    ) +
    '<div class="paper archive">' +
    Object.entries(codes())
      .map(
        ([k, v]) =>
          '<div class="spread"><h3>' +
          v +
          '</h3><div class="flex">' +
          yearList(k)
            .map(
              (y) =>
                '<button data-code="' +
                k +
                '" data-year="' +
                y +
                '">20' +
                y +
                " ↗</button>",
            )
            .join("") +
          "</div></div>",
      )
      .join("") +
    '</div><section class="paper"><h3>Archivos propios</h3><p>CSV de votos afirmativos por territorio, sin combinar niveles. Para usar el mapa importá un GeoJSON de polígonos con el mismo identificador en <code>properties.id</code>.</p><code>anio;cargo;territorio_id;lista;votos</code><div class="tools"><label>Resultados agregados<input type="file" id="old" accept=".csv"></label><label>Polígonos en WGS84<input type="file" id="geo" accept=".geojson,.json"></label></div><p id="error"></p><div id="own"></div></section>';
  root.querySelectorAll("[data-code]").forEach(
    (b) =>
      (b.onclick = () => {
        reset();
        state.code = b.dataset.code;
        state.year = b.dataset.year;
        show(
          "<h2>" +
            names[state.code] +
            " · 20" +
            state.year +
            "</h2><p>Datos provisorios · " +
            origin() +
            '</p><div class="flex"><button class="primary" id="gotoAtlas">Abrir mapa →</button><button id="gotoTables">Buscar mesas</button></div>',
        );
        $("gotoAtlas").onclick = () => go("inicio");
        $("gotoTables").onclick = async () => {
          let id = ticket;
          $("gotoTables").textContent = "Cargando…";
          let [l, r] = await load(state.code + "-" + state.year);
          if (ticket === id && modal.open)
            tables(r, l, names[state.code] + " · 20" + state.year);
        };
      }),
  );
  function own() {
    let a = imports[j];
    $("own").innerHTML =
      (geos[j]
        ? msg(geos[j].features.length + " polígonos locales disponibles.")
        : "") +
      (a
        ? sel(
            "combo",
            "Corte",
            Object.fromEntries(
              [...new Set(a.map((r) => r[0] + " · " + r[1]))].map((k) => [
                k,
                k,
              ]),
            ),
          ) + '<div id="custom"></div>'
        : "");
    if (!a) return;
    $("combo").onchange = () => {
      let x = a.filter((r) => r[0] + " · " + r[1] === $("combo").value),
        lists = [...new Set(x.map((r) => r[3]))],
        t = totals(lists.length),
        m = new Map();
      for (let r of x) {
        let k = r[2];
        if (!m.has(k)) m.set(k, totals(lists.length));
        for (let v of [t, m.get(k)]) {
          v.a += r[4];
          v.l[lists.indexOf(r[3])] += r[4];
        }
      }
      cleanup();
      $("custom").innerHTML =
        "<p>Archivo sin verificar · " +
        m.size +
        " unidades</p>" +
        bars(t, lists) +
        (geos[j]
          ? '<div class="plate"><div class="platehead">Ganadores · archivo propio<button id="fit">Centrar mapa</button></div><div id="map"></div></div>'
          : "");
      if (geos[j]) {
        const top = (f) => winner(m.get(String(f.properties.id)));
        newMap(
          geos[j].features,
          (f) => ({
            color: "white",
            fillOpacity: 0.9,
            fillColor:
              top(f) >= 0 ? party(lists[top(f)], top(f))[1] : "#cfd4da",
            weight: 1,
          }),
          (f, l) =>
            l.bindTooltip(
              clean(f.properties.nombre || f.properties.id) +
                " · " +
                (top(f) >= 0
                  ? clean(lists[top(f)])
                  : top(f) === -2
                    ? "Empate"
                    : "Sin datos"),
            ),
        );
      }
    };
    $("combo").onchange();
  }
  for (let id of ["old", "geo"])
    $(id).onchange = async (e) => {
      try {
        let s = await e.target.files[0].text();
        if (id === "old") imports[j] = readCSV(s, "agg");
        else {
          const g = JSON.parse(s);
          if (
            g.type !== "FeatureCollection" ||
            !g.features?.length ||
            !g.features.every(
              (f) =>
                f.properties?.id != null &&
                ["Polygon", "MultiPolygon"].includes(f.geometry?.type) &&
                f.geometry.coordinates
                  .flat(Infinity)
                  .every((n) => typeof n === "number" && Math.abs(n) <= 180),
            )
          )
            throw Error("Revisá los polígonos y sus códigos.");
          geos[j] = g;
        }
        $("error").textContent = "";
        own();
      } catch (e) {
        $("error").textContent = e.message;
      }
    };
  own();
}
function method() {
  root.innerHTML =
    subtitle(
      "Notas de investigación",
      "Fuentes y método",
      "Edición del 22 de diciembre de 2026 · Jorge N. Gopp. Este observatorio independiente no representa a una autoridad electoral.",
    ) +
    '<article class="paper reading"><h2>Cómo leer los resultados</h2><p>Los archivos históricos reflejan el recuento provisorio de las generales. Los votos afirmativos forman el denominador de los porcentajes por lista. Blancos y nulos se dividen por los emitidos. Otros agrupa categorías residuales de la fuente, como recurridos e impugnados.</p>' +
    "<p>El atlas considera con votos una mesa cuya suma de sufragios es positiva. Es una aproximación a la carga histórica. Un cero por sí solo no prueba que la mesa esté pendiente. La participación divide emitidos por electores de las mesas con votos. La cobertura pondera esas mesas por su padrón dentro del archivo. Los totales pueden diferir del definitivo o del padrón completo.</p>" +
    "<p>Se agregan votos, no promedios de porcentajes. Una lista ausente queda sin dato. Cada denominación electoral se conserva por separado, incluso si comparte familia política y color. La ventaja es la diferencia entre las dos primeras fuerzas. La comparación resta el porcentaje de la lista de referencia al de la seleccionada. Comparar dos alianzas no permite inferir transferencias de votantes.</p>" +
    "<h3>Archivos originales</h3><p>" +
    [19, 21, 23, 25].map((y) => link(sources[y], "Nación 20" + y)).join(" · ") +
    " · " +
    link(sources.C25, "Legislatura porteña 2025") +
    "</p>" +
    "<p>En la sección Históricos se enumeran las categorías disponibles. Una cámara puede renovar distintos territorios en cada turno. El archivo bonaerense de 2021 para concejales se conserva por separado. Las mesas extranjeras se incluyen solo cuando la fuente las trae.</p>" +
    "<h2>Territorios y cobertura</h2><p>" +
    link(
      "https://www.argentina.gob.ar/georef/descarga-de-la-base-completa",
      "IGN / Georef",
    ) +
    " · " +
    link("https://data.buenosaires.gob.ar/dataset/barrios", "Barrios") +
    " · " +
    link(
      "https://data.buenosaires.gob.ar/dataset/circuitos-electorales",
      "Circuitos porteños",
    ) +
    " · " +
    link(
      "https://catalogo.datos.gba.gob.ar/dataset/circuitos-electorales",
      "Circuitos bonaerenses",
    ) +
    "</p>" +
    "<p>Las secciones nacionales se cruzan con el distrito y el nombre normalizado del departamento, partido o comuna. Los circuitos se identifican dentro de cada una de esas divisiones. Los barrios se estiman según la referencia del circuito en Buenos Aires Data. No son distritos electorales. Los límites disponibles se usan para todos los años y pueden haber cambiado. Las unidades sin correspondencia quedan fuera de la pintura del mapa y dentro del total. El encuadre inicial nacional prioriza el territorio continental americano. Desplazá el mapa para explorar el resto.</p>" +
    "<p>Secciones bonaerenses según los ámbitos de 2023. Los otros 22 distritos usan " +
    link(
      "https://github.com/tartagalensis/circuitos_electorales_AR",
      "tartagalensis · circuitos_electorales_AR, CC BY 4.0",
    ) +
    ", cartografía de referencia parcialmente reconstruida y simplificada aquí. Usamos el corte 2021 para 2019–21 y el corte 2025 para 2023–25. Se omiten geometrías sin clave utilizable. Santa Fe y Tierra del Fuego cambiaron su codificación, por lo que se bloquea la comparación entre cortes de circuitos. En Históricos se admiten polígonos propios. Para el atlas por circuito usá identificadores como 02007/1, en el formato departamento/circuito.</p>" +
    "<h2>Reglas del laboratorio</h2><p>" +
    link(
      "https://www.argentina.gob.ar/normativa/nacional/ley-19945-19442/actualizacion",
      "Código Electoral Nacional, arts. 53 y 156 a 161",
    ) +
    " · " +
    link(
      "https://www.electoral.gob.ar/nuevo_legislacion/pdf/constitucion.pdf",
      "Constitución Nacional, arts. 54, 97 y 98",
    ) +
    " · " +
    link(
      "https://www.argentina.gob.ar/sites/default/files/libro_sistema_electoral_argentino1.pdf",
      "Magnitudes de referencia",
    ) +
    "</p>" +
    "<p>Diputados nacionales utiliza D’Hondt con 3 % del padrón distrital. En igualdad de cocientes se prioriza el total de votos y se advierte si se requiere sorteo. El Senado distribuye dos bancas a la primera lista y una a la segunda. En CABA se modelan D’Hondt sin piso para la Legislatura y las juntas y mayoría absoluta para la Jefatura.</p>" +
    "<p>" +
    link(
      "https://boletinoficialpdf.buenosaires.gob.ar/util/imagen.php?idf=1&idn=26766",
      "Constitución porteña",
    ) +
    " · " +
    link(
      "https://electoralcaba.gob.ar/wp-content/uploads/2025/06/Resolucion-30.5-y-anexo.pdf",
      "Adjudicación CABA 2025",
    ) +
    " · " +
    link(
      "https://normas.gba.gob.ar/documentos/VGW7pIWV.html",
      "Ley 5109, arts. 109 y 110",
    ) +
    " · " +
    link(
      "https://boletinoficial.gba.gob.ar/secciones/12270/ver",
      "Renovación bonaerense",
    ) +
    "</p>" +
    "<p>En provincia se simula con los votos de lista ingresados. Se adjudican cocientes enteros, una banca por residuo en orden decreciente entre quienes alcanzan el cociente y, si faltan, el resto a la lista más votada. Si ninguna lista llega al cociente, este se reduce por mitades según el art. 110. Verificá la convocatoria, los votos computables y la magnitud antes de usar los escenarios. La continuidad de bancas se carga manualmente.</p>" +
    "<h2>Créditos y privacidad</h2><p>Las fotografías tienen autor y licencia enlazados en cada ficha. Ilustración de portada generada para esta edición. Tipografías Source Serif 4 y Source Sans 3 de Adobe, bajo SIL OFL. Cartografía interactiva con Leaflet. La guía guarda la preferencia en este navegador. Los CSV importados del escrutinio y archivo se procesan en memoria. Los estudios propios de opinión pública se guardan en el navegador hasta que el usuario los elimina; se exportan en JSON. Los estudios públicos se actualizan editorialmente.</p></article>";
}
$("menu").onclick = () => {
  show(
    '<div class="eyebrow">Argentina Electoral 2027</div><h2>Secciones</h2><div class="linklist">' +
      Object.entries(sections)
        .map(([k, v]) => '<a href="#' + k + '">' + v + " →</a>")
        .join("") +
      "</div>",
  );
  modal.querySelectorAll("a").forEach((a) => (a.onclick = () => modal.close()));
};
function restore() {
  const q = new URLSearchParams(location.search);
  if (Object.hasOwn(modes, q.get("j"))) J = q.get("j");
  reset();
  if (Object.hasOwn(codes(), q.get("code"))) state.code = q.get("code");
  if (Object.hasOwn(views, q.get("mode"))) state.mode = q.get("mode");
  if (Object.hasOwn(layers(), q.get("layer"))) state.layer = q.get("layer");
  for (let k of ["year", "previous"])
    if (years().includes(q.get(k))) state[k] = q.get(k);
  for (let k of ["idx", "base"])
    if (/^\d{1,3}$/.test(q.get(k))) state[k] = Number(q.get(k));
  if (/^\d{2}(\d{3})?$/.test(q.get("area"))) state.area = q.get("area");
  savedSelection = q.get("selected") || "";
  if (q.has("j"))
    history.replaceState(null, "", location.pathname + location.hash);
}
async function init() {
  try {
    [[meta, barr], sec, people] = await Promise.all(
      ["territorios", "secciones", "precandidaturas"].map((x) =>
        fetch("data/" + x + ".json").then((r) => r.json()),
      ),
    );
    restore();
    render();
    addEventListener("hashchange", () => {
      render();
      window.scrollTo(0, 0);
    });
  } catch (e) {
    console.error(e);
    root.innerHTML = msg(
      "No se pudieron abrir los datos del sitio. Actualizá la pestaña para reintentar.",
    );
  }
}
init();
