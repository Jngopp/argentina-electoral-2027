const fs = require("node:fs"),
  vm = require("node:vm"),
  assert = require("node:assert/strict"),
  zlib = require("node:zlib");
const scope = {};
vm.runInNewContext(fs.readFileSync(__dirname + "/motor.js", "utf8"), scope);
const seats = (v, n, method, p = 0, base = v.reduce((a, b) => a + b, 0)) =>
  Array.from(
    scope.allocate(
      v.map((v, i) => ({ v, name: String(i) })),
      n,
      method,
      p,
      base,
    ),
    (r) => r.s,
  );
assert.deepEqual(seats([100, 50], 2, "dh"), [2, 0]);
assert.deepEqual(seats([100, 50], 3, "dh"), [2, 1]);
assert.throws(() => seats([100, 100], 1, "dh"));
assert.deepEqual(seats([60, 30, 10], 3, "sen"), [2, 1, 0]);
assert.deepEqual(seats([48, 31, 21], 5, "hare"), [2, 2, 1]);
assert.deepEqual(seats([70, 20, 10], 5, "pba"), [4, 1, 0]);
assert.deepEqual(seats([35, 30, 20, 15], 2, "pba"), [1, 1, 0, 0]);
assert.deepEqual(seats([60, 30, 29], 7, "dh", 3, 1000), [5, 2, 0]);
assert.throws(() =>
  scope.readCSV(
    "anio;cargo;territorio_id;lista;votos\n2023;x;01;A;4\n2023;x;01;A;4",
    "agg",
  ),
);
let count = 0;
for (let file of fs
  .readdirSync(__dirname + "/data")
  .filter((x) => /^[NPC]\d+-\d+.bin$/.test(x))) {
  let [lists, rows] = JSON.parse(
    zlib.gunzipSync(fs.readFileSync(__dirname + "/data/" + file)),
  );
  assert(lists.length && rows.length);
  let t = scope.totals(lists.length);
  for (let r of rows) {
    assert.equal(r.length, 8 + lists.length);
    assert(/^\d{5}$/.test(r[0]));
    assert(
      r
        .slice(3)
        .every((x) => x === null || (Number.isSafeInteger(x) && x >= 0)),
    );
    scope.add(t, r);
  }
  assert.equal(t.a + t.o + t.b + t.z, t.v);
  assert.equal(t.n, rows.length);
  if (file === "N1-23.bin") {
    assert.equal(t.v, 27100675);
    assert.equal(t.a, 26291718);
  }
  count++;
}
console.log(count, "series verificadas");
