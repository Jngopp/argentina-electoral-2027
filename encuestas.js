"use strict";
const Polls = (() => {
  const residual = new Set(["Indecisos","Blanco/nulo","Otros","No sabe","No contesta","Sin definir"]);
  const day = 864e5;
  const keys = p => Object.keys(p.values).filter(k => !residual.has(k)).sort();
  const total = p => Object.values(p.values).reduce((s,v)=>s+v,0);
  const dateOK = d => /^\d{4}-\d{2}-\d{2}$/.test(d) && Number.isFinite(Date.parse(d)) && new Date(d).toISOString().slice(0,10) === d;
  const label = (s,k,max=200) => { if(typeof s!=="string" || !s.trim() || s.length>max) throw Error("Revisá "+k); return s.trim(); };
  const optional = (x,min,max,integer=false) => {
    if (x===null || x===undefined || x==="") return null;
    if (typeof x !== "number" || !Number.isFinite(x) || x<min || x>max || (integer&&!Number.isInteger(x))) throw Error("Valor numérico fuera de rango.");
    return x;
  };
  const officeNames={N:["N1","N3","N2"],C:["C4","C6","C10"],P:["P4","P5","P6","P7","P10"]};
  function validate(p){
    if(!p||typeof p!=="object"||Array.isArray(p)||!Object.hasOwn(officeNames,p.j)||!officeNames[p.j].includes(p.office)) throw Error("Jurisdicción o cargo inválidos.");
    if(!dateOK(p.start)||!dateOK(p.end)||p.start>p.end) throw Error("Fechas de campo inválidas.");
    if(!["total","validos"].includes(p.basis)) throw Error("Base de cálculo inválida.");
    if(!p.values||typeof p.values!=="object"||Array.isArray(p.values)) throw Error("Faltan resultados.");
    let v=Object.create(null), seen=new Set();
    for(let [k,x] of Object.entries(p.values)){
      k=label(k,"la opción",100); let token=k.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
      if(seen.has(token)||["__proto__","constructor","prototype"].includes(token)||typeof x!=="number"||x<0||x>100||!Number.isFinite(x)) throw Error("Opción repetida o porcentaje inválido.");
      seen.add(token);v[k]=x;
    }
    if(Object.keys(v).length<2||Object.keys(v).length>50||total({values:v})>101) throw Error("Ingresá entre 2 y 50 opciones con una suma de hasta 101% (redondeos).");
    let source=typeof p.source==="string"?p.source.trim():"";
    if(source && (!/^https?:\/\//i.test(source)||source.length>1500)) throw Error("La fuente debe ser una URL HTTP(S).");
    return {id:label(p.id,"identificador",100),j:p.j,office:p.office,scenario:label(p.scenario,"escenario"),firm:label(p.firm,"consultora"),start:p.start,end:p.end,n:optional(p.n,1,10000000,true),moe:optional(p.moe,0.01,100),confidence:optional(p.confidence,1,100),method:label(p.method||"No informado","método",500),design:["probabilístico","no probabilístico","no informado"].includes(p.design)?p.design:"no informado",source,values:v,note:String(p.note||"").slice(0,1500),basis:p.basis,kind:String(p.kind||"Propia").slice(0,60)};
  }
  function comparable(p){
    const runoff=p.scenario.startsWith("Balotaje · ")&&keys(p).length===2;
    return runoff || (total(p)>=98 && total(p)<=101 && !Object.hasOwn(p.values,"Otros"));
  }
  function aggregate(rows, weighted=true, windowDays=90) {
    if(!rows.length) return null;
    // Do not pool incompatible jurisdictions, questions, bases, or offers.
    const sig=p=>JSON.stringify([p.j,p.office,p.scenario,p.basis,keys(p)]);
    if(!rows.every(p=>comparable(p)&&sig(p)===sig(rows[0]))) return null;
    const last=Math.max(...rows.map(p=>Date.parse(p.end)));
    const byFirm=new Map();
    for(const p of [...rows].sort((a,b)=>b.end.localeCompare(a.end))){
      const firm=p.firm.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
      if(!byFirm.has(firm)&&(last-Date.parse(p.end))/day<=windowDays) byFirm.set(firm,p);
    }
    const selected=[...byFirm.values()];
    if(selected.length<2) return null;
    const weights=selected.map(p=>weighted?Math.pow(0.5,(last-Date.parse(p.end))/day/30)*Math.sqrt(Math.min(4000,p.n??1000)/1000):1);
    const wsum=weights.reduce((a,b)=>a+b,0);
    const entries=keys(selected[0]).map(k=>{
      let mean=selected.reduce((s,p,i)=>s+p.values[k]*weights[i],0)/wsum;
      let low=Math.max(0,Math.min(...selected.map(p=>p.values[k]-(p.moe??0))));
      let high=Math.min(100,Math.max(...selected.map(p=>p.values[k]+(p.moe??0))));
      return {k,mean,low,high,min:Math.min(...selected.map(p=>p.values[k])),max:Math.max(...selected.map(p=>p.values[k]))};
    }).sort((a,b)=>b.mean-a.mean);
    return {entries,count:selected.length,last:new Date(last).toISOString().slice(0,10),selected,weights:weights.map(w=>w/wsum),missingMargin:selected.filter(p=>p.moe===null).length};
  }
  return {validate,aggregate,keys,total,residual};
})();
if(typeof module!=="undefined") module.exports=Polls;
