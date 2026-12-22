"use strict";
let publicPolls=[], personalPolls=[], pollLoad, pollError="", pollState={};
const POLLKEY="ae27-polls-v2";
function readPersonal(){
  try {const a=JSON.parse(localStorage.getItem(POLLKEY)||"[]");return a.map(Polls.validate);}
  catch {return [];}
}
function writePersonal(a){
  localStorage.setItem(POLLKEY,JSON.stringify(a));
  personalPolls=a;
}
function allPolls(){return [...publicPolls,...personalPolls];}
async function getPolls(){
  if(!pollLoad) pollLoad=fetch("data/encuestas.json").then(r=>{if(!r.ok)throw Error("No se pudo cargar la base pública.");return r.json();}).then(a=>{publicPolls=a.map(Polls.validate);}).catch(e=>{pollError=e.message;pollLoad=null;});
  await pollLoad;
}
const pollColors={"Javier Milei":"#7553a1","La Libertad Avanza":"#7553a1","Axel Kicillof":"#2481b6","Peronismo":"#2481b6","Fuerza Patria":"#2481b6","Sergio Massa":"#1695a1","Patricia Bullrich":"#b18421","PRO":"#b18421","Jorge Macri":"#b18421","Myriam Bregman":"#b94448","Frente de Izquierda":"#b94448","Leandro Santoro":"#2481b6","Indecisos":"#848a8d","Blanco/nulo":"#adb2b4"};
const pcolor=k=>pollColors[k]||"hsl("+([...k].reduce((a,c)=>a+c.charCodeAt(0),0)*137%360)+" 48% 39%)";
const pnum=n=>n==null?"—":n.toLocaleString("es-AR",{maximumFractionDigits:2});
const pdate=s=>date(s);
const pperiod=p=>p.datePrecision==="month" ? p.start.slice(0,7).split("-").reverse().join("/")+" (mes)" : pdate(p.start)+" – "+pdate(p.end);
const pbasis=b=>b==="validos"?"Votos válidos":"Total de entrevistados";
function pjson(filename,obj){
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(obj,null,2)],{type:"application/json"}));a.download=filename+".json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);
}
async function observatory(){
  const id=ticket, j=J;
  const regional={N:"Elecciones presidenciales y renovación del Congreso",C:"Jefatura de Gobierno, Legislatura y juntas comunales",P:"Gobernación, Legislatura provincial y gobiernos municipales"};
  root.innerHTML='<div class="hero obshero"><div><div class="eyebrow">Observatorio permanente · Edición 2.2 · 22/12/2026</div><h1>Argentina en las urnas.</h1><p>'+regional[J]+'. Seguí el proceso electoral desde la formación de la oferta hasta el recuento.</p><div class="flex"><a class="obsbtn" href="#encuestas">Explorar encuestas →</a><a href="#inicio">Abrir atlas territorial →</a></div></div><img src="grabado.webp" alt="Congreso Nacional y Casa Rosada"></div>'+
  (!off()?'<div class="hint" id="hint"><button id="start">¿Primera visita? <u>Recorrido breve</u></button><button id="dismiss">No volver a mostrar ×</button></div>':'')+
  '<div class="obsstrip"><div><small>ETAPA</small><strong>Pre-electoral</strong></div><div><small>ÁMBITO</small><strong>'+modes[J]+'</strong></div><div><small>ESTUDIOS RELEVADOS</small><strong id="obs-count">…</strong></div><div><small>ARCHIVO</small><strong>2019–2025</strong></div></div>'+
  '<div class="obsgrid"><section class="paper"><div class="eyebrow">Monitor institucional</div><h2>El proceso político</h2><div class="obsevent"><time>16 DIC 2026</time><div><h3>Reforma electoral sancionada</h3><p>Diputados aprobó definitivamente la reforma con 139 votos afirmativos, 113 negativos y una abstención. Incluye la suspensión transitoria de las PASO, ficha limpia, BUP y parlamentarios del Mercosur.</p><small>'+link("https://www.hcdn.gob.ar/prensa/noticia/DIPUTADOS-CONVIRTIO-EN-LEY-LA-REFORMA-ELECTORAL-INTEGRAL-Y-APROBO-LA-LEY-DE-DEFENSA-DE-LA-SOBERANIA-NACIONAL/","Cámara de Diputados · sanción legislativa")+'</small></div></div><div class="obsevent"><time>2027</time><div><h3>Calendarios en construcción</h3><p>La convocatoria, las alianzas y las listas necesitan confirmación oficial por jurisdicción. Consultá los desdoblamientos relevados.</p><a href="#agenda">Ver calendario y mapa →</a></div></div><div class="obsevent"><time>EN CURSO</time><div><h3>Configuración de la oferta</h3><p>Seguimiento de nombres mencionados públicamente, sin confundirlos con listas oficializadas.</p><a href="#personas">Ver precandidaturas →</a></div></div></section><section class="paper"><div class="eyebrow">Opinión pública · '+modes[j]+'</div><h2>Últimos datos</h2><div id="obs-polls">Cargando fuentes…</div><a href="#encuestas">Ver comparador, fichas y tendencias →</a></section></div>'+
  '<h2 class="obs-section-title">Herramientas de investigación</h2><div class="obslinks">'+[
    ["poder","Mapa del poder","Composición, autoridades, partidos y corrientes."],["dinamica","Dinámica del poder","Evolución de bloques, pases, votaciones y poder local."],["precision","Auditoría de encuestas","Errores históricos, sensibilidad y calibración retrospectiva."],["inicio","Atlas del voto","Mapas históricos, intensidad y participación."],["bancas","Laboratorio de bancas","Simulá reglas y composición electoral."],["archivo","Archivo electoral","Resultados por cargo, mesa y territorio."],["mesas","Mesa de escrutinio","Importá cortes y controlá la carga."],["personas","Actores políticos","Explorá las menciones y sus fuentes."],["encuestas","Opinión pública","Compará y cargá relevamientos propios."]
  ].map(([p,t,d])=>'<a class="paper" href="#'+p+'"><h3>'+t+' <span>↗</span></h3><p>'+d+'</p></a>').join("")+'</div>';
  if($("start")){$("start").onclick=()=>guide();$("dismiss").onclick=hideGuide;}
  await getPolls();if(ticket!==id)return;
  const rows=publicPolls.filter(p=>p.j===j).sort((a,b)=>b.end.localeCompare(a.end));
  $("obs-count").textContent=new Set(rows.map(p=>p.firm+p.start+p.end)).size;
  const sc=new Set(),recent=rows.filter(p=>!sc.has(p.scenario)&&sc.add(p.scenario)).slice(0,3);
  $("obs-polls").innerHTML=recent.length?recent.map(p=>'<article class="obs-poll"><small>'+clean(p.firm)+' · '+(p.datePrecision==="month"?pperiod(p):pdate(p.end))+'</small><h3>'+clean(p.scenario)+'</h3>'+Polls.keys(p).sort((a,b)=>p.values[b]-p.values[a]).slice(0,2).map(k=>'<div class="pollbarlabel"><span>'+clean(k)+'</span><b>'+pnum(p.values[k])+'%</b></div><div class="polltrack"><i style="width:'+p.values[k]+'%;background:'+pcolor(k)+'"></i></div>').join("")+'</article>').join(""):msg(pollError||"Sin estudios públicos cargados para esta jurisdicción.");
}
async function pollsPage(){
  let id=ticket,j=J;
  personalPolls=readPersonal();
  root.innerHTML=subtitle("Observatorio de opinión pública · "+modes[J],"Encuestas electorales","Series de intención de voto, escenarios y fichas técnicas. Compará mediciones, revisá su incertidumbre y agregá tus propios estudios.")+'<p role="status">Cargando estudios…</p>';
  await getPolls();
  if(ticket!==id)return;
  const rows=allPolls().filter(p=>p.j===j);
  let st=pollState[j]??={office:({N:"N1",C:"C4",P:"P4"})[j],scenario:"",basis:"total",include:true,window:90,weighted:true,search:""};
  if(!st.scenario){
    const list=rows.filter(p=>p.office===st.office&&p.basis===st.basis);
    st.scenario=j==="N"&&list.some(p=>p.scenario==="Balotaje · Milei vs. Kicillof")?"Balotaje · Milei vs. Kicillof":list[0]?.scenario||"";
  }
  root.innerHTML=subtitle("Observatorio de opinión pública · "+modes[J],"Encuestas electorales","Comparador de estudios publicados y propios. Corte editorial 22/12/2026. Los datos no constituyen resultados electorales.")+
  '<div class="polltop"><div class="flex"><button class="primary" id="poll-add">+ Cargar estudio propio</button><button id="poll-import">Importar JSON</button><button id="poll-backup">Exportar mis estudios</button><a href="#precision">Auditar precisión histórica →</a><input id="poll-file" type="file" accept=".json" hidden></div><small>Los estudios propios se guardan en este navegador. Exportalos para conservarlos o compartirlos; no se publican automáticamente.</small><div id="poll-feedback" role="status"></div></div>'+
  (pollError?msg(pollError):"")+'<section class="paper"><div class="tools pollfilters">'+sel("poll-office","Cargo",codes(),st.office)+sel("poll-basis","Denominador",{total:"Total entrevistado",validos:"Votos válidos"},st.basis)+'<label>Escenario<select id="poll-scenario"></select></label><label>Buscar consultora<input id="poll-search" placeholder="Todas" value="'+clean(st.search)+'"></label><label class="inline"><input type="checkbox" id="poll-own" '+(st.include?"checked":"")+'> Incluir propios</label></div><div id="poll-results"></div></section>'+
  '<section class="paper pollmethod"><h2>Cómo interpretarlo</h2><p><b>Margen informado:</b> se reproduce el publicado por cada consultora en puntos porcentuales. En cuotas o diseños no informados no equivale necesariamente a un intervalo de confianza. Una diferencia entre dos candidatos no se evalúa comparándola mecánicamente con el margen individual.</p><p><b>Comparabilidad:</b> no se mezclan cargos, jurisdicciones, denominadores ni escenarios. Los guiones indican datos no publicados, nunca cero. Si cambian las opciones de una pregunta, no se agrega hasta contar con una oferta idéntica. Los cruces de balotaje permiten comparar dos candidatos aunque falte desagregar el residual.</p><p><b>Estimación:</b> una ola por consultora (la más reciente), ponderación opcional por actualidad (vida media de 30 días) y raíz del tamaño muestral (tope 4.000; referencia 1.000 si falta). La banda muestra el mínimo y máximo de los valores publicados ampliados por los márgenes informados. Es una envolvente descriptiva, no intervalo de predicción ni probabilidad de victoria. El error no muestral y el cambio de opinión futuro pueden ser mayores.</p><p><b>Curvas:</b> regresión local lineal con ventana tricúbica adaptable, al menos tres fechas distintas, raíz del tamaño de muestra limitada y ajuste por repetición de encuestadora. Se muestran solo para ofertas comparables y no se proyectan al futuro. Los estudios de fecha mensual se listan sin inventar un día de campo.</p></section>';
  function filters(){
    const optionsList=[...new Set(rows.filter(p=>p.office===st.office&&p.basis===st.basis&&(st.include||!personalPolls.includes(p))).map(p=>p.scenario))].sort();
    if(st.scenario!=="*"&&!optionsList.includes(st.scenario))st.scenario=optionsList[0]||"";
    $("poll-scenario").innerHTML=options(Object.fromEntries([["*","Todos · cuadro general"],...optionsList.map(s=>[s,s])]),st.scenario)||'<option value="">Sin estudios</option>';
  }
  function draw(){
    let a=rows.filter(p=>p.office===st.office&&p.basis===st.basis&&(st.scenario==="*"||p.scenario===st.scenario)&&(st.include||!personalPolls.includes(p))&&norm(p.firm).includes(norm(st.search))).sort((a,b)=>b.end.localeCompare(a.end)||a.firm.localeCompare(b.firm));
    pollResults(a,st,draw);
  }
  filters();draw();
  $("poll-office").onchange=e=>{st.office=e.target.value;filters();draw();};
  $("poll-basis").onchange=e=>{st.basis=e.target.value;filters();draw();};
  $("poll-scenario").onchange=e=>{st.scenario=e.target.value;draw();};
  $("poll-search").oninput=e=>{st.search=e.target.value;draw();};
  $("poll-own").onchange=e=>{st.include=e.target.checked;filters();draw();};
  $("poll-add").onclick=()=>pollForm(null);
  $("poll-backup").onclick=()=>pjson("mis-encuestas-atlas",personalPolls);
  $("poll-import").onclick=()=>$("poll-file").click();
  $("poll-file").onchange=async e=>{
    try{
      if(!e.target.files[0])return;
      if(e.target.files[0].size>5e6)throw Error("Archivo demasiado grande (máximo 5 MB).");
      let raw=JSON.parse(await e.target.files[0].text());
      if(!Array.isArray(raw)||raw.length>1000)throw Error("Se espera una lista JSON de hasta 1000 estudios.");
      const items=raw.map(Polls.validate);
      const known=new Map(personalPolls.map(p=>[p.id,p]));
      for(const p of items){if(publicPolls.some(q=>q.id===p.id))throw Error("Identificador de estudio público reservado.");if(known.has(p.id)&&JSON.stringify(known.get(p.id))!==JSON.stringify(p))throw Error("Identificador ya usado por un estudio distinto.");known.set(p.id,p);}
      writePersonal([...known.values()]);pollsPage();
    }catch(err){$("poll-feedback").textContent="Importación rechazada: "+err.message;}
    e.target.value="";
  };
}
function pollResults(a,st,draw){
  if(!a.length){$("poll-results").innerHTML=msg("Todavía no hay mediciones para esta combinación. Podés cargar un estudio propio o elegir otro escenario.");return;}
  let cols=[...new Set(a.flatMap(p=>Object.keys(p.values)))].sort((x,y)=>Number(Polls.residual.has(x))-Number(Polls.residual.has(y))||Math.max(...a.map(p=>p.values[y]??0))-Math.max(...a.map(p=>p.values[x]??0)));
  let mixed=st.scenario==="*";
  let agg=mixed?null:Polls.aggregate(a,st.weighted,st.window);
  const groups=Polls.trendGroups(a);
  $("poll-results").innerHTML='<div class="pollsummary"><div><strong>'+a.length+'</strong><span>Mediciones</span></div><div><strong>'+new Set(a.map(p=>p.firm)).size+'</strong><span>Consultoras</span></div><div><strong>'+(a[0].datePrecision==="month"?pperiod(a[0]):pdate(a[0].end))+'</strong><span>Último fin de campo</span></div></div>'+
  (mixed?msg("Vista general de todos los escenarios. Elegí uno específico para ver su evolución y estimación."):'<div class="pollsec"><h2>Seguimiento temporal</h2><p class="muted">Cada punto es una medición. Las barras verticales muestran el margen publicado. Las curvas suavizadas reflejan la tendencia cambiante de cada serie comparable.</p><div class="tools mini">'+sel("poll-curve","Suavizado",{"21":"21 días · sensible","45":"45 días · equilibrado","75":"75 días · estable"},45)+sel("poll-fit","Oferta para la curva",Object.fromEntries([["none","Solo puntos"],...groups.map((g,i)=>[String(i),g.length+" mediciones · "+Polls.keys(g[0]).join(" / ")])]),groups.length?"0":"none")+'</div><div class="polllegend">'+cols.filter(k=>!Polls.residual.has(k)).map(k=>'<label class="inline"><input type="checkbox" class="poll-line" value="'+clean(k)+'" checked>'+dot(pcolor(k))+clean(k)+'</label>').join("")+'</div><canvas id="poll-chart" width="1080" height="340" role="img" aria-label="Gráfico de encuestas por fecha, con datos completos en la tabla inferior"></canvas><p class="footnote">Curva de regresión local (tricúbica, ponderada por muestra); no extrapola. Se necesitan al menos tres fechas y la misma oferta. Los puntos restantes conservan su valor original; los estudios con solo mes no se grafican ni agregan.</p></div>'+
  '<div class="pollsec"><div class="spread"><h2>Estimación agregada</h2><div class="tools mini">'+sel("poll-weight","Método",{weighted:"Ponderado",equal:"Igual por consultora"},st.weighted?"weighted":"equal")+sel("poll-window","Ventana",{30:"30 días",60:"60 días",90:"90 días",180:"180 días"},st.window)+'</div></div>'+
  (agg?'<p>'+agg.count+' consultoras · última ola por empresa · ventana hasta '+pdate(agg.last)+'. '+(agg.missingMargin?agg.missingMargin+' sin margen informado. ':'')+'No es pronóstico del resultado 2027.</p>'+agg.entries.map(e=>'<div class="aggrow"><b>'+clean(e.k)+'</b><div class="aggtrack"><i style="left:'+e.low+'%;width:'+(e.high-e.low)+'%;background:'+pcolor(e.k)+'"></i><span style="left:'+e.mean+'%;background:'+pcolor(e.k)+'" title="Media"></span></div><strong>'+pnum(e.mean)+'%</strong><small>'+pnum(e.low)+'–'+pnum(e.high)+'%</small></div>').join("")+'<details><summary>Estudios incluidos y ponderaciones</summary>'+agg.selected.map((p,i)=>'<p>'+clean(p.firm)+' · '+(p.datePrecision==="month"?pperiod(p):pdate(p.end))+' · '+pnum(agg.weights[i]*100)+'%</p>').join("")+'</details>':msg("No hay al menos dos consultoras comparables dentro de esta selección. Se conserva el cuadro descriptivo sin promedio para evitar combinar ofertas incompatibles o estudios incompletos."))+'</div>')+
  '<div class="pollsec"><div class="spread"><h2>Cuadro comparativo</h2><button id="poll-csv">Descargar CSV</button></div><p class="muted">Orden cronológico por fin de campo. El color marca los dos valores más altos entre candidaturas o espacios informados. La ventaja es descriptiva.</p><div class="polltable" tabindex="0" aria-label="Tabla desplazable de encuestas"><table><thead><tr><th>Estudio / fuente</th>'+(mixed?'<th>Escenario</th>':"")+'<th>Campo</th><th>n</th><th>± pp</th>'+cols.map(k=>'<th>'+dot(pcolor(k))+clean(k)+'</th>').join("")+'<th>Ventaja</th><th>Ficha</th></tr></thead><tbody>'+
  a.map((p,i)=>{
    let k=Polls.keys(p).sort((x,y)=>p.values[y]-p.values[x]);let diff=k.length>1?p.values[k[0]]-p.values[k[1]]:null;
    return '<tr><th><button class="poll-open" data-p="'+i+'">'+clean(p.firm)+'</button><small>'+clean(personalPolls.includes(p)?"Propia · local":p.kind)+'</small></th>'+(mixed?'<td>'+clean(p.scenario)+'</td>':'')+'<td>'+(p.datePrecision==="month"?pperiod(p):pdate(p.start)+'<br>'+pdate(p.end))+'</td><td>'+pnum(p.n)+'</td><td>'+(p.moe===null?"—":"±"+pnum(p.moe))+'</td>'+cols.map(c=>'<td class="'+(c===k[0]?"pollwinner":c===k[1]?"pollsecond":"")+'" '+(c===k[0]||c===k[1]?'style="--pc:'+pcolor(c)+'"':'')+'>'+ (Object.hasOwn(p.values,c)?pnum(p.values[c])+"%":"—")+'</td>').join("")+'<td>'+pnum(diff)+(diff===null?"":" pp")+'</td><td><button data-p="'+i+'">Ver</button></td></tr>';
  }).join("")+'</tbody></table></div><p class="footnote">Datos parciales cuando el medio omite respuestas. Los estudios con márgenes no informados quedan visibles sin barras de error.</p></div>';
  const chart=()=>{
    const selected=[...root.querySelectorAll(".poll-line:checked")].map(x=>x.value);
    const i=$("poll-fit")?.value;pollChart(a,selected,i==="none"?[]:groups[+i]||[],+($("poll-curve")?.value||45));
  };
  if(!mixed){chart();$("poll-fit").onchange=chart;$("poll-curve").onchange=chart;}root.querySelectorAll(".poll-line").forEach(x=>x.onchange=chart);
  if($("poll-weight"))$("poll-weight").onchange=e=>{st.weighted=e.target.value==="weighted";draw();};
  if($("poll-window"))$("poll-window").onchange=e=>{st.window=+e.target.value;draw();};
  root.querySelectorAll("[data-p]").forEach(b=>b.onclick=()=>pollDetail(a[+b.dataset.p]));
  $("poll-csv").onclick=()=>download("encuestas-"+J,[["consultora","jurisdiccion","cargo","escenario","base","campo_desde","campo_hasta","precision_fecha","n","margen_pp","confianza","metodo","diseno","fuente",...cols],...a.map(p=>[p.firm,p.j,p.office,p.scenario,p.basis,p.start,p.end,p.datePrecision,p.n,p.moe,p.confidence,p.method,p.design,p.source,...cols.map(k=>p.values[k])])]);
}
function pollChart(a,cols,fit=[],bandwidth=45){
  a=a.filter(p=>p.datePrecision!=="month");
  const c=$("poll-chart"), ctx=c.getContext("2d"), w=c.width,h=c.height, left=64,right=35,top=25,bottom=52;
  ctx.clearRect(0,0,w,h);ctx.font="17px system-ui";ctx.fillStyle="#50677a";ctx.strokeStyle="#d6dedf";ctx.lineWidth=1;
  if(!a.length){ctx.fillText("No hay fechas exactas de campo para graficar.",64,80);return;}
  let end=a.map(p=>Date.parse(p.end)),lo=Math.min(...end),hi=Math.max(...end),spread=Math.max(864e5,hi-lo);
  let x=t=>left+35+(t-lo+(hi===lo?spread/2:0))/spread*(w-left-right-70);
  let curves=cols.map(k=>[k,Polls.trend(fit,k,bandwidth)]);
  let max=Math.min(100,Math.max(50,Math.ceil(Math.max(0,...a.flatMap(p=>cols.map(k=>(p.values[k]??0)+(p.moe??0))),...curves.flatMap(([,a])=>a.filter(Boolean).map(p=>p.v)))/10)*10));
  const y=v=>top+(1-v/max)*(h-top-bottom);
  for(let v=0;v<=max;v+=10){ctx.beginPath();ctx.moveTo(left,y(v));ctx.lineTo(w-right,y(v));ctx.stroke();ctx.fillText(v+"%",8,y(v)+5);}
  const ticks=[...new Set(end)].sort((a,b)=>a-b);let lx=-100;for(let t of ticks){if(x(t)-lx<100)continue;lx=x(t);ctx.fillStyle="#50677a";ctx.textAlign="center";ctx.fillText(new Date(t).toISOString().slice(5,10).split("-").reverse().join("/"),x(t),h-20);}
  ctx.textAlign="left";
  // Curves behind the original observations; fit only identical offers.
  for(let [k,line] of curves){ctx.strokeStyle=pcolor(k);ctx.lineWidth=3.6;ctx.lineJoin="round";ctx.lineCap="round";ctx.beginPath();let open=false;
    for(let p of line){if(!p){open=false;continue;}const X=x(p.t),Y=y(Math.min(max,p.v));if(open)ctx.lineTo(X,Y);else{ctx.moveTo(X,Y);open=true;}}
    ctx.stroke();
  }
  for(let k of cols){for(let p of a){if(!Object.hasOwn(p.values,k))continue;let X=x(Date.parse(p.end)),v=p.values[k],Y=y(v);ctx.strokeStyle=pcolor(k);ctx.fillStyle=pcolor(k);ctx.lineWidth=2;if(p.moe!==null){let l=y(Math.max(0,v-p.moe)),u=y(Math.min(max,v+p.moe));ctx.beginPath();ctx.moveTo(X,l);ctx.lineTo(X,u);ctx.moveTo(X-5,l);ctx.lineTo(X+5,l);ctx.moveTo(X-5,u);ctx.lineTo(X+5,u);ctx.stroke();}ctx.beginPath();ctx.arc(X,Y,5.5,0,Math.PI*2);ctx.fill();}}
}
function pollDetail(p){
  let own=personalPolls.includes(p);
  show('<div class="eyebrow">'+clean(own?"ESTUDIO PROPIO · LOCAL":p.kind)+'</div><h2>'+clean(p.firm)+'</h2><p>'+clean(names[p.office])+' · '+clean(p.scenario)+'</p><dl class="pollfacts">'+[["Campo",pperiod(p)],["Muestra",pnum(p.n)],["Margen informado",p.moe===null?"No informado":"±"+pnum(p.moe)+" pp"],["Confianza declarada",p.confidence===null?"No informada":pnum(p.confidence)+"%"],["Método",p.method],["Diseño",p.design],["Base",pbasis(p.basis)]].map(([k,v])=>'<dt>'+k+'</dt><dd>'+clean(v)+'</dd>').join("")+'</dl><p>'+clean(p.note)+'</p><p>'+(p.source?link(p.source,"Consultar fuente"):"Sin enlace publicado")+'</p><h3>Resultados informados</h3>'+Object.entries(p.values).sort((a,b)=>b[1]-a[1]).map(([k,v])=>'<div class="pollbarlabel"><span>'+clean(k)+'</span><b>'+pnum(v)+'%</b></div><div class="polltrack"><i style="width:'+v+'%;background:'+pcolor(k)+'"></i></div>').join("")+(own?'<div class="flex" style="margin-top:18px"><button id="poll-edit">Editar</button><button id="poll-delete">Eliminar estudio local</button></div>':""));
  if(own){$("poll-edit").onclick=()=>pollForm(p);$("poll-delete").onclick=()=>{if(confirm("¿Eliminar este estudio propio?")){try{writePersonal(personalPolls.filter(x=>x.id!==p.id));modal.close();pollsPage();}catch(e){alert(e.message);}}};}
}
function pollForm(p){
  const old=p||{},st=pollState[J]||{};
  const dateNow=new Date().toLocaleDateString("sv-SE",{timeZone:"America/Argentina/Buenos_Aires"});
  const valueText=Object.entries(old.values||{}).map(([k,v])=>k+";"+v).join("\n");
  show('<div class="eyebrow">ARCHIVO PERSONAL</div><h2>'+(p?"Editar estudio":"Cargar estudio propio")+'</h2><p>Ingresá porcentajes tal como se publicaron. No incluyas datos personales de encuestados.</p><form id="poll-form"><div class="pollformgrid">'+sel("f-j","Jurisdicción",modes,old.j||J)+sel("f-office","Cargo",codes(),old.office||st.office)+text("f-firm","Consultora / equipo",old.firm||"")+text("f-scenario","Escenario (nombre exacto de la comparación)",old.scenario||(st.scenario==="*"?"":st.scenario)||"")+sel("f-basis","Denominador",{total:"Total entrevistado",validos:"Votos válidos"},old.basis||st.basis)+sel("f-precision","Precisión de fecha",{day:"Días de campo",month:"Solo mes"},old.datePrecision||"day")+text("f-start","Inicio del campo",old.start||dateNow,"date")+text("f-end","Fin del campo",old.end||dateNow,"date")+text("f-n","Muestra n (opcional)",old.n??"","number")+text("f-moe","Margen informado en pp (opcional)",old.moe??"","number")+text("f-conf","Confianza % (opcional)",old.confidence??"","number")+sel("f-design","Diseño muestral",{"no informado":"No informado","probabilístico":"Probabilístico","no probabilístico":"No probabilístico"},old.design||"no informado")+text("f-method","Modalidad y método",old.method||"")+text("f-source","URL de informe (opcional)",old.source||"","url")+'</div><label>Resultados: una línea por respuesta (nombre;porcentaje)<textarea rows="7" id="f-values" placeholder="Lista A;35,2\nLista B;31,8\nIndecisos;33">'+clean(valueText)+'</textarea></label><label>Notas metodológicas<textarea rows="3" id="f-note">'+clean(old.note||"")+'</textarea></label><p class="footnote">Si es un balotaje usá el nombre exacto del escenario existente y las mismas opciones. El resto queda separado si cambia la pregunta. Vacío significa no informado.</p><p id="f-error" role="alert"></p><button type="submit" class="primary">Guardar en este navegador</button></form>');
  $("f-moe").step=$("f-conf").step="any";
  function changeOffice(){const j=$("f-j").value;let o=Object.fromEntries(Object.entries(names).filter(([k])=>k[0]===j));$("f-office").innerHTML=options(o,old.office||st.office);}
  $("f-j").onchange=changeOffice;changeOffice();
  $("poll-form").onsubmit=e=>{
    e.preventDefault();
    try{
      const val=id=>$(id).value.trim(), num=id=>val(id)===""?null:Number(val(id));
      const values=Object.create(null);
      for(let l of val("f-values").split(/\r?\n/)){if(!l.trim())continue;let s=l.split(";");if(s.length!==2||!s[1].trim()||Object.hasOwn(values,s[0].trim()))throw Error("Revisá el formato nombre;porcentaje y las opciones repetidas.");values[s[0].trim()]=Number(s[1].trim().replace(",","."));}
      let obj=Polls.validate({id:old.id||"local-"+(crypto.randomUUID?.()||Date.now()),j:val("f-j"),office:val("f-office"),firm:val("f-firm"),scenario:val("f-scenario"),basis:val("f-basis"),datePrecision:val("f-precision"),start:val("f-start"),end:val("f-end"),n:num("f-n"),moe:num("f-moe"),confidence:num("f-conf"),method:val("f-method"),design:val("f-design"),source:val("f-source"),values,note:val("f-note"),kind:"Propia"});
      writePersonal([...personalPolls.filter(x=>x.id!==obj.id),obj]);
      pollState[obj.j]={office:obj.office,scenario:obj.scenario,basis:obj.basis,include:true,window:90,weighted:true,search:""};
      modal.close();if(J!==obj.j)switchJ(obj.j);else pollsPage();
    }catch(err){$("f-error").textContent=err.message;}
  };
}
