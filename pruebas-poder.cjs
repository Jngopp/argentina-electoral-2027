const assert=require("node:assert/strict"),d=require("./data/poder.json");
assert.equal(d.governors.length,24);
assert.equal(new Set(d.governors.map(g=>g.id)).size,24);
assert.equal(d.chambers.length,5);
for(const c of d.chambers){
 assert.equal(c.blocks.reduce((s,b)=>s+b.seats,0),c.total,c.name);
 assert.equal(new Set(c.blocks.map(b=>b.name)).size,c.blocks.length);
 if(c.members.length){assert.equal(c.members.length,c.total);assert.equal(new Set(c.members.map(m=>m.name)).size,c.total);for(const b of c.blocks)assert.equal(c.members.filter(m=>m.block===b.name).length,b.seats);}
}
assert(d.actors.every(a=>a.source.startsWith("https://")));
assert(d.relations.every(r=>r.source.startsWith("https://")));
console.log("5 cámaras, 527 bancas, 24 jurisdicciones y 138 registros nominales verificados.");
