const $=(s,r=document)=>r.querySelector(s), esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const nf=(v,d=0)=>Number(v).toLocaleString('es-ES',{minimumFractionDigits:d,maximumFractionDigits:d,useGrouping:'always'});
const pc=(v,d=1)=>nf(v*100,d)+' %', eur=(v,d=0)=>nf(v,d)+' €', mill=v=>v>=1e9?nf(v/1e6)+' M€':nf(v/1e6,1)+' M€', uno=p=>'1 entre '+nf(1/p);
const fe=(s,o={day:'numeric',month:'short',year:'numeric'})=>new Date(s+'T12:00').toLocaleDateString('es-ES',o);
const TOT=2118760, PB=1/139838160, IA=[27,29,31,33,35,37,39,41,43,45,47,49];
const C=(n,k)=>{if(k<0||k>n)return 0;let r=1;for(let i=1;i<=k;i++)r=r*(n-k+i)/i;return Math.round(r)};
let S,F,P,M,A,MAPA,pais='';
const ES='<svg aria-hidden="true"><use href="#est"/></svg>', BAN={España:'🇪🇸',Francia:'🇫🇷','Reino Unido':'🇬🇧',Portugal:'🇵🇹',Bélgica:'🇧🇪',Suiza:'🇨🇭',Austria:'🇦🇹',Irlanda:'🇮🇪',Luxemburgo:'🇱🇺'};
const bolas=(n,e,cl='',mal)=>`<div class="bolas ${cl===1?'mini':cl}">${n.map((x,i)=>`<span class="bo ${mal&&mal(x)?'no':''}" style="--i:${i}" ${mal&&mal(x)?'title="No es de este grupo"':''}>${x}</span>`).join('')}${(e||[]).map((x,i)=>`<span class="bo e" style="--i:${i+n.length}" title="Estrella ${x}">${ES}<b>${x}</b></span>`).join('')}</div>`;
const suma=n=>n.reduce((a,b)=>a+b,0);
const clase=n=>{let r=[0,0,0,0];n.forEach(x=>r[(x>25?2:0)+(x%2)]++);return r};
const popu=n=>n.reduce((a,x)=>a*A.popularidad.num[x-1],1);
const popE=e=>(A.popularidad.estrellas[e.join('-')]||[1])[0];
/* Cuánta gente juega una combinación, siempre comparada con una combinación media (100 personas) */
const mas=v=>{const d=Math.round((v-1)*100);return d?`${d>0?'+':'−'}${nf(Math.abs(d))} %`:'Igual'};
const cien=v=>`${nf(v*100)} personas por cada 100 en una combinación media`;
const gente=v=>`<span>Gente que la juega</span><b>${mas(v)}</b><span>${cien(v)}</span>`;
const menos=v=>v<1?nf((1-v)*100)+' % menos de gente':nf((v-1)*100)+' % más de gente';
/* Tablas: las cabeceras ordenan todas las filas, también las que no caben en pantalla.
   op.sort=false: lista de texto sin orden posible. op.max: filas visibles. op.ini: columna por la que ya viene ordenada (de mayor a menor) */
const TAB=new Map();let tid=0;
const limpio=v=>String(v).replace(/<small>.*?<\/small>/g,'').replace(/<[^>]*>/g,'').replace(/&nbsp;|\u00a0/g,' ').trim();
const cuerpo=t=>t.F.slice(0,t.max).map(f=>`<tr class="${f.c}">${f.d.map((v,j)=>`<td class="${t.n[j]?'n':''}">${v}</td>`).join('')}</tr>`).join('');
const tabla=(cab,filas,cl,op=1)=>{if(op===false)op={sort:false};const t={n:cab.map(c=>c[0]=='#'),max:op.max||1e9,F:filas.map((d,i)=>({d,i,c:cl?cl(i)||'':''}))},id=++tid;TAB.set(id,t);
 return `<div class="tw"><table data-t-id="${id}"><thead><tr>${cab.map((c,j)=>{const x=c.replace(/^#/,''),o=op.sort!==false&&filas.length>1&&!filas.every(f=>/class="pr1/.test(f[j]));return `<th class="${t.n[j]?'n':''}" ${op.ini===j?'aria-sort="descending"':''}>${o?`<button class="ord" title="Ordenar por ${x}">${x}<svg viewBox="0 0 10 14" aria-hidden="true"><path class="su" d="M5 1l4 5H1z"/><path class="ba" d="M5 13L1 8h8z"/></svg></button>`:x}</th>`}).join('')}</tr></thead><tbody>${cuerpo(t)}</tbody></table></div>`};
const MES='ene feb mar abr may jun jul ago sep oct nov dic'.split(' ');
/* Valor de una celda para ordenar: número, probabilidad, fecha o texto; null si no hay dato */
function valorCelda(h,num){h=String(h);const ac=h.match(/class="pt" title="(\d)\+(\d)"/);if(ac)return +ac[1]*10+ +ac[2];
 const bo=[...h.matchAll(/class="bo[^>]*>(\d+)</g)];if(bo.length)return bo.length>1?bo.map(b=>b[1].padStart(2,'0')).join(' '):+bo[0][1];
 if(h.includes('class="chs"'))return (h.match(/data-m=/g)||[]).length;
 const t=limpio(h).replace(/^[^\p{L}\d+−–-]+/u,'');if(!t||/^(–|variable|sin dato|Nunca|Sin acertante)$/.test(t))return null;
 const f=t.match(/^(\d+) (?:de )?([a-z]{3})[a-z]*\.? (?:de )?(\d{4}|\d\d)\b/);if(f)return (+f[3]%100)*1e4+MES.indexOf(f[2])*100+ +f[1];
 if(!num)return t;if(t=='Igual')return 0;
 const q=t.match(/^(1 entre )?([+−-]?)([\d.]+(?:,\d+)?)(.*)$/);if(!q)return null;
 const v=parseFloat(q[3].replace(/\./g,'').replace(',','.'))*(/^[−-]$/.test(q[2])?-1:1)*(/M€/.test(q[4])?1e6:1);return q[1]?1/v:v}
document.addEventListener('click',e=>{const b=e.target.closest('.ord');if(!b)return;const th=b.parentNode,j=th.cellIndex,T=th.closest('table'),t=TAB.get(+T.dataset.tId);
 t.F.forEach(f=>f.v=valorCelda(f.d[j],t.n[j]));const texto=t.F.some(f=>typeof f.v=='string'),sube=th.ariaSort?th.ariaSort=='descending':texto;
 t.F.sort((p,q)=>(q.c=='ref')-(p.c=='ref')||(p.v==null||q.v==null?(p.v==null)-(q.v==null):(texto?String(p.v).localeCompare(String(q.v),'es',{numeric:true}):p.v-q.v)*(sube?1:-1))||p.i-q.i);
 for(const h of th.parentNode.cells)h.removeAttribute('aria-sort');th.ariaSort=sube?'ascending':'descending';T.tBodies[0].innerHTML=cuerpo(t)});

/* Gráficos a medida: f(ancho) se dibuja con el ancho real de su hueco y se vuelve a dibujar si cambia */
const GRAF=new Map;let gid=0;
const graf=(f,min=320)=>{GRAF.set(++gid,[f,min,0]);return `<div class="gv" data-gv="${gid}"></div>`};
const mide=new ResizeObserver(l=>l.forEach(({target:e})=>{const g=GRAF.get(+e.dataset.gv);if(!g)return;if(!e.isConnected){mide.unobserve(e);GRAF.delete(+e.dataset.gv);return}const w=Math.max(g[1],Math.floor(e.clientWidth));if(e.clientWidth&&w!=g[2]){g[2]=w;e.innerHTML=g[0](w)}}));
/* La letra de los gráficos no crece con la pantalla */
const encoge=new ResizeObserver(l=>l.forEach(({target:s})=>{const e=s.clientWidth/s.viewBox.baseVal.width;if(e)s.style.setProperty('--z',Math.min(1,(s.matches('.gr')?1:14/19)/e))}));
new MutationObserver(l=>l.forEach(m=>m.addedNodes.forEach(n=>{if(!n.querySelectorAll)return;[n,...n.querySelectorAll('svg,.gv')].forEach(s=>{if(s.matches('.gv'))mide.observe(s);else if(s.matches('svg.gr,#mapa svg'))encoge.observe(s)})}))).observe(document.documentElement,{childList:true,subtree:true});
/* Gráficos: columnas y barras con detalle al pasar el ratón */
document.addEventListener('mousemove',e=>{const t=e.target.closest?.('[data-t]'),b=$('#tip');if(!t){b.style.opacity=0;return}b.textContent=t.dataset.t;b.style.opacity=1;b.style.left=Math.min(e.clientX+14,innerWidth-b.offsetWidth-8)+'px';b.style.top=Math.max(4,e.clientY-b.offsetHeight-10)+'px'});

const met=id=>A.metodos.find(m=>m.id==id), sim=id=>A.simulacion.metodos[id];
const neto=v=>v>40000?v-(v-40000)*.2:v;
/* Valor esperado de una apuesta, después de impuestos */
function valor(bote,ap,ix){const l=ap*PB*ix,parte=l>1e-9?(1-Math.exp(-l))/l:1;
  // si aciertas con k más, el bote se divide: E[1/(1+K)]
  return {parte,lam:l}}
/* Lo que importa si aciertas: el premio según cuánta gente juega algo parecido y si cobrarías el bote sin repartir */
const PRE=()=>eur(A.reglas.precio,2);
/* fondo de la categoría entre tú y los demás acertantes esperados */
const siAciertas=(c,ix)=>{const x=A.cats.find(x=>x.c==c),l=A.popularidad.apuestas_media*x.p*ix;return x.premio/ix*(1-Math.exp(-l))};
const solo=(ix,ap=A.popularidad.apuestas_media)=>Math.exp(-ap*PB*ix);
const masPremio=k=>Math.round((siAciertas('5+1',sim(k).popularidad)/siAciertas('5+1',sim('azar').popularidad)-1)*100);
/* Puntuación: que salga el método × acertar si sale × lo que cobrarías, frente a lo mismo jugando al azar (100) */
const valorM=k=>{const m=met(k),c=m.combos;return c/TOT*(1/c)*siAciertas('5+1',sim(k).popularidad)},nota=k=>Math.round(valorM(k)/valorM('azar')*100);
/* Si la ganadora cumple el método, probabilidad de que tu apuesta tenga algún premio */
const siSale=k=>A.cats.reduce((a,c)=>{const [n,e]=c.c.split('+').map(Number);return a+A.simulacion.dentro[k][n]*[45,20,1][e]/66},0);
const signoPc=v=>v>=5?`+${v} %`:v<=-5?`−${-v} %`:'Igual';
const barrasPremio=ks=>{const T=ks.map(k=>({k,ix:sim(k).popularidad})).sort((x,y)=>x.ix-y.ix),mx=siAciertas('5+1',T[0].ix);
 return `<div class="rb"><div class="rf gan cabe"><span class="rn">Método</span><span>Con 5 números y 1 estrella</span><span class="n">Frente al azar</span><span class="n">Con 5 números</span><span class="n">Bote para ti solo</span></div>${T.map(({k,ix})=>{const v=siAciertas('5+1',ix);return `<div class="rf gan ${k=='tuyo'?'tu':''}"><span class="rn">${esc(conNum(k))}</span><div class="ra"><div class="rs vu" style="width:${v/mx*100}%"><b>${eur(Math.round(v/1e3)*1e3)}</b></div></div><span class="n g1">${k=='azar'?'–':signoPc(masPremio(k))}</span><span class="n g2">${eur(Math.round(siAciertas('5+0',ix)/100)*100)}</span><span class="n g2">${pc(solo(ix),0)}</span></div>`}).join('')}</div>`};
function proximo(){const d=new Date(S.at(-1).f+'T12:00');do d.setDate(d.getDate()+1);while(![2,5].includes(d.getDay()));return d}


/* Color secuencial azul: más claro = más cantidad (fondo oscuro) */
const RAMPA=['#1757ac','#1b64be','#2370cd','#257de0','#338ced','#519ced','#6aabf1','#84b9f3','#9dc8f7','#b6d5f8','#cce3fd'];
const claro=()=>document.documentElement.dataset.theme=='light', rampa=()=>claro()?RAMPA.slice().reverse():RAMPA;
const tono=t=>rampa()[Math.round(Math.max(0,Math.min(1,t))*10)], tinta=t=>(claro()?t<.55:t>.45)?'#0b0b0b':'#fff';
const rejilla=(v,fmt,tx)=>{const a=Math.min(...v),b=Math.max(...v);return `<div class="rej">${v.map((x,i)=>{const t=(x-a)/(b-a||1);return `<span class="z" style="background:${tono(t)};color:${tinta(t)};border-color:transparent" data-t="${esc(tx(i+1,x))}">${i+1}</span>`}).join('')}</div><div class="esc">${fmt(a)}<i style="background:linear-gradient(90deg,${rampa().join()})"></i>${fmt(b)}</div>`};
const puntos=on=>`<div class="pts" aria-hidden="true">${Array.from({length:50},(_,i)=>`<i class="${on.includes(i+1)?'on':''}"></i>`).join('')}</div>`;
const rango=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
/* Grupos de números que usa cada método para el próximo sorteo; los que cambian los calcula analisis.py */
const GRUPO={retrasados:1,frios:1};
const lista=k=>GRUPO[k]?A.ahora[k]:EXT[k]||{altos:rango(32,50)}[k];
const EJ=k=>lista(k)||{azar:rango(1,50)}[k];
const pts=c=>{const [a,b]=c.split('+').map(Number);return `<span class="pt" title="${c}">${rango(1,5).map(i=>`<i class="${i>a?'no':''}"></i>`).join('')}${[1,2].map(i=>`<svg class="${i>b?'no':''}"><use href="#est"/></svg>`).join('')}</span>`};
const bandera=p=>`${BAN[p]||''} ${p}`;
function faltan(){const d=proximo();d.setHours(21,0,0,0);return d-Date.now()}
function cuenta(){const e=$('#cu');if(!e)return;let s=Math.floor(faltan()/1000);if(s<0){e.innerHTML='<p class="sub">Sorteo celebrado. Buscando los resultados…</p>';return}const p=[[Math.floor(s/86400),'días'],[Math.floor(s/3600)%24,'horas'],[Math.floor(s/60)%60,'min'],[s%60,'seg']];e.innerHTML=p.map(x=>`<div><b>${String(x[0]).padStart(2,'0')}</b><span>${x[1]}</span></div>`).join('')}
setInterval(cuenta,1000);

const V={
resumen(){const u=S.at(-1),b=u.p['5+2'],ps=Object.keys(F[u.f]?.paises||{}),m=sim('tuyo'),mxp=Math.max(...Object.values(u.p).map(v=>v[0]),1);
 return `<section class="hero"><h2>${fe(u.f,{weekday:'long',day:'numeric',month:'long',year:'numeric'}).replace(/^./,c=>c.toUpperCase())}</h2>${bolas(u.n,u.e,'gra')}
 ${b?(b[0]?`<div class="bote">${eur(b[2])}</div><p class="sub">${b[0]==1?'Un acertante':b[0]+' acertantes'}${ps.length?' en '+ps.map(bandera).join(', '):''}${b[0]>1?', cada uno':''}</p>`:'<div class="bote">Bote acumulado</div><p class="sub">Nadie acertó los 5 números y las 2 estrellas</p>'):'<p class="sub">Números publicados. Los premios llegan en unos minutos.</p>'}
</section>
 ${bloqueProximo()}
 <div class="k"><div><span>Sorteos analizados</span><b>${nf(S.length)}</b><span>desde febrero de 2004</span></div><div><span>Botes repartidos</span><b>${mill(botes().l.reduce((a,x)=>a+x.n*x.e,0))}</b><span>a ${nf(botes().l.reduce((a,x)=>a+x.n,0))} boletos</span></div><div><span>Mayor bote</span><b>${mill(Math.max(...botes().l.map(x=>x.e)))}</b><span>para un solo boleto</span></div><div><span>Botes acertados este año</span><b>${botes().l.filter(x=>x.f.startsWith(S.at(-1).f.slice(0,4))).length}</b><span>en ${S.filter(d=>d.f.startsWith(S.at(-1).f.slice(0,4))).length} sorteos</span></div></div>
 <div class="g"><div class="c"><h3>Lo que dicen los datos</h3>
 <div class="dato"><strong>${A.patrones.filter(p=>p.p_aj<.05).length} de ${A.patrones.length}</strong><p><b>Patrones en las bolas</b>Retrasados, pares e impares y repeticiones se comportan como el azar.</p></div>
 <div class="dato"><strong>${signoPc(masPremio('tuyo'))}</strong><p><b>Más premio con 5 aciertos y 1 estrella en impares altos</b>Estimado frente a una apuesta al azar, porque repartes con menos gente.</p></div>
 <div class="dato"><strong>−${nf((1-m.popularidad)*100)} %</strong><p><b>Gente que juega tus impares altos</b>Aciertas igual que con otra apuesta, pero repartes con menos.</p></div>
 <div class="dato">${puntos(rango(1,31))}<p><b>La gente sí tiene patrones</b>Juega más los números del 1 al 31, los de las fechas.</p></div></div>
 <div class="c"><h3>Premios de este sorteo</h3><p class="sub">Acertantes en Europa y premio de cada uno</p>${Object.entries(u.p).map(([k,v])=>`<div class="pr">${pts(k)}<span class="fl"><span class="ba" style="width:${v[0]?Math.max(1,Math.log10(v[0]+1)/Math.log10(mxp+1)*62):0}%"></span><small>${nf(v[0])}</small></span><span class="im">${v[0]?eur(v[2],v[2]<1e3?2:0):'–'}</span></div>`).join('')}<p class="av">Las barras usan escala logarítmica: cada tramo igual multiplica los acertantes.</p></div></div>`},

apuesta(){const val=A.popularidad.validacion;return `<h2>Generador: tu apuesta del ${proximo().toLocaleDateString('es-ES',{weekday:'long'})}</h2>
 <p class="sub">Todas las apuestas aciertan con la misma probabilidad. Lo que sí puedes elegir es una que juegue poca gente, para repartir menos si ganas.</p>
 <div class="g u"><div class="c"><h3>1. Elige el patrón</h3><div class="fil dos2"><label>Patrón<select id="gm">${[['Los 4 extremos',k=>EXT[k]],['Otros 3 métodos',k=>num(k)&&!EXT[k]]].map(([t,f])=>`<optgroup label="${t}">${gen10().filter(f).map(k=>`<option value="${k}">${esc(conNum(k))}</option>`).join('')}</optgroup>`).join('')}</select></label><label>Elegir entre<select id="gq"><option value=".1">el 10 % menos jugado</option><option value=".25">el 25 % menos jugado</option><option value="1">todas</option></select></label></div><div id="gx"></div></div>
 <div class="c ap2"><h3>2. Juega estos números</h3><div id="gr"></div><div class="fil" style="margin:1rem 0 0"><button class="b pri" id="gen">Generar otra</button></div></div>
 <div class="c"><h3>O marca la tuya</h3><p class="sub" id="cm"></p><div class="rej" id="bn">${rango(1,50).map(i=>`<button class="z" data-n="${i}" aria-pressed="false">${i}</button>`).join('')}</div><div class="rej es" id="be">${rango(1,12).map(i=>`<button class="z" data-n="${i}" aria-pressed="false" aria-label="Estrella ${i}">${ES}<b>${i}</b></button>`).join('')}</div></div></div>
 <div class="g u"><div class="c"><h3>Lo que juega la gente</h3><p class="sub">Cuánto se juega cada número frente a uno medio. Cuanto más ${claro()?'oscuro':'claro'}, más jugado.</p>${rejilla(A.popularidad.num,v=>mas(v),(i,v)=>`Número ${i}\n${Math.round((v-1)*100)?`Se juega un ${nf(Math.abs(v-1)*100)} % ${v>1?'más':'menos'} que un número medio`:'Se juega como un número medio'}`)}<p class="av">Sale de comparar los acertantes reales de ${nf(A.popularidad.sorteos)} sorteos con los que tocarían si todos jugasen al azar.</p></div>
 <div class="c"><h3>¿Acierta esta estimación?</h3><p class="sub">Acertantes de 5 números en ${nf(val.reduce((a,v)=>a+v.n,0))} sorteos que el modelo no había visto. 1 es lo que daría el azar.</p><div class="ley"><span><i style="background:var(--s1)"></i>Previsto</span><span><i style="background:var(--s2)"></i>Real</span></div>
 ${graf(W=>`<svg class="gr" viewBox="0 0 ${W} 232" role="img">${val.map((v,i)=>{const y=i*58,w=x=>x*230*(W-200)/320,n=['Muy poco jugadas','Poco jugadas','Bastante jugadas','Muy jugadas'][i];return `<text class="v" x="138" y="${y+27}" text-anchor="end">${n}</text>${[['previsto','--s1'],['real','--s2']].map(([k,c],j)=>`<rect x="150" y="${y+4+j*19}" width="${w(v[k])}" height="17" rx="4" fill="var(${c})"/><text class="v" x="${158+w(v[k])}" y="${y+17+j*19}">${nf(v[k],2)}</text>`).join('')}`}).join('')}</svg>`,320)}<p class="av">Con ganadoras poco jugadas hubo menos acertantes; con las muy jugadas, más. Es la única señal real de todo el análisis.</p></div></div>
 <div class="c"><h3>Si ganas el bote, ¿cuánto te llevas?</h3><p class="sub">De media, después de impuestos y contando con que otros pueden acertar lo mismo. Mueve el bote y cuánta gente juega</p><div class="fil"><label><span>Bote: <b id="lb"></b></span><input type="range" id="vb" min="17" max="${A.reglas.nuevas?300:250}" value="${Math.round((boteProximo()||17e6)/1e6)}"></label><label><span>Apuestas en Europa: <b id="la"></b></span><input type="range" id="va" min="15" max="90" value="${Math.round(A.popularidad.apuestas_media/1e6)}"></label></div><div class="val" id="vr"></div><p class="av">Con botes grandes suele jugar más gente: sube las dos barras a la vez.</p></div>
 <div class="c u1"><h3>Una apuesta cada martes y viernes</h3><p class="sub">104 apuestas y ${eur(104*A.reglas.precio)} al año</p>${tabla(['Años','#Gastado','#Algún bote','#4+2 o mejor'],[1,10,30,50].map(a=>{const n=104*a,q=p=>1-Math.pow(1-p,n),c=A.cats;return [a,eur(n*A.reglas.precio),uno(q(PB)),uno(q(c[0].p+c[1].p+c[2].p+c[3].p))]}))}</div>`},

metodos(){const rk=A.metodos.filter(m=>m.id!='azar').sort((a,b)=>sim(a.id).popularidad-sim(b.id).popularidad),orden=A.top,nc=orden.filter(k=>nota(k)>=105),mxn=Math.max(...orden.map(nota));
 return `<h2>Tus métodos, jugando una sola apuesta</h2><p class="sub">Los 4 extremos y otros 3 métodos que salen poco, pero que si salen te dejan acertar los 5 números con 1 opción entre 20.000 o mejor.</p>
 <p class="nota"><b>Las dos probabilidades se compensan:</b> cuanto menos sale un método, más fácil es acertar si sale. Multiplicadas dan siempre 1 entre 2.118.760. Por eso la <b>puntuación</b> añade lo que cobrarías: jugar al azar vale 100, y lo superan con claridad ${nc.map(k=>nomM(met(k)).toLowerCase()).join(', ').replace(/, ([^,]*)$/,' y $1')}.</p>
 ${[['Los 4 extremos',orden.slice(0,4)],['Otros 3 métodos',orden.slice(4)]].map(([tt,ks])=>`<h3 class="tg">${tt}</h3><div class="diez d${ks.length}">${ks.map(met).map(m=>{const q=sim(m.id),v=masPremio(m.id);return `<article class="c ${m.id=='tuyo'?'mio':''}"><div class="pos"><b>${num(m.id)}</b><span class="ch ${v>=5?'oro':'va'}">${m.id=='tuyo'?'Tu elección · ':''}${v>=5?'Mejor que el azar':v<=-5?'Peor que el azar':'Como el azar'}</span></div><h3>${esc(m.nombre.replace(/^Tu método: i/,'I'))}</h3><p class="sub">${esc(m.regla)}</p>${puntos(EJ(m.id))}
 <div class="nota10"><div class="dosp"><div><span>Sale el método</span><b>1 / ${nf(TOT/m.combos)}</b><span>sorteos (${pc2(frec(m).teo)})</span></div><div><span>Si sale, aciertas</span><b>1 / ${nf(m.combos)}</b><span>los 5 números</span></div></div>
 <div class="n1"><span>Puntuación</span><b>${nota(m.id)}</b><small>al azar, 100</small></div><div class="n2" role="img" aria-label="${nota(m.id)} puntos; al azar, 100"><i style="width:${nota(m.id)/mxn*100}%"></i><em style="left:${100/mxn*100}%"></em></div><dl><dt>Si sale, algún premio</dt><dd>${pc(siSale(m.id),0)}</dd><dt>Con 5 + 1 estrella</dt><dd>${eur(Math.round(siAciertas('5+1',q.popularidad)/1e3)*1e3)}</dd></dl></div>
 <div class="dos"><div><span>Ha salido</span><b>${nf(m.veces)} <em class="pct">${pc2(frec(m).real)}</em></b><span>de ${nf(frec(m).n)} sorteos</span></div><div><span>Última vez</span><b class="fe">${m.ultima?fe(m.ultima):'Nunca'}</b><span>${m.ultima?hace(S.find(d=>d.f==m.ultima)):'en toda la historia'}</span></div>${(g=>g?`<div><span>Han salido 4 de 5</span><b>${g.n4}</b><span>${g.u4?'última, '+fe(g.u4):'nunca'}</span></div>`:`<div><span>Combinaciones</span><b>${nf(m.combos)}</b><span>de media</span></div>`)(A.seguimiento[m.id])}<div>${gente(q.popularidad)}</div></div>
 <div class="fil bo2"><button class="b" data-i="${m.id}">Cómo funciona</button><button class="b" data-g="${m.id}">Generar</button></div></article>`}).join('')}</div>`).join('')}
 <p class="av" style="margin:-4px 0 18px">«Sale el método» es la probabilidad de que la combinación ganadora cumpla sus reglas. «Si sale, aciertas» es la de que la tuya sea la buena entre todas las que las cumplen. «Con 5 + 1 estrella» es lo que cobrarías, una estimación antes de impuestos. En las rejillas, los números que usa el método; si admite muchos, un ejemplo. «Generar» elige una de las combinaciones que menos gente juega.</p>
 <div class="c u4"><h3>Seguimiento de tus métodos</h3><p class="sub">Lo cerca que ha estado cada uno. Se actualiza tras cada sorteo; el último es el del ${fe(S.at(-1).f)}</p>${tabla(['Método','#En el último sorteo','#Sale 1 de cada','#Lleva sin salir','Última vez','#Ha salido','#Le tocaba','#Salieron 4 de 5','Última vez 4 de 5'],orden.map(k=>{const m=met(k),g=A.seguimiento[k],n=frec(m).n,i=m.ultima?S.findIndex(d=>d.f==m.ultima):-1;return [esc(conNum(k)),g?`<b>${g.ult} de 5</b>`:'–',nf(TOT/m.combos)+' sorteos',nf(i<0?n:S.length-1-i)+' sorteos',m.ultima?fe(m.ultima):'Nunca',nf(m.veces),nf(m.esperado,m.esperado<10?1:0),g?nf(g.n4):'–',g?.u4?fe(g.u4):'–']}),i=>i==0?'tu':'')}<p class="av">Llevar mucho sin salir no acerca un método: la probabilidad es la misma en cada sorteo. Los números de «Retrasados» y «Fríos» cambian cada vez; se cuentan los que había antes de cada sorteo.</p></div>
 <div class="c u4"><h3>Las dos probabilidades, método a método</h3><p class="sub">Toca una columna para ordenar. Al multiplicarlas, todos empatan; el premio es lo que los separa</p>${tabla(['Método','#1. Sale el método','#2. Si sale, aciertas los 5','#1 × 2','#3. Con 1 estrella, cobras','#Puntuación','#Si sale, algún premio'],orden.map(k=>{const m=met(k);return [esc(conNum(k)),`1 entre ${nf(TOT/m.combos)}<small>${pc2(m.combos/TOT)}</small>`,'1 entre '+nf(m.combos),'1 entre 2.118.760',eur(Math.round(siAciertas('5+1',sim(k).popularidad)/1e3)*1e3),`<b>${nota(k)}</b>`,pc(siSale(k),0)]}),i=>i==0?'tu':'')}<p class="av">«Algún premio» cuenta desde 2 aciertos, y solo en los sorteos en que sale el método.</p></div>
 <div class="c u4"><h3>Los ${rk.length} métodos: qué cobrarías si aciertas</h3><p class="sub">Todos aciertan igual. Cambia el premio, según cuánta gente juega combinaciones parecidas. Estimado y antes de impuestos</p>${barrasPremio(rk.map(m=>m.id))}</div>
 <div class="c"><h3>Lo que he dejado fuera</h3><p class="sub">Sistemas conocidos que no sirven para una sola apuesta</p>${tabla(['Sistema','Por qué no'],[['Reducidas y ruedas','Necesitan muchas apuestas. Reparten mejor los premios pequeños, pero cada apuesta acierta lo mismo.'],['Apuesta múltiple','Marcar 6 números son 6 apuestas: 15 €. Multiplica opciones y coste por igual.'],['Peñas','Más boletos, pero el premio se divide entre todos.'],['Subir la apuesta al perder','Gastar más tras fallar no acerca el premio: cada sorteo empieza de cero.'],['Programas e inteligencia artificial','No hay señal que aprender: las bolas pasan las '+A.patrones.length+' pruebas de azar.'],['Esperar al bote grande','Ganas más si aciertas, pero no es una forma de elegir números. Pruébalo en «Generador».']],null,false)}</div>`},

extremos(){const ks=Object.keys(EXT),D=ks.map(k=>{const m=met(k),q=sim(k),n=EXT[k].length,sal=S.filter(d=>FI[k](d.n)),c4=S.filter(d=>d.n.filter(x=>EXT[k].includes(x)).length==4),p4=C(n,4)*(50-n)/TOT;return {k,nom:m.nombre.replace(/^Tu método: i/,'I'),n,m,q,sal,c4,e5:m.combos/TOT*S.length,e4:p4*S.length}}),cl=k=>k=='tuyo'?'--s2':'--s1';
 const todas=D.flatMap(d=>d.sal.map(s=>[s,d])).sort((a,b)=>b[0].f.localeCompare(a[0].f)),lo=Math.min(...D.map(d=>d.q.popularidad)),men=D.find(d=>d.q.popularidad==lo);
 return `<h2>Los 4 extremos: tu método y los otros tres</h2><p class="sub">Los 50 números partidos en cuatro grupos: impares o pares, altos o bajos. Extremo es que los cinco salgan del mismo grupo.</p>
 <div class="g u ig cuatro">${D.map(d=>`<article class="c ${d.k=='tuyo'?'mio':''}"><h3><span class="nu">${num(d.k)}</span>${d.nom}</h3><p class="sub">${d.n} números, ${nf(d.m.combos)} combinaciones</p>${puntos(EXT[d.k])}
 <div class="dos"><div><span>Han salido los 5</span><b>${d.sal.length} <em class="pct">${pc2(d.sal.length/S.length)}</em></b><span>de ${nf(S.length)} sorteos</span></div><div><span>Última vez los 5</span><b class="fe">${d.sal.length?fe(d.sal.at(-1).f):'Nunca'}</b><span>${d.sal.length?hace(d.sal.at(-1)):'en toda la historia'}</span></div><div><span>Han salido 4 de 5</span><b>${d.c4.length} <em class="pct">${pc2(d.c4.length/S.length)}</em></b><span>por azar, ${nf(d.e4,1)} (${pc2(d.e4/S.length)})</span></div><div><span>Última vez 4 de 5</span><b class="fe">${d.c4.length?fe(d.c4.at(-1).f):'Nunca'}</b><span>${d.c4.length?hace(d.c4.at(-1)):''}</span></div><div><span>Probabilidad</span><b>1 / ${nf(TOT/d.m.combos)}</b><span>${pc2(d.m.combos/TOT)} en cada sorteo</span></div><div>${gente(d.q.popularidad)}</div></div>
 <div class="fil bo2"><button class="b" data-i="${d.k}">Cómo funciona</button><button class="b" data-v="${d.k}">Detalle</button><button class="b" data-g="${d.k}">Generar</button></div></article>`).join('')}</div>
 <p class="nota">«1 / 2.675» es la probabilidad en cada sorteo, no un recuento: equivale a una vez cada 2.675 sorteos de media, unos 26 años. Solo se han celebrado ${nf(S.length)}, así que en impares altos y en pares bajos lo esperado hasta hoy es ${nf(S.length*792/TOT,2)} veces. Que uno lleve 1 y otro 0 encaja con el azar.</p>
 <p class="nota">«Gente que la juega» compara con una combinación media de las 2.118.760 posibles. Si a esa la juegan 100 personas, a una de impares bajos la juegan unas ${nf(D.find(d=>d.k=='impbajos').q.popularidad*100)} y a una de impares altos, unas ${nf(sim('tuyo').popularidad*100)}. No cambia tus opciones de acertar: cambia con cuánta gente repartes si aciertas. Es una estimación a partir de los acertantes reales.</p>
 <p class="nota">Con una apuesta, los cuatro aciertan igual: 1 entre 139.838.160 para el bote. La diferencia está en con cuánta gente repartes, y ahí ${men.k=='tuyo'?'gana tu método':'gana '+men.nom.toLowerCase()}: ${menos(lo)} que la media.</p>
 <div class="g u"><div class="c"><h3>Cuánta gente los juega</h3><p class="sub">Más o menos gente que en una combinación media</p>${graf(WE=>{const pe=(WE-205)/1.7;return `<svg class="gr" viewBox="0 0 ${WE} 190" role="img">${D.map((d,i)=>{const w=d.q.popularidad*pe;return `<text class="v" x="138" y="${i*42+25}" text-anchor="end">${d.nom}</text><path d="M150 ${i*42+9}h${w-4}q4 0 4 4v14q0 4 -4 4h${4-w}z" fill="var(${cl(d.k)})"/><text class="v" x="${158+w}" y="${i*42+25}">${mas(d.q.popularidad)}</text>`}).join('')}<line x1="${150+pe}" x2="${150+pe}" y1="0" y2="168" stroke="var(--t2)" stroke-width="1.5" stroke-dasharray="6 4"/><text x="${150+pe}" y="186" text-anchor="middle">Media</text></svg>`})}</div>
 </div><div class="c u4"><h3>Qué cobrarías si aciertas con cada uno</h3><p class="sub">Los cuatro aciertan igual; cambia con cuánta gente repartes. Estimado y antes de impuestos</p>${barrasPremio([...D.map(d=>d.k),'azar'])}</div>
 <div class="c"><h3>Las ${todas.length} veces que salió un extremo</h3><p class="sub">Lo esperado en ${nf(S.length)} sorteos eran ${nf(D.reduce((a,d)=>a+d.e5,0),1)}</p>${tabla(['Fecha','Patrón','Combinación','Bote'],todas.map(([s,d])=>[fe(s.f),`<span class="ch ${d.k=='tuyo'?'oro':'ext'}">${d.nom}</span>`,bolas(s.n,s.e,1),s.p['5+2']?.[0]?Object.keys(F[s.f]?.paises||{}).map(bandera).join(', '):'Sin acertantes']),i=>todas[i][1].k=='tuyo'?'tu':'',{ini:0})}</div>
 <div class="u4 fil" id="dx" style="margin:1rem 0 .25rem"><h2 style="margin:0;font-size:1.1875rem">Detalle de</h2><div class="sel" id="gs" style="margin:0">${D.map(d=>`<button data-k="${d.k}">${d.nom}</button>`).join('')}</div></div><div id="gd" class="sub4"></div>
 <div class="c u4"><h3>Las combinaciones de cada extremo</h3><p class="sub">Cada columna es uno de los cuatro, de menos a más jugadas. El porcentaje dice cuánta gente más o menos la juega que una combinación media; «máx.», cuántos números habría acertado como mucho en toda la historia</p><div class="fil"><label>Que contenga<input id="q7" size="12" placeholder="39 47"></label></div><div id="t7" class="c4e"></div></div>`},

paises(){const {t}=botes(),tot=Object.values(t).reduce((a,p)=>a+p.n,0),din=Object.values(t).reduce((a,p)=>a+p.e,0);
 return `<h2>Dónde ha tocado</h2><p class="sub">${nf(tot)} boletos con el bote desde 2004, por ${mill(din)}. Pulsa un país para ver los suyos.</p>
 <div class="g u"><div class="c"><div class="fil"><label>Ver<select id="mv"><option value="n">Número de botes</option><option value="e">Dinero repartido</option><option value="h">Botes por millón de habitantes</option></select></label></div><div id="mapa"></div></div><div><div class="c"><h3 id="pt"></h3><div id="pl"></div></div><div class="c" id="pf"></div></div></div>
 <div class="c"><h3 id="lt"></h3><p class="sub">El mayor premio que cobró un solo boleto cada año. Pasa el ratón por una barra para ver la fecha.</p><div class="an" id="li"></div></div>
 <div class="c"><h3>Los mayores y los últimos</h3><div class="fil"><label>Orden<select id="fo"><option value="f">Más recientes</option><option value="e">Mayor bote</option></select></label></div><div id="tb"></div></div>
 <div class="c"><h3>Todo lo repartido, por categoría</h3><p class="sub">Todos los sorteos desde 2004. En las categorías menores solo Francia publica su parte.</p>${(()=>{const r={};S.forEach(d=>Object.entries(d.p).forEach(([k,v])=>{const o=r[k]??=[0,0,0];o[0]+=v[0];o[1]+=v[1];o[2]+=v[0]*v[2]}));return tabla(['Aciertos','#Probabilidad hoy','#Premios','#En Francia','#Dinero repartido','#Premio medio'],A.cats.filter(c=>r[c.c]).map(c=>{const o=r[c.c];return [pts(c.c),uno(c.p),nf(o[0]),pc(o[1]/o[0]),mill(o[2]),eur(o[2]/o[0],o[2]/o[0]<1e3?2:0)]}))})()}</div>
 <p class="av">Que toque más en un país refleja que allí se juegan más apuestas, no más suerte. La población es aproximada. Portugal, Bélgica, Suiza, Austria, Irlanda y Luxemburgo entraron en octubre de 2004. En cuatro sorteos nadie acertó y el bote se repartió entre 65 boletos de 5+1: aquí no cuentan como botes.</p>`},

sorteos(){analizaSorteos();const rs=resumenPatrones();return `<h2>Con qué patrón salió cada sorteo</h2><p class="sub">Cada sorteo desde 2004, comprobado contra tus 7 métodos. Los números son los de «Métodos». Pulsa uno para ver solo sus sorteos. «Le tocaba» es lo que corresponde a su número de combinaciones.</p>
 <div class="ms" id="pp">${rs.map(r=>`<button class="m" data-k="${r.id}" aria-pressed="false"><h3><span class="nu">${num(r.id)}</span>${esc(r.nombre)}</h3>${puntos(EJ(r.id))}<dl><div><dt>Ha salido</dt><dd>${nf(r.veces)} <em class="pct">${pc2(frec(met(r.id)).real)}</em></dd></div><div><dt>Le tocaba</dt><dd>${nf(r.esp,r.esp<10?1:0)} <em class="pct">${pc2(frec(met(r.id)).teo)}</em></dd></div></dl><p>${esc(r.regla)}.<br>${r.ult?`Último: ${fe(r.ult)}`:'No ha ocurrido nunca'}</p></button>`).join('')}</div>
 <p class="nota">Tus métodos salen muy poco, así que con ${nf(S.length)} sorteos es normal que alguno no haya salido nunca. «Ninguno» es lo habitual.</p>
 <div class="c u4"><div class="fil"><label>Patrón<select id="sp"><option value="">Todos</option>${rs.map(r=>`<option value="${r.id}">${esc(conNum(r.id))}</option>`).join('')}<option value="-">Ninguno de ellos</option></select></label><label>Año<select id="sa"><option value="">Todos</option>${[...new Set(S.map(d=>d.f.slice(0,4)))].reverse().map(a=>`<option>${a}</option>`).join('')}</select></label><label>Que contenga<input id="sn" size="12" placeholder="7 23"></label><button class="b" id="scsv">Descargar (CSV)</button></div><div id="ts"></div>
 <p class="av">Retrasados y fríos se calculan con los sorteos anteriores a cada fecha, así que no se evalúan en los primeros 100.</p></div>`}
};
function botes(){const t={},l=[];S.forEach(d=>{const b=d.p['5+2'];if(!b||!b[0])return;const p=F[d.f]?.paises||{};let q=b[0];for(const k in p){const o=t[k]??={n:0,e:0,m:0};o.n+=p[k];o.e+=p[k]*b[2];o.m=Math.max(o.m,b[2]);o.u=d.f;q-=p[k]}l.push({f:d.f,n:b[0],e:b[2],p,q})});return {t,l}}
const nums=s=>(s.match(/\d+/g)||[]).map(Number);
function bajarCSV(n,filas){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+filas.map(f=>f.join(';')).join('\n')],{type:'text/csv'}));a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1e3)}
const EXT={tuyo:IA,impbajos:Array.from({length:13},(_,i)=>2*i+1),paraltos:Array.from({length:13},(_,i)=>2*i+26),parbajos:Array.from({length:12},(_,i)=>2*i+2)};
const FI={tuyo:c=>c.every(x=>x>25&&x%2),impbajos:c=>c.every(x=>x<26&&x%2),paraltos:c=>c.every(x=>x>25&&x%2==0),parbajos:c=>c.every(x=>x<26&&x%2==0),todos:()=>true,altos:c=>c[0]>31};
for(const k in GRUPO)FI[k]=c=>c.every(x=>A.ahora[k].includes(x));
const BUF=new Uint32Array(4096);let bi=4096;
const alea=n=>{const m=Math.floor(4294967296/n)*n;for(;;){if(bi>=4096){crypto.getRandomValues(BUF);bi=0}const v=BUF[bi++];if(v<m)return v%n}};
const VAR=['paraltos','impbajos','parbajos'], gen10=()=>A.top;
const mezcla=(a,k)=>{const s=new Set;while(s.size<k)s.add(a[alea(a.length)]);return [...s].sort((x,y)=>x-y)};
/* Apuesta del patrón k, elegida al azar entre la fracción q menos jugada */
function genera(k,q){let r=[];const mete=c=>r.push([popu(c),c]),pool=lista(k);
 if(pool)combos(pool.slice().sort((a,b)=>a-b),mete);
 else{const vis=new Set,N=rango(1,50);for(let i=0;i<4e5&&r.length<20000;i++){let c;
  c=mezcla(N,5);
  if(FI[k]&&!FI[k](c))continue;const id=c.join();if(!vis.has(id)){vis.add(id);mete(c)}}}
 r.sort((a,b)=>a[0]-b[0]);const top=k=='retrasados'?A.ahora.eret:rango(1,12),es=[];top.forEach((x,i)=>top.slice(i+1).forEach(y=>es.push([Math.min(x,y),Math.max(x,y)])));es.sort((a,b)=>popE(a)-popE(b));
 const uno=l=>l[alea(Math.max(1,Math.floor(l.length*q)))];return [uno(r)[1],uno(es)]}
function ficha(n,e){const x=popu(n),y=popE(e),mx=[0,0,0,0,0,0];S.forEach(d=>mx[n.filter(v=>d.n.includes(v)).length]++);const c=clase(n),l=v=>Math.max(4,Math.min(96,(v-.4)/1.6*100));
 return `<div class="bol"><div class="cl"><span>Una apuesta</span><span>${PRE()}</span></div>${bolas(n,e)}<div class="med"><i style="left:${l(x)}%"></i><span style="${l(x)<50?'left:0':'right:0'}">La juega un ${menos(x)}</span></div><div class="pies"><span>Poco jugada</span><span>Muy jugada</span></div><p>Estrellas: ${menos(y)}. Suma ${suma(n)}. Cumple: ${cumpleApuesta(n)}. En toda la historia habría acertado 5 números ${mx[5]} veces, 4 números ${mx[4]} y 3 números ${mx[3]}.</p>${bloqueHistorial(n,e)}</div>`}
const HAB={España:49,Francia:68.6,'Reino Unido':69.2,Portugal:10.7,Bélgica:11.8,Suiza:9,Austria:9.2,Irlanda:5.4,Luxemburgo:.68};
const POS={España:[245,665],Francia:[365,500],'Reino Unido':[243,300],Portugal:[82,700],Bélgica:[375,352],Suiza:[455,484],Austria:[590,452],Irlanda:[88,262],Luxemburgo:[418,386]};
/* Qué métodos cumplió cada sorteo (lo calcula analisis.py con lo que se sabía antes de él). En el orden de su número. */
let ORD=[];
const CORTO={tuyo:'★ Impares altos',impbajos:'Impares bajos',paraltos:'Pares altos',parbajos:'Pares bajos',retrasados:'Retrasados',altos:'Todos > 31',frios:'Fríos'};
let PAT=new Map;
const cumpleApuesta=n=>ORD.filter(k=>FI[k]&&FI[k](n)).map(k=>met(k).nombre.replace(/^Tu método: /,'')).join(', ')||'ningún patrón';
function analizaSorteos(){PAT=new Map(S.map((d,i)=>{const [k,ca,re]=A.cumple[i]||[[],null,null];return [d,{si:ORD.filter(x=>k.includes(x)),ca,re,ia:d.n.filter(x=>IA.includes(x)).length}]}))}
function resumenPatrones(){return A.top.map(id=>{const m=met(id);return {id,nombre:m.nombre.replace(/^Tu método: i/,'I'),regla:m.regla,veces:m.veces,ult:m.ultima,esp:m.esperado}})}
function aGenerar(){document.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{localStorage.patron=b.dataset.g;location.hash='apuesta'})}
/* Número de cada método, el mismo en todas las pantallas */
const num=k=>{const i=A.top.indexOf(k);return i>=0?''+(i+1):''};
const conNum=k=>(num(k)?num(k)+' · ':'')+met(k).nombre.replace(/^Tu método: i/,'I');
/* Porcentaje de sorteos en que salió un método y el que le corresponde. Los que miran atrás no se evalúan en los 100 primeros. */
const pc2=v=>pc(v,v?(v<1e-4?3:v<.01?2:1):0).replace(' ','\u00a0');
const frec=m=>{const n=S.length-(GRUPO[m.id]?100:0);return {n,real:m.veces/n,teo:m.combos?m.combos/TOT:null}};
const hace=d=>{const n=S.length-1-S.indexOf(d);return n?`hace ${nf(n)} ${n==1?'sorteo':'sorteos'}`:'en el último sorteo'};
let grupo='tuyo';
/* Detalle de uno de los 4 grupos: veces, casi aciertos y todas sus combinaciones */
function detalleGrupo(){const k=grupo,G=EXT[k],g=G.length,m=met(k),nom=m.nombre.replace(/^Tu método: i/,'I'),tot=m.combos,cu=d=>d.n.filter(x=>G.includes(x)).length,co=q=>C(g,q)*C(50-g,5-q),ob=[0,1,2,3,4,5].map(q=>S.filter(d=>cu(d)==q).length),v=S.filter(d=>cu(d)==5).reverse(),c4=S.filter(d=>cu(d)==4).reverse();
 document.querySelectorAll('#gs button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k==k));
 const mx=Math.max(...ob,...ob.map((o,q)=>co(q)/TOT*S.length)),dato=(t,b,s)=>`<div><span>${t}</span><b>${b}</b><span>${s}</span></div>`;
 $('#gd').innerHTML=`<div class="c"><h3>${v.length?(v.length==1?`${nom}: la única vez que salieron los 5`:`${nom}: las ${v.length} veces que salieron los 5`):`${nom}: los 5 no han salido nunca`}</h3>${v.length?`<div class="cinco">${v.map(d=>{const b=d.p['5+2'],ps=Object.keys(F[d.f]?.paises||{});return `<div><div class="fecha">${fe(d.f,{day:'numeric',month:'long',year:'numeric'})}</div>${bolas(d.n,d.e,v.length>1?1:'')}<p class="sub" style="margin:0">${b&&b[0]?`Bote de ${eur(b[2])}${ps.length?' en '+ps.map(bandera).join(', '):''}`:'Nadie acertó el bote ese día'}, ${hace(d)}.</p></div>`}).join('')}</div>`:`<p>No es raro: había un ${pc(Math.pow(1-tot/TOT,S.length),0)} de probabilidad de no haberlo visto todavía. Tampoco lo hace más probable en el próximo.</p>`}
 <div class="dos tres">${dato('Lo esperado hasta hoy',nf(S.length*tot/TOT,1)+(S.length*tot/TOT>.95&&S.length*tot/TOT<1.05?' vez':' veces'),`en ${nf(S.length)} sorteos`)}${dato('En cada sorteo','1 / '+nf(TOT/tot),'probabilidad de que salgan los 5')}${dato('4 de 5',nf(c4.length)+' veces',c4.length?'la última, '+hace(c4[0]):'')}</div></div>
 <div class="c lle"><h3>${nom}: cuántos salen en cada sorteo</h3><p class="sub">Sorteos con 0, 1, 2… números del grupo. La marca es lo esperado por azar</p><div class="ba1 pr4 cabe"><span>Números</span><span>Sorteos</span><span class="n">Esperado</span></div>${ob.map((o,q)=>{const e=co(q)/TOT*S.length;return `<div class="ba1 pr4"><span class="ya">${q}</span><div class="bv" data-t="${q} del grupo\n${nf(o)} sorteos (${pc2(o/S.length)})\nEsperado: ${nf(e,1)}"><i style="--w:${o/mx}"></i><em style="--w:${e/mx}"></em><b style="--w:${Math.max(o,e)/mx}">${nf(o)}</b></div><span class="n">${nf(e,e<10?1:0)}</span></div>`}).join('')}</div>
 <div class="c u4"><h3>${nom}: las ${c4.length} veces que salieron 4 de 5</h3><p class="sub">En rojo, el número que no es del grupo. De la más reciente a la más antigua</p><div class="cm c45">${c4.map(d=>`<div class="x"><span>${fe(d.f)}</span>${bolas(d.n,null,1,x=>!G.includes(x))}</div>`).join('')}</div></div>`}
/* Las combinaciones de cada extremo, de menos a más jugadas, con su mejor resultado histórico */
const COMB={};
function combosDe(k){if(COMB[k])return COMB[k];const s=new Set(EXT[k]),h=S.map(d=>d.n.filter(x=>s.has(x))).filter(x=>x.length),r=[];combos(EXT[k],c=>{let x=0;for(const d of h){if(d.length<=x)continue;let q=0;for(const y of d)if(c.includes(y))q++;if(q>x)x=q}r.push([popu(c),c,x])});return COMB[k]=r.sort((a,b)=>a[0]-b[0])}
function combosExtremos(){const ver={},ks=['tuyo',...VAR],pinta=()=>{const q=nums($('#q7').value);$('#t7').innerHTML=ks.map(k=>{const r=combosDe(k),f=r.filter(x=>q.every(v=>x[1].includes(v))),n=ver[k]||10;
 return `<section><h4><span class="nu">${num(k)}</span>${conNum(k).replace(/^.* · /,'')}</h4><p class="sub">${nf(r.length)} combinaciones${q.length?`, ${nf(f.length)} con ${q.join(' y ')}`:''}</p><div class="cm">${f.slice(0,n).map(x=>`<div class="x" data-t="La juegan ${cien(x[0])}\nMejor resultado: ${x[2]} aciertos">${bolas(x[1],null,1)}<span>${x[2]} máx.<b>${mas(x[0])}</b></span></div>`).join('')||'<p class="av">Ninguna combinación de este grupo lleva esos números.</p>'}</div><div class="fil">${f.length>n?`<button class="b" data-mas="${k}">Ver más</button>`:''}<button class="b" data-csv="${k}">Descargar (CSV)</button></div></section>`}).join('')};
 $('#q7').oninput=pinta;pinta();$('#t7').onclick=e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.mas||b.dataset.csv;if(b.dataset.mas){ver[k]=(ver[k]||10)+20;pinta()}else{const r=combosDe(k);bajarCSV(`${conNum(k).replace(/^.* · /,'').toLowerCase().replace(' ','-')}-${r.length}.csv`,[['n1','n2','n3','n4','n5','suma','popularidad','mejor_resultado'],...r.map(x=>[...x[1],suma(x[1]),nf(x[0],3),x[2]])])}}}
const L={
extremos(){aGenerar();detalleGrupo();combosExtremos();$('#gs').onclick=e=>{const b=e.target.closest('button');if(b){grupo=b.dataset.k;detalleGrupo()}};document.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{grupo=b.dataset.v;detalleGrupo();$('#dx').scrollIntoView({block:'start'})})},
metodos:aGenerar,
apuesta(){let k=localStorage.patron||'tuyo',act=null;if(!gen10().includes(k))k='tuyo';
 const ver=(n,e)=>{act=[n,e];$('#gr').innerHTML=ficha(n,e)};
 const gen=(nueva)=>{const [n,e]=genera(k,+$('#gq').value);ver(n,e)};
 const elige=()=>{localStorage.patron=k;$('#gm').value=k;const m=met(k),c=m.combos,on=EJ(k);
  $('#gx').innerHTML=puntos(on)+`<p class="av">${esc(m.regla)}. ${c==null?'Sus números cambian con cada sorteo.':`${nf(c)} combinaciones: la ganadora es una de ellas en 1 de cada ${nf(TOT/c,TOT/c<10?1:0)} sorteos.`}</p>`+(COMO[k]?`<button class="b" data-i="${k}">Cómo funciona</button>`:'');gen()};
 $('#gm').onchange=e=>{k=e.target.value;elige()};$('#gen').onclick=()=>gen(true);$('#gq').onchange=()=>gen(true);
 elige();
 const sn=new Set,se=new Set,di=()=>{const a=5-sn.size,b=2-se.size;$('#cm').textContent=a||b?`Te faltan ${a} números y ${b} estrellas`:'Analizada en el boleto de la izquierda'};di();
 [['#bn',sn,5],['#be',se,2]].forEach(([id,s,mx])=>$(id).onclick=e=>{const b=e.target.closest('button');if(!b)return;const v=+b.dataset.n;if(s.has(v))s.delete(v);else if(s.size<mx)s.add(v);b.classList.toggle('on',s.has(v));b.setAttribute('aria-pressed',s.has(v));di();if(sn.size==5&&se.size==2){const o=x=>[...x].sort((a,b)=>a-b);ver(o(sn),o(se))}});
 const val=()=>{const b=+$('#vb').value,a=+$('#va').value;$('#lb').textContent=b+' M€';$('#la').textContent=a+' M';const f=(t,ix,c)=>{const r=valor(b*1e6,a*1e6,ix),s=solo(ix,a*1e6);return `<div class="${c}"><span>${t}</span><b>${mill(r.parte*neto(b*1e6))}</b><div class="tb" data-t="La juegan ${cien(ix)}"><i style="width:${s*100}%"></i></div><small class="av">${pc(s,0)} de opciones de no repartirlo</small></div>`};$('#vr').innerHTML=f('Impares altos (la tuya)',sim('tuyo').popularidad,'tu')+f('Una cualquiera',1,'')+f('Impares bajos (1-25)',sim('impbajos').popularidad,'')};
 $('#vb').oninput=$('#va').oninput=val;val()},
paises(){const {t,l}=botes(),t0=+new Date(S[0].f),t1=+new Date(S.at(-1).f);
 const p=()=>{const mv=$('#mv').value,val=k=>mv=='h'?t[k].n/HAB[k]:t[k][mv],fm=v=>mv=='n'?nf(v):mv=='e'?mill(v):nf(v,1),ks=Object.keys(t).sort((a,b)=>val(b)-val(a)),mx=val(ks[0]);
  $('#mapa').innerHTML=`<svg viewBox="0 0 ${MAPA.w} ${MAPA.h}" style="width:100%;height:auto;border-radius:12px;background:var(--mar);display:block" role="img" aria-label="Mapa de botes por país"><path class="r" d="${MAPA.resto}"/>${Object.entries(MAPA.juegan).map(([k,d])=>`<path class="p ${k==pais?'sel':''}" data-p="${k}" d="${d}" fill="${tono(val(k)/mx*.85)}" data-t="${k}\n${t[k].n} botes · ${mill(t[k].e)}\n${nf(t[k].n/HAB[k],1)} por millón de hab."/>`).join('')}${ks.map(k=>`<text x="${POS[k][0]}" y="${POS[k][1]}" ${k=='Luxemburgo'?'style="font-size:calc(14px*var(--z,1))"':''}>${mv=='e'?nf(t[k].e/1e6):fm(val(k))}</text>`).join('')}</svg>`;
  $('#pt').textContent={n:'Botes por país',e:'Dinero en botes',h:'Botes por millón de habitantes'}[mv];
  $('#pl').innerHTML=ks.map(k=>`<button class="pb ${k==pais?'sel':''}" data-p="${k}" aria-pressed="${k==pais}"><em>${BAN[k]}</em><span>${k}</span><span class="fl"><span class="ba" style="width:${val(k)/mx*62}%"></span><b>${fm(val(k))}</b></span></button>`).join('');
  const q=pais&&t[pais],T=Object.values(t).reduce((a,x)=>({n:a.n+x.n,e:a.e+x.e,m:Math.max(a.m,x.m)}),{n:0,e:0,m:0}),z=q||T;$('#pf').innerHTML=`<h3>${pais?bandera(pais):'Los nueve países'}</h3>${tabla(['','#'],[['Botes',nf(z.n)+(q?` (${pc(z.n/T.n)})`:'')],['Dinero',mill(z.e)],['Bote medio',mill(z.e/z.n)],['Mayor bote',mill(z.m)],...(q?[['Último',fe(z.u)]]:[])],null,false)}${pais?'<button class="b" style="margin-top:12px" data-p="">Ver todos</button>':''}`;
  $('#lt').textContent=pais?`Los ${t[pais].n} botes de ${pais}`:'22 años de botes'.replace('22',Math.floor((t1-t0)/31557600000));
  const ys={};l.filter(x=>!pais||x.p[pais]).forEach(x=>{const y=ys[x.f.slice(0,4)]??={n:0,s:0,b:0,m:x};const k=pais?x.p[pais]:x.n;y.n+=k;y.s+=x.e*k;y.b++;if(x.e>y.m.e)y.m=x});
  const top=Math.max(...Object.values(ys).map(y=>y.m.e));
  $('#li').innerHTML=`<div class="ba1 cabe"><span>Año</span><span>El bote más alto que cobró un boleto</span><span class="n">Boletos</span><span class="n">De media</span></div>`+rango(2004,+S.at(-1).f.slice(0,4)).reverse().map(a=>{const y=ys[a];return `<div class="ba1"><span class="ya">${a}</span>${y?`<div class="bv ${y.m.e==top?'mx':''}" data-t="${fe(y.m.f)}\n${eur(y.m.e)}${y.m.n>1?' cada uno':''}\n${Object.entries(y.m.p).map(([k,n])=>k+(n>1?' ×'+n:'')).join(', ')||'país sin dato'}"><i style="--w:${(y.m.e/2.5e8).toFixed(4)}"></i><b>${nf(y.m.e/1e6)} M€</b><span>${Object.keys(y.m.p).map(k=>BAN[k]).join(' ')}</span></div><span class="n">${y.n}</span><span class="n">${nf(y.s/y.n/1e6)} M€</span>`:'<div class="bv"><span>Ningún bote</span></div><span class="n">0</span><span class="n">–</span>'}</div>`}).join('');
  const o=$('#fo').value,f=l.filter(x=>!pais||x.p[pais]).sort((a,b)=>o=='e'?b.e-a.e:b.f.localeCompare(a.f));$('#tb').innerHTML=tabla(['Fecha','País','#Boletos','#Premio por boleto'],f.map(x=>[fe(x.f),Object.entries(x.p).map(([a,n])=>bandera(a)+(n>1?' ×'+n:'')).join(', ')||'sin dato',x.n,eur(x.e)]),null,{max:25,ini:o=='e'?3:0})+`<p class="av">${f.length} sorteos con bote${f.length>25?'; se ven 25. Al ordenar una columna se tienen en cuenta todos':''}.</p>`};
 $('#mv').onchange=$('#fo').onchange=p;$('#main').onclick=e=>{const b=e.target.closest('[data-p]');if(b){pais=b.dataset.p==pais?'':b.dataset.p;p()}};p()},
sorteos(){const fil=()=>{const a=$('#sa').value,q=nums($('#sn').value),k=$('#sp').value;return S.filter(d=>d.f.startsWith(a)&&q.every(v=>d.n.includes(v))&&(!k||(k=='-'?!PAT.get(d).si.length:PAT.get(d).si.includes(k)))).reverse()};
 const bote=d=>{const b=d.p['5+2'];return !b?['–','–']:!b[0]?['<span class="nt">Sin acertante</span>','–']:[`<b>${mill(b[0]*b[2])}</b>${b[0]>1?`<small>${b[0]} boletos a ${mill(b[2])}</small>`:''}`,Object.entries(F[d.f]?.paises||{}).map(([k,n])=>`<span class="nw">${bandera(k)+(n>1?' ×'+n:'')}</span>`).join(', ')||'sin dato']};
 const segundo=d=>{const q=d.p['5+1'];return !q||!q[0]?'–':`${eur(q[2])}<small>${q[0]==1?'1 boleto':nf(q[0])+' boletos'}</small>`},premiados=d=>{const s=Object.values(d.p).reduce((x,q)=>x+q[0],0);return s?nf(s):'–'};
 const p=()=>{const k=$('#sp').value,f=fil();document.querySelectorAll('#pp button').forEach(b=>{b.classList.toggle('tu',b.dataset.k==k);b.setAttribute('aria-pressed',b.dataset.k==k)});
  $('#ts').innerHTML=tabla(['Fecha','Combinación','Patrones que cumplió','#Bote cobrado','Quién se lo llevó','#Premio de 5 + 1 estrella','#Boletos con premio'],f.map(d=>{const r=PAT.get(d);return [fe(d.f),bolas(d.n,d.e,1),`<div class="chs">${r.si.length?r.si.map(x=>`<button class="ch ${x=='tuyo'?'oro':EXT[x]?'ext':''}" data-m="${x}" title="${esc(met(x).regla)}"><b>${num(x)}</b> ${CORTO[x].replace('★ ','')}</button>`).join(''):'<span class="ch va">Ninguno</span>'}</div>`,...bote(d),segundo(d),premiados(d)]}),null,{max:100,ini:0})+`<p class="av">${nf(f.length)} sorteos${f.length>100?'; se ven 100. Al ordenar una columna se tienen en cuenta todos':''}.</p>`};
 $('#sa').onchange=$('#sn').oninput=$('#sp').onchange=p;$('#pp').onclick=e=>{const b=e.target.closest('button');if(b){$('#sp').value=$('#sp').value==b.dataset.k?'':b.dataset.k;p();$('#sp').closest('.c').scrollIntoView({block:'start'})}};p();
 $('#ts').onclick=e=>{const b=e.target.closest('[data-m]');if(b){$('#sp').value=$('#sp').value==b.dataset.m?'':b.dataset.m;p()}};
 $('#scsv').onclick=()=>bajarCSV('euromillones-patrones.csv',[['fecha','n1','n2','n3','n4','n5','e1','e2',...ORD.map(conNum),'acertantes_bote','premio_bote','paises','acertantes_5_1','premio_5_1'],...fil().map(d=>{const r=PAT.get(d);return [d.f,...d.n,...d.e,...ORD.map(k=>r.si.includes(k)?'sí':(r.ca==null&&GRUPO[k]?'':'no')),d.p['5+2']?.[0]??'',d.p['5+2']?.[2]??'',Object.keys(F[d.f]?.paises||{}).join(', '),d.p['5+1']?.[0]??'',d.p['5+1']?.[2]??'']})])}
};
function combos(a,f){const n=a.length;for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)for(let k=j+1;k<n;k++)for(let l=k+1;l<n;l++)for(let m=l+1;m<n;m++)f([a[i],a[j],a[k],a[l],a[m]])}
const TABS=[['resumen','Último sorteo'],['apuesta','Generador'],['metodos','Métodos'],['premios','Premios'],['extremos','Los 4 extremos'],['analitica','Analítica'],['paises','Países'],['sorteos','Sorteos']];
function ir(){if(location.hash=='#patrones'){location.replace('#resumen');return}if(location.hash=='#tuyo'){location.replace('#extremos');return}const k=V[location.hash.slice(1)]?location.hash.slice(1):'resumen';$('#nav').innerHTML=TABS.map(t=>`<button ${t[0]==k?'aria-current="page"':''} data-k="${t[0]}">${t[1]}</button>`).join('');$('#main').onclick=null;GRAF.clear();TAB.clear();$('#main').innerHTML=V[k]();L[k]?.();cuenta();scrollTo(0,0)}
$('#nav').onclick=e=>{const k=e.target.dataset.k;if(k)location.hash=k};
addEventListener('hashchange',ir);
/* En el Mac hay un servidor que busca sorteos; en la web publicada los busca GitHub y aquí solo se vuelven a leer */
const LOCAL=['localhost','127.0.0.1'].includes(location.hostname);
const j=n=>fetch('datos/'+n+'.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error(n);return r.json()});
async function cargar(){MAPA??=await fetch('mapa.json').then(r=>r.json());[S,F,P,M,A]=await Promise.all(['sorteos','fichas','paises','meta','analisis'].map(j));ORD=A.top;est()}
function est(){$('#estado').textContent='Comprobado '+new Date(M.actualizado).toLocaleString('es-ES',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})+(M.avisos.length?' · con avisos':'');$('#estado').title=M.avisos.join('\n')}
$('#act').onclick=async e=>{const b=e.target;b.disabled=true;b.textContent='Buscando…';try{if(LOCAL){const r=await fetch('/actualizar',{method:'POST',headers:{'X-Local':'1'}});if(!r.ok)throw 0}await cargar();ir()}catch{$('#estado').textContent='No se ha podido actualizar'}b.disabled=false;b.textContent='Actualizar'};
const bt=()=>{const c=claro();$('#tema').textContent=c?'☾':'☀';$('#tema').title=c?'Modo oscuro':'Modo claro';$('#tema').setAttribute('aria-label',c?'Cambiar a modo oscuro':'Cambiar a modo claro')};bt();
const pon=t=>{document.documentElement.dataset.theme=t;bt();if(A){const y=scrollY;ir();scrollTo(0,y)}};
$('#tema').onclick=()=>pon(localStorage.tema=claro()?'dark':'light');
matchMedia('(prefers-color-scheme:light)').addEventListener('change',e=>{if(!localStorage.tema)pon(e.matches?'light':'dark')});
setInterval(async()=>{try{const m=await j('meta');if(m.actualizado!=M.actualizado){const u=S.at(-1).f,h=A.hasta,pr=JSON.stringify(S.at(-1).p),bo=M.proximo?.bote;await cargar();if(S.at(-1).f!=u||A.hasta!=h||JSON.stringify(S.at(-1).p)!=pr||(M.proximo?.bote!=bo&&(location.hash||'#resumen')=='#resumen'))ir()}}catch{}},60000);
cargar().then(ir).catch(e=>{$('#main').innerHTML='<h2>No se han podido cargar los datos</h2><p class="sub">Abre la plataforma con «Abrir Euromillones» y recarga la página.</p>'});
