const assert=require("node:assert/strict");
const A=require("./analisis.js"), d=require("./data/dinamica.json"), p=require("./data/poder.json");
assert.equal(d.votes.length,9);
for(const v of d.votes){assert.equal(new Set(v.rows.map(r=>r.block)).size,v.rows.length);for(const r of v.rows){assert.equal(r.yes+r.no+r.abst+r.other,r.total);assert(r.total>0);}assert.equal(v.rows.reduce((s,r)=>s+r.total,0),v.date.startsWith("2025")?255:257)}
assert.equal(A.rice(10,10),0);assert.equal(A.rice(10,0),100);assert.equal(A.rice(0,0),null);
assert.equal(A.cohesion([{rows:[{block:"A",yes:7,no:3,abst:1,other:0,total:11}]},{rows:[{block:"A",yes:0,no:5,abst:0,other:0,total:5}]}])[0].rice,60);
assert.equal(d.communes.length,15);for(const c of d.communes)assert.equal(Object.values(c.blocks).reduce((s,v)=>s+v,0),7);
assert.deepEqual(["Juntos por el Cambio","Unión por la Patria","La Libertad Avanza"].map(k=>d.communes.reduce((s,c)=>s+c.blocks[k],0)),[56,34,15]);
assert.equal(d.communes.filter(c=>c.president==="Juntos por el Cambio").length,14);
for(const c of d.councils){assert.equal(Object.values(c.blocks).reduce((s,v)=>s+v,0),24);assert(p.local.P.some(g=>g.province===c.name));}
assert.equal(d.polls.length,22);assert.equal(d.contests.length,3);
for(const c of d.contests){let a=A.audit(c,d.polls);assert(a.length>2);assert(a.every(r=>Number.isFinite(r.error)&&r.estimate>=0&&r.estimate<=100));assert(A.metrics(a).mae>=0);}
assert.equal(A.quantile([1,2,3],.5),2);assert.equal(A.holdout(d.contests,d.polls).length,3);
console.log("2.2: nueve actas, 15 juntas (105 bancas), 2 concejos, 22 estudios en tres elecciones; cálculos y totales verificados.");
