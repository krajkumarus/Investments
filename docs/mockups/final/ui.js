/* Formatting, tables, forms, charts and page routing. */
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let CUR='USD';
/* n is in USD. In the Original view a row shows its own market's currency. */
function money(n,d=2,mkt){
  const inr=CUR==='INR'||(CUR==='Original'&&mkt==='India'), v=Math.abs(n)*(inr?RATE:1);
  return (n<-0.004?'−':'')+(inr?'₹':'$')+v.toLocaleString(inr?'en-IN':'en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
}
const signed=(n,d=2,m)=>(n<-0.004?'':'+')+money(n,d,m);
const pct=n=>!isFinite(n)?'–':(n<0?'−':'+')+Math.abs(n).toFixed(2)+'%';
const cls=n=>n<0?'loss':'gain';
const colored=(n,d,m)=>`<span class="${cls(n)}">${signed(n,d,m)}</span>`;
const qtyFmt=q=>(+q.toFixed(4)).toLocaleString('en-US',{maximumFractionDigits:4});
const niceDate=s=>`${+s.slice(8,10)} ${MONTHS[+s.slice(5,7)-1]} ${s.slice(0,4)}`;
const hlink=sym=>`<a href="#holding/${sym}"><b>${sym}</b></a>`;

/* remembered choices: tabs, filters, sorting */
const S={};
const pick=(key,def)=>S[key]??def;
const seg=(key,options,def,label,klass='seg')=>`<div class="${klass}" role="group" aria-label="${label}">${options.map(o=>`<button data-set="${key}" data-val="${o}" aria-pressed="${pick(key,def)===o}">${o}</button>`).join('')}</div>`;
const select=(key,options,def,label)=>`<label class="q">${label} <select data-filter="${key}">${options.map(([v,t])=>`<option value="${esc(v)}" ${String(pick(key,def))===String(v)?'selected':''}>${esc(t)}</option>`).join('')}</select></label>`;

/* table with search and click-to-sort. col: [title, cell(row), sortValue(row), isNumber] */
const TABLES={};
function table(id,cols,rows,{empty='Nothing matches.',foot}={}){
  TABLES[id]={cols,rows,empty,foot};
  return `<div class="group" style="margin-bottom:8px"><input type="search" data-search="${id}" placeholder="Search" aria-label="Search this table" value="${esc(S['q'+id]||'')}"></div><div class="scroll" id="t-${id}">${tableBody(id)}</div>`;
}
function tableBody(id){
  const {cols,rows,empty,foot}=TABLES[id], q=(S['q'+id]||'').toLowerCase(), sort=S['s'+id];
  let list=rows.filter(r=>!q||cols.map(c=>c[2]?c[2](r):'').join(' ').toLowerCase().includes(q));
  if(sort){const f=cols[sort.i][2];list=[...list].sort((a,b)=>{const x=f(a),y=f(b);return (typeof x==='number'?x-y:String(x).localeCompare(String(y)))*sort.dir})}
  if(!list.length)return `<p class="q">${empty}</p>`;
  return `<table><thead><tr>${cols.map((c,i)=>`<th class="${c[3]?'r':''}" ${c[4]?`draggable="true" data-column="${c[4]}"`:''}>${c[2]?`<button data-sort="${id}" data-col="${i}">${c[0]}${sort&&sort.i===i?(sort.dir>0?' ▲':' ▼'):''}</button>`:c[0]}</th>`).join('')}</tr></thead><tbody>${list.map(r=>`<tr>${cols.map(c=>`<td class="${c[3]?'r':''}">${c[1](r)}</td>`).join('')}</tr>`).join('')}${foot?foot(list):''}</tbody></table>`;
}

function say(text){const m=$('#msg');m.textContent=text;clearTimeout(say.t);say.t=setTimeout(()=>m.textContent='',2600)}

/* side panel form. field: [name, label, type, value, options]. onSave returns an error or nothing */
function form(title,fields,onSave,{button='Save',extra='',danger}={}){
  const d=$('#dialog');
  d.innerHTML=`<form><h2>${title}</h2><p class="error" hidden></p>${fields.map(([n,l,type='text',v='',opts])=>`<label>${l}${type==='select'?`<select name="${n}">${opts.map(([o,t])=>`<option value="${esc(o)}" ${String(o)===String(v)?'selected':''}>${esc(t)}</option>`).join('')}</select>`:`<input name="${n}" type="${type}" value="${esc(v)}" ${type==='number'?'step="any" min="0"':''}>`}</label>`).join('')}${extra}<div class="group"><button class="btn main ${danger?'del':''}">${button}</button><button type="button" class="btn" data-close style="outline:1px solid #B5C6CC">Cancel</button></div></form>`;
  $('[data-close]',d).onclick=()=>d.close();
  $('form',d).onsubmit=e=>{e.preventDefault();const error=onSave(Object.fromEntries(new FormData(e.target)),e.target);if(error){const p=$('.error',d);p.textContent=error;p.hidden=false;return}d.close();save();draw()};
  d.showModal();
}
const confirmDelete=(title,text,run)=>form(title,[],()=>{const error=run();if(!error)say('Deleted');return error},{button:'Delete',danger:true,extra:`<p style="margin-bottom:16px">${text}</p>`});

/* stacked columns. series: [name, colour, values] */
function columns(labels,series,label){
  const max=Math.max(1,...labels.map((_,i)=>sum(series,s=>s[2][i]))), W=1000, step=W/labels.length, w=Math.min(48,step*.6);
  return `<p class="q">${series.map(s=>`<span class="key" style="background:${s[1]}"></span>${s[0]} &nbsp; `).join('')}</p><svg viewBox="0 0 ${W} 260" role="img" aria-label="${label}">${labels.map((l,i)=>{let y=230;const x=i*step+(step-w)/2;const tip=esc(l+'\n'+series.map(s=>`${s[0]} ${money(s[2][i])}`).join('\n'));return `<g data-tip="${tip}"><rect x="${i*step}" y="0" width="${step}" height="230" fill="transparent"/>${series.map(s=>{const h=s[2][i]/max*210;y-=h;const r=`<rect x="${x}" y="${y}" width="${w}" height="${Math.max(0,h-2)}" rx="3" fill="${s[1]}"/>`;return r}).join('')}<text x="${x+w/2}" y="252" text-anchor="middle">${l}</text></g>`}).join('')}<path d="M0 230H${W}" stroke="#4A6B78"/></svg>`;
}
const short=n=>{const inr=CUR==='INR',v=n*(inr?RATE:1);return inr?'₹'+(v/1e5).toFixed(1)+'L':'$'+(v/1000).toFixed(v<1e4?1:0)+'k'};

/* ---- routing ---- */
const PAGES={};
const MENU=['Dashboard','Portfolio','Goals','Income','News','Reports','Audit','Calculators'];
function route(){const [name,arg]=decodeURIComponent(location.hash.slice(1)||'Dashboard').split('/');return {name,arg}}
function draw(){
  const {name,arg}=route(), page=PAGES[name]||PAGES.Dashboard;
  const section={holding:'Portfolio',goal:'Goals'}[name]||(PAGES[name]?name:'Dashboard');
  const due=DB.audit.filter(a=>a.due&&!a.done).length;
  $('#menu').innerHTML=MENU.map(m=>`<a href="#${m}" ${m===section?'aria-current="page"':''}>${m}${m==='Audit'&&due?` (${due} to follow up)`:''}</a>`).join('');
  $('#currency').innerHTML=['USD','INR','Original'].map(c=>`<button data-cur="${c}" aria-pressed="${c===CUR}">${c}</button>`).join('');
  $('#title').textContent=section;
  $('#tagline').hidden=name!=='Dashboard'&&PAGES[name]!==undefined;
  const open=document.activeElement, field=open&&open.closest('.inputs')&&open.name;
  $('#view').innerHTML=(CUR==='Original'?'<p class="q">Rows use their own currency. Totals and charts that combine both markets are shown in USD.</p>':'')+page(arg);
  if(field)$(`.inputs [name="${field}"]`)?.focus();
}
function start(){
  load();
  try{CUR=localStorage.getItem(KEY+'-cur')||'USD'}catch(e){}
  addEventListener('hashchange',()=>{draw();scrollTo(0,0)});
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-set],[data-sort],[data-cur],[data-act]');if(!b)return;
    const d=b.dataset;
    if(d.cur){CUR=d.cur;try{localStorage.setItem(KEY+'-cur',CUR)}catch(x){}draw()}
    else if(d.set){S[d.set]=d.val;draw()}
    else if(d.sort){const old=S['s'+d.sort], i=+d.col;S['s'+d.sort]={i,dir:old&&old.i===i?-old.dir:1};$('#t-'+d.sort).innerHTML=tableBody(d.sort)}
    else ACT[d.act](d.id,b);
  });
  document.addEventListener('input',e=>{const id=e.target.dataset.search;if(id){S['q'+id]=e.target.value;$('#t-'+id).innerHTML=tableBody(id)}});
  document.addEventListener('change',e=>{const k=e.target.dataset.filter;if(k){S[k]=e.target.value;draw()}});
  let tip;
  const hide=()=>{tip&&tip.remove();tip=null;document.querySelectorAll('.cross').forEach(c=>c.style.display='none')};
  document.addEventListener('pointermove',e=>{
    const value=e.target.closest('#valuechart'), mark=e.target.closest('[data-tip]');
    const text=value?valueHover(e,value):mark&&mark.dataset.tip;
    if(!text)return hide();
    if(!tip){tip=document.body.appendChild(document.createElement('div'));tip.className='tip'}
    tip.textContent=text;tip.style.left=Math.min(e.clientX+14,innerWidth-tip.offsetWidth-8)+'px';tip.style.top=e.clientY+14+'px';
  });
  addEventListener('hashchange',hide);
  draw();
}
const ACT={reset(){confirmDelete('Reset sample data','This removes every change you made in this mockup.',()=>{try{localStorage.removeItem(KEY)}catch(e){}DB=seed()});$('#dialog .del').textContent='Reset'}};
