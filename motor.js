"use strict";
const sum = (a) => a.reduce((s, x) => s + (x || 0), 0);
const norm = (x) =>
  String(x)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
const clean = (x) =>
  String(x ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const fmt = (x) =>
  x == null || !Number.isFinite(x) ? "—" : x.toLocaleString("es-AR");
const dec = (x) =>
  x == null || !Number.isFinite(x)
    ? "—"
    : x.toLocaleString("es-AR", {
        maximumFractionDigits: 2,
        minimumFractionDigits: 2,
      });
const pct = (x) => (Number.isFinite(x) ? dec(x) + " %" : "—");
const pp = (x) =>
  Number.isFinite(x) ? (x > 0 ? "+" : "") + dec(x) + " pp" : "—";
const ratio = (x, y) => (y ? (100 * x) / y : NaN);
const parties = {
  "union por la patria": ["Unión por la Patria", "#1f87bd", "UxP"],
  "fuerza patria": ["Fuerza Patria", "#1f87bd", "FP"],
  "frente de todos": ["Frente de Todos", "#218bc1", "FdT"],
  "la libertad avanza": ["La Libertad Avanza", "#7452a1", "LLA"],
  "juntos por el cambio": ["Juntos por el Cambio", "#d59c27", "JxC"],
  "hacemos por nuestro pais": ["Hacemos por Nuestro País", "#42937f", "HNP"],
  "frente de izquierda y de trabajadores - unidad": [
    "Frente de Izquierda y de Trabajadores – Unidad",
    "#c34849",
    "FIT-U",
  ],
  "es ahora buenos aires": ["Es Ahora Buenos Aires", "#1788bb", "Es Ahora BA"],
  "buenos aires primero": ["Buenos Aires Primero", "#ce9723", "BA Primero"],
  "volvamos buenos aires": ["Volvamos Buenos Aires", "#438870", "Volvamos BA"],
  "consenso federal": ["Consenso Federal", "#448570", "CF"],
};
function party(name, i = 0) {
  let key = norm(name).replace(/^alianza /, "");
  if (norm(name).startsWith("alianza ") && parties[key])
    return [
      "Alianza " + parties[key][0],
      parties[key][1],
      "Alianza " + parties[key][2],
    ];
  return (
    parties[key] || [name, "hsl(" + ((i * 137 + 17) % 360) + " 46% 44%)", name]
  );
}
function totals(n) {
  return {
    n: 0,
    k: 0,
    e: 0,
    ek: 0,
    b: 0,
    z: 0,
    o: 0,
    v: 0,
    a: 0,
    l: Array(n).fill(null),
  };
}
function add(t, r) {
  t.n++;
  t.e += r[3];
  t.b += r[4];
  t.z += r[5];
  t.o += r[6];
  let valid = 0;
  for (let i = 8; i < r.length; i++)
    if (r[i] != null) {
      valid += r[i];
      t.l[i - 8] += r[i];
    }
  let v = valid + r[4] + r[5] + r[6];
  t.v += v;
  t.a += valid;
  if (r.loaded ?? v > 0) {
    t.k++;
    t.ek += r[3];
  }
}
function rank(t) {
  return t.l
    .map((x, i) => i)
    .filter((i) => t.l[i] != null)
    .sort((a, b) => t.l[b] - t.l[a]);
}
function winner(t) {
  if (!t?.a) return -1;
  let [a, b] = rank(t);
  return t.l[a] === t.l[b] ? -2 : a;
}
function share(t, i) {
  return t?.l[i] == null ? NaN : ratio(t.l[i], t.a);
}
function measure(t, mode, i, ref, base) {
  if (!t) return NaN;
  let [a, b] = rank(t);
  switch (mode) {
    case "win":
      return winner(t);
    case "int":
      return share(t, i);
    case "diff":
      return share(t, i) - share(ref, base);
    case "part":
      return ratio(t.v, t.ek);
    case "load":
      return ratio(t.k, t.n);
    case "pad":
      return ratio(t.ek, t.e);
    case "blank":
      return ratio(t.b, t.v);
    case "null":
      return ratio(t.z, t.v);
    case "gap":
      return share(t, a) - share(t, b);
  }
}
function allocate(rows, n, method, p = 0, base = 0) {
  let total = sum(rows.map((r) => r.v));
  if (
    !Number.isInteger(n) ||
    n < 1 ||
    n > 300 ||
    !total ||
    !Number.isFinite(p) ||
    p < 0 ||
    p > 100 ||
    !Number.isSafeInteger(base) ||
    base < total ||
    base > 1e10
  )
    throw Error(
      "Revisá el padrón, el umbral y las bancas. El padrón debe cubrir los votos.",
    );
  let a = rows.map((r) => ({ ...r, s: 0 })).sort((x, y) => y.v - x.v);
  let eligible = a.filter((x) => x.v > 0 && x.v * 100 >= p * base);
  if (!eligible.length) throw Error("Ninguna lista alcanza el umbral.");
  function tie() {
    throw Error(
      "Un empate afecta la adjudicación. Se requiere desempate antes de asignar esa banca.",
    );
  }
  if (method === "sen") {
    if (eligible.length < 2)
      throw Error("Ingresá al menos dos listas con votos.");
    if (eligible[0].v === eligible[1].v || eligible[1].v === eligible[2]?.v)
      tie();
    eligible[0].s = 2;
    eligible[1].s = 1;
  } else if (method === "dh") {
    let qs = eligible.flatMap((r) =>
      Array.from({ length: n }, (_, j) => ({ r, d: j + 1 })),
    );
    qs.sort((a, b) => b.r.v * a.d - a.r.v * b.d || b.r.v - a.r.v);
    let x = qs[n - 1],
      y = qs[n];
    if (y && x.r.v === y.r.v && x.d === y.d) tie();
    for (let q of qs.slice(0, n)) q.r.s++;
  } else {
    const den = method === "pba" ? total : sum(eligible.map((r) => r.v));
    if (method === "pba" && eligible[0].v * n < den) {
      let scale = 2;
      while (eligible[0].v * n * scale < den) scale *= 2;
      const reduced = eligible.filter((r) => r.v * n * scale >= den);
      if (reduced.length > n && reduced[n].v === reduced[n - 1].v) tie();
      for (let r of reduced.slice(0, n)) r.s = 1;
      if (reduced.length < n) {
        let rem = [...reduced].sort(
          (a, b) => b.v * n * scale - den - (a.v * n * scale - den),
        );
        let left = n - reduced.length;
        if (left < rem.length && rem[left].v === rem[left - 1].v) tie();
        for (let r of rem.slice(0, left)) r.s++;
        if (left > rem.length) {
          if (reduced[0].v === reduced[1]?.v) tie();
          reduced[0].s += left - rem.length;
        }
      }
      return a;
    }
    eligible = eligible.filter((r) => method !== "pba" || r.v * n >= den);
    if (!eligible.length)
      throw Error(
        "Ninguna lista alcanza el cociente. Verificá el caso con la Junta Electoral.",
      );
    for (let r of eligible) {
      r.s = Math.floor((r.v * n) / den);
      r.rem = (r.v * n) % den;
    }
    let left = n - sum(eligible.map((r) => r.s));
    let rem = [...eligible].sort((a, b) => b.rem - a.rem);
    if (
      left &&
      rem[left] &&
      rem[left].rem === rem[left - 1].rem &&
      (method !== "pba" || rem[left].v === rem[left - 1].v)
    )
      tie();
    for (let r of rem.slice(0, left)) r.s++;
    if (left > rem.length) {
      if (eligible[0].v === eligible[1]?.v) tie();
      eligible[0].s += left - rem.length;
    }
  }
  return a;
}
function readCSV(txt, kind) {
  let lines = txt
      .replace(/^\uFEFF/, "")
      .trim()
      .split(/\r?\n/),
    head = lines
      .shift()
      .split(";")
      .map((x) => x.trim());
  const mesa = kind === "mesa",
    cols = mesa
      ? "departamento;circuito;mesa;electores;estado;blancos;nulos;otros"
      : "anio;cargo;territorio_id;lista;votos";
  if (
    head.slice(0, mesa ? 8 : 5).join(";") !== cols ||
    (!mesa && head.length !== 5) ||
    (mesa &&
      (head.length < 10 ||
        head.length > 88 ||
        head.some((x) => !x) ||
        new Set(head.map(norm)).size !== head.length))
  )
    throw Error("Encabezado incorrecto. Usá el modelo de esta sección.");
  let seen = new Set(),
    result = [],
    bad = (i) => {
      throw Error(
        "Revisá la fila " +
          (i + 2) +
          ". Hay datos inválidos, incoherentes o duplicados.",
      );
    };
  lines.forEach((line, i) => {
    if (!line.trim()) return;
    let a = line.split(";").map((x) => x.trim());
    if (mesa) {
      a[1] = a[1]?.toUpperCase().replace(/^0+(?=.)/, "");
      a[2] = a[2]?.replace(/^0+(?=.)/, "");
    }
    let key = JSON.stringify(a.slice(0, mesa ? 3 : 4).map(norm));
    if (a.length !== head.length || a.some((x) => !x) || seen.has(key)) bad(i);
    seen.add(key);
    function num(x) {
      if (!/^\d+$/.test(x) || +x > 1e9) bad(i);
      return +x;
    }
    if (!mesa) {
      if (!/^\d{4}$/.test(a[0])) bad(i);
      result.push([...a.slice(0, 4), num(a[4])]);
      return;
    }
    let [d, c, m, e, state] = a,
      values = a.slice(5).map(num);
    if (
      !/^\d{5}$/.test(d) ||
      !/^\d+[A-Z]*$/.test(c) ||
      !/^\d+[A-Za-z]*$/.test(m) ||
      !num(e) ||
      !["cargada", "pendiente"].includes(state) ||
      sum(values) > +e ||
      (state === "pendiente" && sum(values))
    )
      bad(i);
    const row = [d, c, m, +e, ...values.slice(0, 3), 0, ...values.slice(3)];
    row.loaded = state === "cargada";
    result.push(row);
  });
  if (!result.length) throw Error("Faltan filas.");
  return mesa ? [head.slice(8), result] : result;
}
