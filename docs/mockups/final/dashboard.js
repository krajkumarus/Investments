/* The dashboard, and the visuals it shares with other pages. */
const RANGES=['1M','3M','6M','1Y','3Y','5Y','All'], DAYS={'1M':31,'3M':92,'6M':183,'1Y':365,'3Y':1096,'5Y':1826};
let POINTS=[];

function valueChart(){
  const range=pick('range','1Y'), all=history(), slice=range==='All'?all:all.slice(-DAYS[range]-1);
  const step=Math.max(1,Math.floor(slice.length/240));
  POINTS=slice.filter((_,i)=>(slice.length-1-i)%step===0);
  const W=1000,H=270, vals=POINTS.flatMap(p=>[p.value,p.cost]), lo=Math.min(...vals)*.97, hi=Math.max(...vals)*1.02;
  const x=i=>i/(POINTS.length-1)*W, y=v=>H-(v-lo)/(hi-lo)*H;
  const line=k=>POINTS.map((p,i)=>(i?'L':'M')+x(i).toFixed(1)+' '+y(p[k]).toFixed(1)).join('');
  const gap=line('value')+[...POINTS.keys()].reverse().map(i=>`L${x(i).toFixed(1)} ${y(POINTS[i].cost).toFixed(1)}`).join('')+'Z';
  const costEdge=line('cost').slice(1);
  const label=d=>['1M','3M'].includes(range)?`${+d.slice(8)} ${MONTHS[+d.slice(5,7)-1]}`:`${MONTHS[+d.slice(5,7)-1]} ${d.slice(2,4)}`;
  const first=POINTS[0], last=POINTS.at(-1), change=(last.value-last.cost)-(first.value-first.cost);
  return `<section class="panel"><div class="bar"><h2>Value against cost</h2>${seg('range',RANGES,'1Y','Period')}</div>
  <p class="q"><span class="key" style="background:var(--gain)"></span>Value &nbsp; <span class="key" style="background:var(--quiet)"></span>Cost (dashed). Green fill is above cost, pink is below. Gain over cost changed by ${colored(change,0)} in this period.</p>
  <svg id="valuechart" viewBox="-58 -8 1066 304" role="img" aria-label="Value against cost over ${range}">
  <defs><clipPath id="above"><path d="M${costEdge}L${W} -20L0 -20Z"/></clipPath><clipPath id="below"><path d="M${costEdge}L${W} ${H+20}L0 ${H+20}Z"/></clipPath></defs>
  <rect x="0" y="0" width="${W}" height="${H}" fill="transparent"/>
  ${[0,1,2,3].map(i=>{const v=lo+(hi-lo)*(i+.5)/4;return `<path d="M0 ${y(v)}H${W}" stroke="#E1E9EB"/><text x="-8" y="${y(v)+4}" text-anchor="end">${short(v)}</text>`}).join('')}
  <path d="${gap}" fill="#06D6A0" opacity=".25" clip-path="url(#above)"/><path d="${gap}" fill="#EF476F" opacity=".3" clip-path="url(#below)"/>
  <path d="${line('cost')}" fill="none" stroke="#4A6B78" stroke-width="2" stroke-dasharray="6 5"/><path d="${line('value')}" fill="none" stroke="#04795B" stroke-width="2.5" stroke-linejoin="round"/>
  <g class="cross" style="display:none"><path stroke="#073B4C"/><circle r="5" fill="#04795B" stroke="#fff" stroke-width="2"/></g>
  ${[0,1,2,3,4,5].map(i=>{const k=Math.round(i*(POINTS.length-1)/5);return `<text x="${x(k)}" y="${H+22}" text-anchor="${i===0?'start':i===5?'end':'middle'}">${label(POINTS[k].date)}</text>`}).join('')}
  </svg></section>`;
}
function valueHover(e,svg){
  const m=svg.getScreenCTM();if(!m)return;
  const px=new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse()).x, i=Math.round(Math.max(0,Math.min(1000,px))/1000*(POINTS.length-1)), p=POINTS[i];
  const vals=POINTS.flatMap(p=>[p.value,p.cost]), lo=Math.min(...vals)*.97, hi=Math.max(...vals)*1.02, cx=i/(POINTS.length-1)*1000, c=$('.cross',svg);
  c.style.display='';$('path',c).setAttribute('d',`M${cx} 0V270`);$('circle',c).setAttribute('cx',cx);$('circle',c).setAttribute('cy',270-(p.value-lo)/(hi-lo)*270);
  return `${niceDate(p.date)}\nValue ${money(p.value)}\nCost  ${money(p.cost)}\nDiff  ${signed(p.value-p.cost)}`;
}

/* allocation as 100 squares, by portfolio, market or type of holding */
function allocation(){
  const by=pick('alloc','Portfolio'), f=allFigures();
  const groups=by==='Portfolio'?byPortfolio().map(p=>({name:p.name,value:p.value,color:PALETTE[Math.min(p.color,5)]})):
    by==='Market'?['US','India'].map((m,i)=>({name:m,value:sum(f.filter(h=>h.mkt===m),h=>h.value),color:PALETTE[[3,1][i]]})):
    [...f].sort((a,b)=>b.value-a.value).slice(0,5).map((h,i)=>({name:h.sym,value:h.value,color:PALETTE[i]})).concat({name:'All others',value:sum([...f].sort((a,b)=>b.value-a.value).slice(5),h=>h.value),color:PALETTE[5]});
  const total=sum(groups,g=>g.value)||1, n=groups.map(g=>Math.floor(g.value/total*100));
  groups.map((g,i)=>[g.value/total*100-n[i],i]).sort((a,b)=>b[0]-a[0]).slice(0,100-sum(n)).forEach(([,i])=>n[i]++);
  return `<section class="panel"><div class="bar"><h2>Where each 100 is invested</h2>${seg('alloc',['Portfolio','Market','Holding'],'Portfolio','Group by')}</div>
  <div style="display:flex;gap:48px;flex-wrap:wrap"><div class="waffle">${groups.map((g,i)=>`<i style="background:${g.color}" data-tip="${esc(g.name)}: ${money(g.value)}"></i>`.repeat(n[i])).join('')}</div>
  <ul class="rows" style="min-width:340px;flex:1;max-width:460px">${groups.map((g,i)=>`<li><span><span class="key" style="background:${g.color}"></span>${by==='Holding'&&holding(g.name)?hlink(g.name):by==='Portfolio'?`<a href="#Portfolio">${esc(g.name)}</a>`:esc(g.name)}</span><span class="num">${n[i]} squares, ${money(g.value,0)}</span></li>`).join('')}</ul></div></section>`;
}

/* goals in four views */
const COLOR={Behind:'#EF476F','On track':'#06D6A0',Complete:'#C78A0C','Not started':'#9DB1B9'};
const statusText=g=>g.status==='Complete'?'✓ Complete':g.status==='Behind'?'▼ Behind by '+money(g.path-g.value,0):g.status==='On track'?'▲ On track, '+money(g.value-g.path,0)+' ahead':'● Not started';
const statusHtml=g=>`<span class="${g.status==='Behind'?'loss':'gain'}">${statusText(g)}</span>`;
const goalLink=g=>`<a href="#goal/${g.id}"><b>${esc(g.name)}</b></a>`;
const share=g=>Math.min(100,g.value/g.target*100)||0;

function rings(list){
  return `<div class="rings">${list.map(g=>{const f=share(g),a=Math.min(1,g.path/g.target)*2*Math.PI;return `<div><svg viewBox="0 0 120 120" role="img" aria-label="${esc(g.name)}: ${f.toFixed(0)}% of target"><circle cx="60" cy="60" r="48" fill="none" stroke="#E1E9EB" stroke-width="14"/><circle cx="60" cy="60" r="48" fill="none" stroke="${COLOR[g.status]}" stroke-width="14" pathLength="100" stroke-dasharray="${f} 100" transform="rotate(-90 60 60)"/>${g.status==='Complete'?'':`<path d="M${60+39*Math.sin(a)} ${60-39*Math.cos(a)}L${60+57*Math.sin(a)} ${60-57*Math.cos(a)}" stroke="#073B4C" stroke-width="3"/>`}<text x="60" y="66" text-anchor="middle" style="font-size:18px;fill:#073B4C">${f.toFixed(0)}%</text></svg>${goalLink(g)}<div>${statusHtml(g)}</div><div class="q num">${money(g.value,0)} of ${money(g.target,0)}</div></div>`}).join('')}</div><p class="q" style="margin-top:16px">The dark tick on each ring shows where the goal should be today.</p>`;
}
/* dashed: planned path to the target. solid: actual value up to today (history is invented) */
function goalPath(g,height=170){
  const a=at(g.start), b=at(endOf(g)), now=at(TODAY), end=Math.max(b,now), top=Math.max(g.target,g.value)*1.08;
  const X=t=>(t-a)/(end-a)*440, Y=v=>130-v/top*130;
  const planned=Array.from({length:61},(_,i)=>{const t=a+(b-a)*i/60;return (i?'L':'M')+X(t).toFixed(1)+' '+Y(pathAt(g,t)).toFixed(1)}).join('');
  const actual=Array.from({length:41},(_,i)=>{const p=i/40,t=a+(now-a)*p,v=g.path?pathAt(g,t)*(1+(g.value/g.path-1)*p+.06*Math.sin(p*17)*(1-p)):g.value*p;return (i?'L':'M')+X(t).toFixed(1)+' '+Y(v).toFixed(1)}).join('');
  return `<svg viewBox="-4 -14 448 168" style="max-height:${height}px" role="img" aria-label="${esc(g.name)} actual value against its planned path"><path d="M0 ${Y(g.target)}H440" stroke="#C78A0C" stroke-dasharray="3 4"/><text x="0" y="${Y(g.target)-5}">Target ${money(g.target,0)}</text><path d="M0 130H440" stroke="#E1E9EB"/><path d="${planned}" fill="none" stroke="#4A6B78" stroke-width="2" stroke-dasharray="6 5"/><path d="${actual}" fill="none" stroke="#04795B" stroke-width="2.5"/><circle cx="${X(now)}" cy="${Y(g.value)}" r="7" fill="${COLOR[g.status]}" stroke="#073B4C" stroke-width="2" data-tip="Today&#10;Value ${money(g.value,0)}&#10;Path  ${money(g.path,0)}"/><text x="0" y="148">${g.start.slice(0,4)}</text><text x="440" y="148" text-anchor="end">${iso(end).slice(0,4)}</text></svg>`;
}
const paths=list=>`<p class="q" style="margin-bottom:12px">Solid line is what you have, dashed line is the plan.</p><div class="paths">${list.map(g=>`<div><div class="line">${goalLink(g)}${statusHtml(g)}</div>${goalPath(g)}</div>`).join('')}</div>`;
const tracks=list=>`<p class="q">The dark marker shows where each goal should be today.</p>${list.map(g=>`<div class="goal ${g.status==='Complete'?'done':''}"><div class="line">${goalLink(g)}${statusHtml(g)}</div><div class="track"><i style="width:${share(g)}%;background:${COLOR[g.status]}"></i>${g.status==='Complete'?'':`<u style="left:${Math.min(100,g.path/g.target*100)}%"></u>`}</div><div class="q num">${money(g.value,0)} of ${money(g.target,0)}</div></div>`).join('')}`;
function goalTable(list,manage){
  return table(manage?'goals':'dashgoals',[
    ['Goal',goalLink,g=>g.name],['Market',g=>g.mkt,g=>g.mkt],['Status',g=>g.status?statusHtml(g):'–',g=>g.status||''],
    ['Value',g=>money(g.value,0,g.mkt),g=>g.value,1],['Target',g=>g.target?money(g.target,0):'–',g=>g.target||0,1],
    ['Remaining',g=>g.target?money(Math.max(0,g.target-g.value),0):'–',g=>g.target?g.target-g.value:0,1],['Gain',g=>colored(g.gain,0,g.mkt),g=>g.gain,1],
    ...(manage?[['',g=>`<button class="link" data-act="editGoal" data-id="${g.id}">Edit</button><button class="link" data-act="delGoal" data-id="${g.id}">Delete</button>`]]:[])
  ],list);
}
function indianGoals(list){
  return list.length?`<h2 style="margin-top:24px">Indian goals</h2><ul class="rows">${list.map(g=>`<li><span>${goalLink(g)}</span><span class="num">${money(g.value,2,'India')} &nbsp; ${colored(g.gain,2,'India')} (${pct(g.gain/g.cost*100)})</span></li>`).join('')}</ul>`:'';
}
function goalViews(key,manage){
  const view=pick(key,'Rings'), all=goals(), us=all.filter(g=>g.mkt==='US').sort((a,b)=>(b.status==='Behind')-(a.status==='Behind')), india=all.filter(g=>g.mkt==='India');
  const body=!all.length?'<p class="q">No goals yet. Add one on the Goals page.</p>':view==='Table'?goalTable(all,manage):({Rings:rings,Paths:paths,Tracks:tracks}[view](us.filter(g=>g.cost)))+us.filter(g=>!g.cost).map(g=>`<p style="margin-top:12px">${goalLink(g)} <span class="q">has no shares yet.</span></p>`).join('')+indianGoals(india);
  return `<section class="panel"><div class="bar"><h2>Goals</h2><div class="group">${seg(key,['Rings','Paths','Tracks','Table'],'Rings','Goal view')}${manage?'<button class="btn main" data-act="addGoal">Add goal</button>':''}</div></div>${body}</section>`;
}

/* dividends as a calendar */
const divYears=()=>[...new Set(DB.dividends.map(d=>d.date.slice(0,4)))].sort().reverse();
function calendar(){
  const year=pick('calyear','2026'), list=DB.dividends.filter(d=>d.date.startsWith(year));
  const months=MONTHS.map((_,m)=>list.filter(d=>+d.date.slice(5,7)===m+1)), totalsBy=months.map(l=>sum(l,divNet)), max=Math.max(1,...totalsBy);
  return `<section class="panel"><div class="bar"><h2>Dividends in ${year}: ${money(sum(totalsBy),0)}</h2>${seg('calyear',divYears().slice(0,3).reverse(),'2026','Year')}</div><p class="q">Darker months paid more.</p><div class="cal">${months.map((l,i)=>`<div style="background:rgba(6,214,160,${(totalsBy[i]/max*.85+.05).toFixed(2)})" data-tip="${esc(l.map(d=>`${d.sym} ${money(divNet(d))} ${d.action.toLowerCase()}`).join('\n')||'No dividends')}">${MONTHS[i]}<b>${money(totalsBy[i],0)}</b><span class="num">${money(sum(l.filter(d=>d.action==='Cash'),divNet),0)} cash</span></div>`).join('')}</div></section>`;
}

/* today */
const newsList=items=>`<ul class="news">${items.map(n=>`<li><span class="tag ${n.mark}">${{pos:'▲ Positive',neu:'● Neutral',neg:'▼ Negative'}[n.mark]}</span><span><a href="https://example.com/?q=${encodeURIComponent(n.headline)}" target="_blank" rel="noopener">${esc(n.headline)}</a> <span class="q">${hlink(n.sym)} ${niceDate(n.date)}, ${esc(n.source)}</span></span></li>`).join('')}</ul>`;
function todayView(){
  const f=allFigures().filter(h=>h.qty>0).sort((a,b)=>b.day-a.day), rows=l=>l.map(h=>`<li><span>${hlink(h.sym)} <span class="q">${esc(h.name)}</span></span><span class="num ${cls(h.day)}">${pct(h.day)}</span></li>`).join('');
  return `<div class="cols"><section class="panel"><h2>Moved most today</h2><ul class="rows">${rows(f.filter(h=>h.day>0).slice(0,3))}${rows(f.filter(h=>h.day<0).slice(-3))}</ul></section><section class="panel"><div class="bar"><h2>News</h2><a href="#News">All news</a></div>${newsList(DB.news.slice(0,3))}</section></div>`;
}

PAGES.Dashboard=()=>{
  const t=totals(), tab=pick('dash','Value');
  return `<section class="panel strip"><div><div class="q">Total value</div><div class="lead">${money(t.value)}</div><div class="${cls(t.day)}">${t.day<0?'▼ Down':'▲ Up'} ${money(Math.abs(t.day))} (${pct(t.dayPct)}) on the day</div></div><div>Unrealized gain<b class="${cls(t.unreal)}">${signed(t.unreal)}</b><a class="q" href="#Portfolio">See holdings</a></div><div>Realized gain<b class="${cls(t.realized)}">${signed(t.realized)}</b><a class="q" href="#Reports">Sales ${money(t.sold,0)}, dividends ${money(t.divs,0)}</a></div></section>
  ${seg('dash',['Value','Allocation','Goals','Income','Today'],'Value','Dashboard section','tabs')}
  ${{Value:valueChart,Allocation:allocation,Goals:()=>goalViews('dashview'),Income:calendar,Today:todayView}[tab]()}`;
};
