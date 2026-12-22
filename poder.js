"use strict";
let powerLoad, powerData;
const powerState={};
const powerColors={"Peronismo":"#287ca9","Radicalismo":"#b94c4d","PRO":"#c19b32","Coalición provincial":"#478670","LLA":"#7956a1","UCR":"#b94c4d","Federal":"#478670","Izquierda":"#b94850","Otros":"#788592"};
function blockColor(name,i){
  const n=norm(name);
  if(n.includes("libertad avanza"))return powerColors.LLA;
  if(n.includes("patria")||n.includes("justicialista")||n.includes("fuerza por buenos"))return powerColors.Peronismo;
  if(n==="pro"||n==="frente pro"||n.includes("vamos por mas"))return powerColors.PRO;
  if(n==="ucr"||n.includes("ciudadanos unidos"))return powerColors.UCR;
  if(n.includes("pts")||n.includes("izquierda")||n.includes("obrero")||n.includes("fit"))return powerColors.Izquierda;
  return "hsl("+((i*137+68)%360)+" 44% 44%)";
}
const psources=ss=>ss.map(s=>link(s.url,s.label)).join(" · ");
async function powerPage(){
 const id=ticket,j=J;
 root.innerHTML=subtitle("Atlas institucional · "+modes[j],"Mapa del poder político","Autoridades territoriales, composición parlamentaria, organizaciones y relaciones públicas documentadas.")+'<p role="status">Cargando registro institucional…</p>';
 try{
   if(!powerLoad)powerLoad=fetch("data/poder.json").then(r=>{if(!r.ok)throw Error("No se pudo cargar el registro.");return r.json();}).catch(e=>{powerLoad=null;throw e;});
   powerData=await powerLoad;
 }catch(e){if(ticket===id)root.innerHTML+=msg(e.message);return;}
 if(ticket!==id)return;
 const d=powerData,cams=d.chambers.filter(c=>c.j===j),actors=d.actors.filter(a=>a.j.includes(j)),relations=d.relations.filter(a=>a.j.includes(j));
 const st=powerState[j]??={chamber:0,tab:"leg",selected:[]};
 root.innerHTML=subtitle("Atlas institucional · "+modes[j]+" · corte editorial 22/12/2026","Mapa del poder político","Leé la estructura del poder vigente y la configuración de la oferta hacia 2027. Las bancas son actuales, no proyecciones.")+
 '<div class="obsstrip"><div><small>'+ (j==="N"?"EJECUTIVO NACIONAL":"EJECUTIVO LOCAL")+'</small><strong>'+({N:"Javier Milei",C:"Jorge Macri",P:"Axel Kicillof"})[j]+'</strong></div><div><small>CUERPOS LEGISLATIVOS</small><strong>'+cams.length+'</strong></div><div><small>BANCAS DEL ÁMBITO</small><strong>'+cams.reduce((s,c)=>s+c.total,0)+'</strong></div><div><small>ORGANIZACIONES RELEVADAS</small><strong>'+actors.length+'</strong></div></div>'+
 '<p><a href="#dinamica">Explorar cortes históricos, pases, votaciones y poder local →</a></p><div class="power-nav" role="group" aria-label="Dimensión del poder">'+[["leg","Composición legislativa"],["geo","Poder territorial"],["org","Partidos y corrientes"],["rel","Relaciones y alianzas"]].map(([k,n])=>'<button data-power-tab="'+k+'" aria-pressed="'+(st.tab===k)+'">'+n+'</button>').join("")+'</div><div id="power-panel"></div><p class="note">Partido, corriente, alianza electoral y bloque legislativo no son equivalentes. Los cortes de las cámaras difieren; los vínculos se registran con fecha y fuente. No se presupone disciplina de voto ni se atribuyen alianzas futuras sin confirmación.</p>';
 function draw(){
  cleanup();root.querySelectorAll("[data-power-tab]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.powerTab===st.tab)));
  if(st.tab==="leg") drawChamber();
  if(st.tab==="geo") drawTerritory();
  if(st.tab==="org") drawActors();
  if(st.tab==="rel") drawRelations();
 }
 function drawChamber(){
  let c=cams[st.chamber]||cams[0],bs=[...c.blocks].sort((a,b)=>b.seats-a.seats),threshold=Math.floor(c.total/2)+1;
  $("power-panel").innerHTML='<section class="paper power-paper"><div class="spread"><div><div class="eyebrow">Composición registrada · '+clean(c.cut)+'</div><h2>'+clean(c.name)+'</h2></div>'+sel("power-chamber","Cámara",Object.fromEntries(cams.map((c,i)=>[i,c.name])),st.chamber)+'</div><div class="power-chamber"><div><div class="power-hemi">'+powerHemi(bs,c.total)+'</div><div class="power-key"><strong>'+c.total+' bancas</strong><span>'+bs.length+' bloques · mitad más uno: '+threshold+'</span></div><div class="power-stack">'+bs.map((b,i)=>'<i title="'+clean(b.name)+' · '+b.seats+'" style="width:'+b.seats/c.total*100+'%;background:'+blockColor(b.name,i)+'"></i>').join("")+'</div><div class="power-threshold"><p><b>Calculadora de composición</b> · seleccioná bloques para sumar bancas.</p><div id="power-sum" aria-live="polite"></div><button id="power-clear">Limpiar selección</button></div><p class="footnote">Umbrales aritméticos sobre la totalidad de bancas. Mayorías legales específicas pueden depender de presentes, tipo de norma y reglamento.</p></div><div><div class="spread"><h3>Bloques parlamentarios</h3><button id="power-csv">CSV ↓</button></div><div class="power-blocks">'+bs.map((b,i)=>'<div class="power-block"><label class="inline"><input type="checkbox" data-power-block="'+i+'" '+(st.selected.includes(b.name)?"checked":"")+'>'+dot(blockColor(b.name,i))+'<span>'+clean(b.name)+'</span></label><div class="power-blockbar"><i style="width:'+b.seats/c.total*100+'%;background:'+blockColor(b.name,i)+'"></i></div><b>'+b.seats+'</b><small>'+pnum(b.seats/c.total*100)+'%</small>'+(c.members.length?'<button data-power-member="'+i+'" title="Nómina de '+clean(b.name)+'">Ver</button>':"")+'</div>').join("")+'</div></div></div><p class="footnote">'+clean(c.note)+'</p><p>'+psources(c.sources)+'</p>'+(c.members.length?'<p><button id="power-roster">Explorar los '+c.members.length+' integrantes</button> <button id="power-roster-csv">Nómina CSV ↓</button></p>':'<p class="footnote">Nómina individual: consultá la fuente legislativa; la base local conserva el conteo por bloque.</p>')+'</section>';
  function sums(){let n=bs.filter(b=>st.selected.includes(b.name)).reduce((s,b)=>s+b.seats,0);$("power-sum").innerHTML='<div class="power-sum"><strong>'+n+' / '+c.total+'</strong><span>'+pnum(n/c.total*100)+'%</span></div><div class="power-meter"><i style="width:'+n/c.total*100+'%"></i><em style="left:'+threshold/c.total*100+'%"></em></div><p>'+(n>=threshold?'Alcanza la mitad más uno de todas las bancas.':'Faltan '+(threshold-n)+' bancas para la mitad más uno.')+' Dos tercios del total: '+Math.ceil(c.total*2/3)+'.</p>';}
  sums();
  $("power-chamber").onchange=e=>{st.chamber=+e.target.value;st.selected=[];drawChamber();};
  root.querySelectorAll("[data-power-block]").forEach(el=>el.onchange=()=>{let k=bs[+el.dataset.powerBlock].name;st.selected=el.checked?[...new Set([...st.selected,k])]:st.selected.filter(v=>v!==k);sums();});
  $("power-clear").onclick=()=>{st.selected=[];drawChamber();};
  $("power-csv").onclick=()=>download("bloques-"+j+"-"+st.chamber,[["camara","corte","bloque","bancas","total"],...bs.map(b=>[c.name,c.cut,b.name,b.seats,c.total])]);
  if(c.members.length){
   root.querySelectorAll("[data-power-member]").forEach(el=>el.onclick=()=>roster(c,bs[+el.dataset.powerMember].name));
   $("power-roster").onclick=()=>roster(c,"");
   $("power-roster-csv").onclick=()=>download("nomina-"+j+"-"+st.chamber,[["nombre","bloque","distrito_en_fuente","mandato"],...c.members.map(m=>[m.name,m.block,m.district||"",m.mandate||""])]);
  }
 }
 function roster(c,b){
  show('<div class="eyebrow">'+clean(c.name)+'</div><h2>'+clean(b||"Nómina legislativa")+'</h2><label>Buscar integrante<input id="power-member-q" placeholder="Nombre o distrito"></label><div id="power-members"></div><p class="footnote">Distrito tal como figura en la fuente; puede referir a localidad o sección según la cámara.</p>');
  const filter=()=>{let q=norm($("power-member-q").value),a=c.members.filter(m=>(!b||m.block===b)&&norm(m.name+" "+(m.district||"")+" "+m.block).includes(q)).sort((a,b)=>a.name.localeCompare(b.name,"es"));$("power-members").innerHTML='<p>'+a.length+' integrantes</p><div class="scroll"><table><thead><tr><th>Nombre</th><th>Bloque</th><th>Distrito / sección</th><th>Mandato</th></tr></thead><tbody>'+a.map(m=>'<tr><td>'+clean(m.name)+'</td><td>'+clean(m.block)+'</td><td>'+clean(m.district||"—")+'</td><td>'+clean(m.mandate||"—")+'</td></tr>').join("")+'</tbody></table></div>';};
  $("power-member-q").oninput=filter;filter();
 }
 async function drawTerritory(){
  const gs=j==="N"?d.governors:d.local[j],colors={...powerColors,"Unión por la Patria":"#287ca9","Juntos por el Cambio":"#c19b32","La Libertad Avanza":"#7956a1","Otros espacios":"#478670","Sin datos":"#c8cdd1"},by=new Map(gs.map(g=>[g.id,g]));
  const isFederal=j==="N",isCity=j==="C";
  const headline=isFederal?"Autoridades de las 24 jurisdicciones":isCity?"Presidencias de juntas comunales":"Directorio de los 135 municipios";
  const legendNote=isFederal?"Familia política de origen del oficialismo local (clasificación editorial de la elección de acceso). No indica adhesión al gobierno nacional ni alianza 2027.":isCity?"Presidencia y espacio tal como figuran en los directorios oficiales de las juntas (incluye páginas históricas del mandato 2023–2027). No presupone afiliación actual.":"El color corresponde a la lista más votada para intendencia en 2023 (escrutinio provisorio DINE); los nombres provienen del directorio provincial consultado el 22/12/2026, que puede no reflejar reemplazos recientes. El color no afirma la afiliación actual del intendente.";
  const sourceList=isFederal?d.governorSources:isCity?[{label:"Directorio GCBA · comunas",url:"https://buenosaires.gob.ar/gobierno-y-vinculo-ciudadano/gestion-comunal/comunas"}]:[{label:"Directorio provincial de municipios",url:"https://gba.gob.ar/municipios"},{label:"DINE · resultados de 2023",url:"https://www.argentina.gob.ar/dine/resultados-electorales"}];
  let select=isFederal?"06":isCity?"02007":gs.find(g=>g.province==="La Plata")?.id||gs[0].id;
  $("power-panel").innerHTML='<section class="paper power-paper"><h2>'+headline+'</h2><p class="muted">'+legendNote+'</p><div class="atlas power-atlas"><div class="plate"><div class="platehead"><strong>'+(isFederal?"Mapa federal de ejecutivos":isCity?"Mapa de las comunas":"Mapa electoral municipal · 2023")+'</strong><button id="fit">Centrar</button></div><div id="map"></div><div id="legend">'+[...new Set(gs.map(g=>g.family))].map(k=>'<span>'+dot(colors[k])+clean(k)+'</span>').join("")+'</div></div><div id="power-territory-side"><label>Territorio<select id="power-gov">'+gs.slice().sort((a,b)=>a.province.localeCompare(b.province,"es")).map(g=>'<option value="'+g.id+'" '+(select===g.id?"selected":"")+'>'+clean(g.province)+'</option>').join("")+'</select></label><div id="power-gov-detail"></div><div class="power-gov-list">'+gs.slice().sort((a,b)=>a.province.localeCompare(b.province,"es")).map(g=>'<button data-gov="'+g.id+'">'+dot(colors[g.family])+'<span>'+clean(g.province)+'</span><small>'+clean(g.name)+'</small></button>').join("")+'</div></div></div><p>'+psources(sourceList)+'</p><button id="power-gov-csv">Exportar directorio CSV ↓</button></section>';
  function choose(k){let g=by.get(k);if(!g)return;select=k;$("power-gov").value=k;$("power-gov-detail").innerHTML='<div class="power-gov-detail"><div class="eyebrow">'+clean(g.province)+'</div><h3>'+clean(g.name)+'</h3><p>'+dot(colors[g.family])+clean(g.family)+'</p><small>'+(isFederal?"Espacio de origen: ":isCity?"Espacio según GCBA: ":"Lista ganadora 2023: ") +clean(g.ticket)+(g.share!=null?" · "+pnum(g.share)+"%":"")+'</small>'+(g.source?'<p>'+link(g.source,"Fuente institucional")+'</p>':"")+'</div>';root.querySelectorAll("[data-gov]").forEach(b=>b.classList.toggle("active",b.dataset.gov===k));if(shape)shape.setStyle(style);}
  const key=f=>String(f.properties.id).padStart(2,"0");
  function style(f){let g=by.get(key(f));return {fillColor:colors[g?.family]||"#c8cdd1",fillOpacity:.88,weight:key(f)===select?3:1.2,color:key(f)===select?"#142e4a":"#fbfaf5"};}
  $("power-gov").onchange=e=>choose(e.target.value);
  root.querySelectorAll("[data-gov]").forEach(b=>b.onclick=()=>choose(b.dataset.gov));
  $("power-gov-csv").onclick=()=>download("autoridades-provinciales",[["distrito","autoridad_segun_fuente","espacio_o_lista_ganadora","familia_editorial","porcentaje_lista_2023","fuente"],...gs.map(g=>[g.province,g.name,g.ticket,g.family,g.share??"",g.source||""])]);
  choose(select);
  try{let geo=await load(isFederal?"prov":"deps");if(!isFederal)geo={...geo,features:geo.features.filter(f=>by.has(key(f)))};if(ticket!==id||st.tab!=="geo"||!$("map")||map)return;newMap(geo,style,(f,l)=>{let g=by.get(key(f));if(g){l.bindTooltip(clean(g.province)+" · "+clean(g.name),{sticky:true});l.on("click",()=>choose(g.id));}});}
  catch(e){if(ticket===id&&st.tab==="geo"&&$("map"))$("map").innerHTML=msg("No se pudo cargar la geometría; la lista de autoridades sigue disponible.");}
 }
 function drawActors(){
  $("power-panel").innerHTML='<section class="paper power-paper"><h2>Organizaciones y corrientes</h2><div class="tools">'+sel("power-family","Familia política",Object.fromEntries([["","Todas"],...new Set(actors.map(a=>a.family))].map(x=>Array.isArray(x)?x:[x,x])),"")+sel("power-kind","Tipo",Object.fromEntries([["","Todos"],...new Set(actors.map(a=>a.kind))].map(x=>Array.isArray(x)?x:[x,x])),"")+'<label>Buscar<input id="power-actor-q" placeholder="Nombre o referente"></label></div><div id="power-actors"></div><p class="footnote">Tipología editorial y relevamiento no exhaustivo. Los referentes son públicos y no constituyen una nómina oficial de afiliados.</p></section>';
  function filter(){const f=$("power-family").value,k=$("power-kind").value,q=norm($("power-actor-q").value);let a=actors.filter(a=>(!f||a.family===f)&&(!k||a.kind===k)&&norm(a.name+" "+a.figures).includes(q));$("power-actors").innerHTML='<p>'+a.length+' espacios relevados</p><div class="power-actors">'+a.map(a=>'<article class="power-actor" style="--family:'+powerColors[a.family]+'"><div class="eyebrow">'+clean(a.kind)+' · '+clean(a.family)+'</div><h3>'+clean(a.name)+'</h3><b>'+clean(a.figures)+'</b><p>'+clean(a.note)+'</p><small>'+date(a.date)+' · '+link(a.source,"Fuente")+'</small></article>').join("")+'</div>';}
  for(let k of ["power-family","power-kind","power-actor-q"])$(k).oninput=filter;filter();
 }
 function drawRelations(){
  $("power-panel").innerHTML='<section class="paper power-paper"><h2>Relaciones públicas documentadas</h2><p>Los vínculos son eventos fechados, no un grafo de afinidad permanente. Las hipótesis de prensa se distinguen de los acuerdos anunciados.</p>'+sel("power-relation-type","Tipo",Object.fromEntries([["","Todos"],...new Set(relations.map(r=>r.type))].map(x=>Array.isArray(x)?x:[x,x])),"")+'<div id="power-relations"></div><button id="power-rel-csv">Exportar registro CSV ↓</button></section>';
  function filter(){let t=$("power-relation-type").value,a=relations.filter(r=>!t||r.type===t).sort((a,b)=>b.date.localeCompare(a.date));$("power-relations").innerHTML=a.map(r=>'<article class="power-relation"><time>'+date(r.date)+'</time><div class="power-edge"><b>'+clean(r.from_)+'</b><span>↔</span><b>'+clean(r.to)+'</b></div><div class="eyebrow">'+clean(r.type)+'</div><p>'+clean(r.note)+'</p>'+link(r.source,"Consultar fuente")+'</article>').join("");}
  $("power-relation-type").onchange=filter;filter();
  $("power-rel-csv").onclick=()=>download("relaciones-"+j,[["fecha","actor_1","tipo","actor_2","nota","fuente"],...relations.map(r=>[r.date,r.from_,r.type,r.to,r.note,r.source])]);
 }
 root.querySelectorAll("[data-power-tab]").forEach(b=>b.onclick=()=>{st.tab=b.dataset.powerTab;draw();});draw();
}
function powerHemi(bs,n){
 const rows=Math.max(3,Math.round(Math.sqrt(n/4))),gap=94/rows,radii=Array.from({length:rows},(_,i)=>60+gap*(i+.5)),sum=radii.reduce((a,b)=>a+b,0);let s=0;
 const points=radii.flatMap(r=>{let from=Math.round(s*n/sum);s+=r;let count=Math.round(s*n/sum)-from;return Array.from({length:count},(_,i)=>({r,ang:Math.PI*(i+.5)/count}));}).sort((a,b)=>a.ang-b.ang);
 const seats=bs.flatMap((b,i)=>Array.from({length:b.seats},()=>[b.name,blockColor(b.name,i)]));
 return '<svg role="img" aria-label="Hemiciclo: '+n+' bancas" viewBox="0 0 340 174">'+points.map(({r,ang},i)=>'<circle cx="'+(170-r*Math.cos(ang))+'" cy="'+(167-r*Math.sin(ang))+'" r="'+Math.min(gap*.36,Math.PI*r/(Math.ceil(n/rows)*2.6),10)+'" fill="'+seats[i][1]+'"><title>'+clean(seats[i][0])+'</title></circle>').join("")+'</svg>';
}
