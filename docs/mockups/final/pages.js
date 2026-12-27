/* Goals, Income, News, Reports, Audit and Calculators. */
const goalById=id=>DB.goals.find(g=>g.id===+id);

/* ---- goals ---- */
PAGES.Goals=()=>goalViews('goalview',true);
PAGES.goal=id=>{
  if(!goalById(id))return '<section class="panel">That goal no longer exists. <a href="#Goals">Back to Goals</a></section>';
  const g=goalFig(goalById(id)), us=g.mkt==='US', diff=us?g.value-g.path:0;
  return `<p><a href="#Goals">Back to Goals</a></p><section class="panel strip"><div><div class="q">${esc(g.name)}, ${g.mkt} ${g.type} goal</div><div class="lead">${money(g.value,2,g.mkt)}</div>${us?`<div>${statusHtml(g)} ${g.status==='Complete'||!g.cost?'':`<span class="q">(${pct(diff/g.path*100)} against today's path)</span>`}</div>`:`<div class="${cls(g.gain)}">${signed(g.gain,2,g.mkt)} (${pct(g.gain/g.cost*100)})</div>`}</div>
  ${us?`<div>Target<b>${money(g.target,0)}</b><span class="q">by ${niceDate(endOf(g))}, ${g.rate}% a year from its stocks</span></div><div>Balance remaining<b>${money(Math.max(0,g.target-g.value),0)}</b></div><div>Invested<b>${money(g.cost,0)}</b><span class="q">cost of the shares below</span></div>`:`<div>Cost<b>${money(g.cost,0,g.mkt)}</b></div>`}
  <div class="group"><button class="btn main" data-act="editGoal" data-id="${g.id}">Edit goal</button><button class="btn" data-act="delGoal" data-id="${g.id}">Delete goal</button></div></section>
  ${us&&g.cost?`<section class="panel"><h2>Actual value against the plan</h2>${goalPath(g,320)}</section>`:''}
  <section class="panel"><div class="bar"><h2>Shares set aside for this goal</h2><button class="btn main" data-act="assignShares" data-id="${g.id}">Assign shares</button></div>${table('gshares',[['Holding',p=>hlink(p.sym),p=>p.sym],['Shares',p=>qtyFmt(p.qty),p=>p.qty,1],...(us?[['Past return',p=>p.past!=null?p.past+'% a year':'No history',p=>p.past??-1,1]]:[]),['Value',p=>money(p.value,2,g.mkt),p=>p.value,1],['Gain',p=>colored(p.value-p.cost,2,g.mkt),p=>p.value-p.cost,1],['',p=>`<button class="link" data-act="moveShares" data-id="${g.id}|${p.sym}">Move</button> &nbsp; <button class="link" data-act="unassign" data-id="${g.id}|${p.sym}">Remove</button>`]],g.parts,{empty:'No shares assigned yet.'})}</section>`;
};
/* share inputs and the live box, used by "Add goal" and "Assign shares". The invested amount is what the shares cost. */
const freeShares=(sym,g)=>sum(lots(sym),l=>l.left)-sum(DB.goals.filter(x=>x.id!==g?.id).flatMap(x=>x.shares).filter(s=>s.sym===sym),s=>s.qty);
/* shares of a holding not yet assigned to any goal */
const unassigned=sym=>freeShares(sym)>1e-3?freeShares(sym):0;
const ETFS=['SCHD','VYM','VOO','NIFTYBEES'];
/* a goal's shares with more of one holding added */
const withShares=(shares,sym,qty)=>shares.some(s=>s.sym===sym)?shares.map(s=>s.sym===sym?{sym,qty:+(s.qty+qty).toFixed(4)}:s):[...shares,{sym,qty}];
const picked=v=>v.sym&&+v.qty>0?{sym:v.sym,qty:+v.qty}:null;
const pickError=v=>!v.sym?'There are no unassigned shares in this market.':!(+v.qty>0)?'Enter how many shares to assign.':+v.qty>unassigned(v.sym)+1e-3?`Only ${qtyFmt(unassigned(v.sym))} ${v.sym} shares are available.`:'';
const PICKER='<div id="pickshares"></div><label>Shares<input name="qty" type="number" step="any" min="0" placeholder="0"></label><div id="worked" class="goal" style="background:var(--page);margin-bottom:16px" aria-live="polite"></div>';
function shareInputs(mkt){
  const open=DB.holdings.filter(h=>h.mkt===mkt&&unassigned(h.sym));
  const group=(label,etf)=>{const list=open.filter(h=>ETFS.includes(h.sym)===etf);return list.length?`<optgroup label="${label}">${list.map(h=>`<option value="${esc(h.sym)}">${esc(h.sym)}, ${esc(h.name)} (${qtyFmt(unassigned(h.sym))} available)</option>`).join('')}</optgroup>`:''};
  $('#pickshares').innerHTML=`<label>Stock or ETF<select name="sym">${group('Stocks',false)+group('ETFs',true)}</select></label>`;
}
function sharesWorth(shares,{mkt,start,years}){
  const parts=shares.map(s=>{const f=figures(holding(s.sym));return {past:f.past,value:usd(s.qty*f.price,s.sym),cost:f.qty?f.cost*s.qty/f.qty:0}});
  const cost=sum(parts,p=>p.cost), value=sum(parts,p=>p.value), plan={start,rate:goalRate(parts),years:Math.floor(years),amount:cost};
  $('#worked').innerHTML=`<div class="line"><span>Invested amount</span><b class="num">${money(cost)}</b></div><div class="line"><span>Value today</span><span class="num">${money(value)}</span></div>${mkt==='US'?`<div class="line"><span>Yearly rate, from these stocks</span><span class="num">${plan.rate}%</span></div>`:''}${mkt==='US'&&start&&plan.years>0?`<div class="line"><span>Target by ${niceDate(endOf(plan))}</span><span class="num">${money(pathAt(plan,at(endOf(plan))))}</span></div>`:''}`;
}
/* Add takes the first shares too. Edit changes only the basic details. */
function goalForm(g){
  form(g?'Edit goal':'Add goal',[['name','Name','text',g?.name||''],['mkt','Market','select',g?.mkt||'US',[['US','US'],['India','India']]],['type','Type','select',g?.type||'standard',[['standard','Standard'],['income','Income']]],
    ['years','Target years','number',g?.years||15],['start','Start date','date',g?.start||TODAY]],v=>{
    if(!v.name.trim()||!v.start)return 'Enter a name and a start date.';
    if(v.start>TODAY)return 'Choose a start date up to today.';
    const us=v.mkt==='US';
    if(us&&!(+v.years>=1&&+v.years<=50))return 'Years must be 1 to 50.';
    if(g&&v.mkt!==g.mkt&&g.shares.length)return 'Remove this goal’s shares before changing its market.';
    if(!g&&pickError(v))return pickError(v);
    const shares=g?g.shares:[picked(v)];
    const data={name:v.name.trim(),mkt:v.mkt,type:v.type,start:v.start,years:us?Math.floor(v.years):0,shares};
    if(g)Object.assign(g,data);else DB.goals.push({id:DB.next++,reinvest:false,...data});
    log('Goal','',`${g?'Edited':'Added'} goal ${data.name}`);say('Goal saved');
  },{extra:g?'':PICKER});
  const el=$('#dialog form');
  const worked=()=>{const v=Object.fromEntries(new FormData(el)),s=picked(v);sharesWorth(s?[s]:[],v)};
  const list=()=>{
    el.years.closest('label').hidden=el.mkt.value==='India';
    if(!g){shareInputs(el.mkt.value);worked()}
  };
  el.mkt.onchange=list;if(!g)el.oninput=worked;list();
}
/* one holding at a time, added to what the goal already has. The box shows the goal after adding it */
function sharesForm(g){
  form('Assign shares to '+esc(g.name),[],v=>{
    const error=pickError(v);if(error)return error;
    g.shares=withShares(g.shares,v.sym,+v.qty);log('Goal',v.sym,`Assigned ${qtyFmt(+v.qty)} to ${g.name}`);say('Shares assigned');
  },{button:'Assign',extra:PICKER});
  const el=$('#dialog form'), worked=()=>{const s=picked(Object.fromEntries(new FormData(el)));sharesWorth(s?withShares(g.shares,s.sym,s.qty):g.shares,g)};
  shareInputs(g.mkt);el.oninput=worked;worked();
}
/* take some or all of one holding out of a goal, leaving it unassigned or moving it to another goal */
function takeShares(id,move){
  const [gid,sym]=id.split('|'), g=goalById(gid), have=g.shares.find(s=>s.sym===sym).qty;
  const others=DB.goals.filter(x=>x!==g&&x.mkt===g.mkt);
  if(move&&!others.length)return say(`Add another ${g.mkt} goal first`);
  form(`${move?'Move':'Remove'} ${esc(sym)} ${move?'from':'out of'} ${esc(g.name)}`,[...(move?[['to','Move to goal','select',others[0].id,others.map(x=>[x.id,x.name])]]:[]),['qty',`Shares (${qtyFmt(have)} in this goal)`,'number',+have.toFixed(4)]],v=>{
    const qty=+v.qty, all=qty>have-1e-3;
    if(!(qty>0)||qty>have+1e-3)return `Enter a number up to ${qtyFmt(have)}.`;
    g.shares=all?g.shares.filter(s=>s.sym!==sym):g.shares.map(s=>s.sym===sym?{sym,qty:+(have-qty).toFixed(4)}:s);
    if(move){const to=goalById(v.to);to.shares=withShares(to.shares,sym,all?have:qty);log('Goal',sym,`Moved ${qtyFmt(qty)} from ${g.name} to ${to.name}`);say(`Moved to ${to.name}`)}
    else{log('Goal',sym,`Removed ${qtyFmt(qty)} from ${g.name}`);say('Shares removed')}
  },{button:move?'Move shares':'Remove shares'});
}
Object.assign(ACT,{
  addGoal:()=>goalForm(), editGoal:id=>goalForm(goalById(id)), assignShares:id=>sharesForm(goalById(id)),
  delGoal(id){const g=goalById(id);confirmDelete('Delete '+esc(g.name),`Its ${g.shares.length} share assignments are freed. The shares stay in their portfolios.`,()=>{DB.goals=DB.goals.filter(x=>x!==g);log('Goal','',`Deleted goal ${g.name}`);if(route().name==='goal')location.hash='Goals'})},
  unassign:id=>takeShares(id), moveShares:id=>takeShares(id,true)
});

/* ---- income ---- */
function dividendTable(sym){
  return table(sym?'hdiv':'div',[['Date',d=>niceDate(d.date),d=>d.date],['Holding',d=>hlink(d.sym),d=>d.sym],['Amount',d=>money(usd(d.amount,d.sym),2,holding(d.sym).mkt),d=>usd(d.amount,d.sym),1],['Tax',d=>money(usd(d.tax,d.sym),2,holding(d.sym).mkt),d=>d.tax,1],['Kept as',d=>d.action,d=>d.action],
    ['Status',d=>d.estimated?`<span class="tag warn">Estimated</span> <button class="link" data-act="confirmDiv" data-id="${d.id}">Confirm</button>`:'✓ Received',d=>d.estimated?'Estimated':'Received'],
    ['',d=>`<button class="link" data-act="editDiv" data-id="${d.id}">Edit</button><button class="link" data-act="delDiv" data-id="${d.id}">Delete</button>`]],DB.dividends.filter(d=>!sym||d.sym===sym).sort((a,b)=>b.date.localeCompare(a.date)),{empty:'No dividends yet.'});
}
PAGES.Income=()=>{
  const view=pick('iview','Calendar'), last=sum(DB.dividends.filter(d=>d.date>'2025-12-27'),divNet);
  const income=goals().filter(g=>g.type==='income');
  const views={
    Calendar:calendar,
    Dividends:()=>`<section class="panel"><div class="bar"><h2>All dividends</h2><button class="btn main" data-act="addDiv">Add dividend</button></div>${dividendTable()}</section>`,
    Upcoming:()=>`<section class="panel"><h2>Upcoming dividends</h2><ul class="rows"><li><span>${holding('SCHD')?hlink('SCHD'):'SCHD'}</span><span class="num">24 Mar 2027, about ${money(91.5)}</span></li><li><span>${holding('O')?hlink('O'):'O'}</span><span class="num">15 Jan 2027, about ${money(40.6,2)}</span></li></ul><p class="q">Only dates announced by the data source are shown.</p></section>`,
    Suggestions:()=>`<section class="panel"><h2>Dividends from before you added the holding</h2>${DB.suggestions.length?table('sug',[['Date',d=>niceDate(d.date),d=>d.date],['Holding',d=>hlink(d.sym),d=>d.sym],['Amount',d=>money(usd(d.amount,d.sym),2,holding(d.sym).mkt),d=>d.amount,1],['',d=>['Cash','Reinvested','Ignore'].map(a=>`<button class="link" data-act="suggest" data-id="${d.id}|${a}">${a==='Ignore'?'Ignore':'Accept as '+a.toLowerCase()}</button>`).join('')]],DB.suggestions):'<p class="q">Nothing left to review.</p>'}</section>`
  };
  return `<section class="panel strip"><div><div class="q">Dividends in the last 12 months</div><div class="lead">${money(last)}</div></div><div>Next expected<b>${money(40.6)}</b><span class="q">O, 15 Jan 2027</span></div></section>
  <section class="panel"><h2>Income goals</h2><ul class="rows">${income.map(g=>{const d=sum(DB.dividends.filter(x=>x.date>'2025-12-27'&&g.shares.some(s=>s.sym===x.sym)),x=>divNet(x)*Math.min(1,g.shares.find(s=>s.sym===x.sym).qty/(sum(lots(x.sym),l=>l.left)||1)));return `<li><span>${goalLink(g)} ${g.status?statusHtml(g):''}</span><span class="group"><span class="num">${money(g.value,0,g.mkt)}, ${money(d,0,g.mkt)} in 12 months</span><button class="btn" data-act="reinvest" data-id="${g.id}" aria-pressed="${g.reinvest}">Reinvest ${g.reinvest?'on':'off'}</button></span></li>`}).join('')}</ul></section>
  ${seg('iview',['Calendar','Dividends','Upcoming','Suggestions'],'Calendar','Income view','tabs')}${views[view]()}`;
};
function divForm(d){
  form(d?'Edit dividend':'Add dividend',[['sym','Holding','select',d?.sym||DB.holdings[0].sym,symOptions()],['date','Date','date',d?.date||TODAY],['amount','Amount before tax, in the holding\'s currency','number',d?.amount??''],['tax','Tax withheld','number',d?.tax||0],['action','Kept as','select',d?.action||'Cash',[['Cash','Cash'],['Reinvested','Reinvested']]]],v=>{
    if(!v.date||!(+v.amount>0))return 'Enter a date and an amount above zero.';
    if(+v.tax>+v.amount)return 'Tax can\'t be more than the amount.';
    const data={sym:v.sym,date:v.date,amount:+v.amount,tax:+v.tax,action:v.action,estimated:false};
    if(d)Object.assign(d,data);else DB.dividends.push({id:DB.next++,...data});
    log('Holding',v.sym,`${d?'Edited':'Added'} a dividend`);say('Dividend saved');
  });
}
Object.assign(ACT,{
  addDiv:()=>divForm(), editDiv:id=>divForm(DB.dividends.find(d=>d.id===+id)),
  delDiv(id){const d=DB.dividends.find(d=>d.id===+id);confirmDelete('Delete dividend',`${d.sym} on ${niceDate(d.date)}.`,()=>{DB.dividends=DB.dividends.filter(x=>x!==d);log('Holding',d.sym,'Deleted a dividend')})},
  confirmDiv(id){const d=DB.dividends.find(d=>d.id===+id);d.estimated=false;log('Holding',d.sym,'Confirmed a dividend');save();draw();say('Dividend confirmed')},
  reinvest(id){const g=goalById(id);g.reinvest=!g.reinvest;log('Goal','',`Turned reinvesting ${g.reinvest?'on':'off'} for ${g.name}`);save();draw()},
  suggest(id){const [sid,action]=id.split('|'),s=DB.suggestions.find(s=>s.id===+sid);DB.suggestions=DB.suggestions.filter(x=>x!==s);if(action!=='Ignore')DB.dividends.push({id:DB.next++,sym:s.sym,date:s.date,amount:s.amount,tax:0,action,estimated:false});log('Holding',s.sym,`Past dividend: ${action==='Ignore'?'ignored':'accepted as '+action.toLowerCase()}`);save();draw();say('Saved')}
});

/* ---- news ---- */
PAGES.News=()=>{
  const q=pick('nq',''), mkt=pick('nmkt',''), pf=pick('npf',''), mark=pick('nmark',''), sym=pick('nsym','');
  const list=DB.news.filter(n=>{const h=holding(n.sym);return h&&(!sym||n.sym===sym)&&(!mkt||h.mkt===mkt)&&(!pf||h.pf===+pf)&&(!mark||n.mark===mark)&&(!q||(n.headline+n.sym).toLowerCase().includes(q.toLowerCase()))});
  const days=[...new Set(list.map(n=>n.date))];
  return `<section class="panel"><div class="group"><label class="q">Search <input type="search" data-filter="nq" value="${esc(q)}" placeholder="Then press Enter"></label>${select('nsym',[['','All'],...DB.holdings.map(h=>[h.sym,h.sym])],'','Holding')}${select('npf',[['','All'],...pfOptions()],'','Portfolio')}${select('nmkt',[['','All'],['US','US'],['India','India']],'','Market')}${select('nmark',[['','All'],['pos','Positive'],['neu','Neutral'],['neg','Negative']],'','Marking')}</div></section>
  <section class="panel">${days.map(d=>`<h2>${niceDate(d)}</h2>${newsList(list.filter(n=>n.date===d))}`).join('')||'<p class="q">No stories match these filters.</p>'}<p class="q" style="margin-top:12px">Marked by a simple word score. Read the story before acting on it.</p></section>`;
};

/* ---- reports ---- */
PAGES.Reports=()=>{
  const kind=pick('report','Dividend income'), type=pick('ytype','Calendar'), fy=type==='Financial';
  const years=[2026,2025,2024], year=+pick('ryear','2026'), pf=pick('rpf',''), mkt=pick('rmkt','');
  const from=fy?`${year}-04-01`:`${year}-01-01`, to=fy?`${year+1}-03-31`:`${year}-12-31`;
  const inScope=sym=>{const h=holding(sym);return (!pf||h.pf===+pf)&&(!mkt||h.mkt===mkt)};
  const inPeriod=d=>d>=from&&d<=to;
  const order=fy?[3,4,5,6,7,8,9,10,11,0,1,2]:[...Array(12).keys()];
  let body;
  if(kind==='Dividend income'){
    const l=DB.dividends.filter(d=>inPeriod(d.date)&&inScope(d.sym)), part=a=>order.map(m=>sum(l.filter(d=>+d.date.slice(5,7)===m+1&&d.action===a),divNet));
    body=`<div class="strip" style="justify-content:flex-start"><div>Total<b>${money(sum(l,divNet))}</b></div><div>Cash<b>${money(sum(l.filter(d=>d.action==='Cash'),divNet))}</b></div><div>Tax withheld<b>${money(sum(l,d=>usd(d.tax,d.sym)))}</b></div><div>Still estimated<b>${l.filter(d=>d.estimated).length}</b></div></div>${columns(order.map(m=>MONTHS[m]),[['Reinvested','#06D6A0',part('Reinvested')],['Cash','#FFC145',part('Cash')]],'Dividends by month')}`+
      table('rdiv',[['Holding',r=>hlink(r.sym),r=>r.sym],['Reinvested',r=>money(r.re),r=>r.re,1],['Cash',r=>money(r.cash),r=>r.cash,1],['Total',r=>money(r.re+r.cash),r=>r.re+r.cash,1]],[...new Set(l.map(d=>d.sym))].map(sym=>({sym,re:sum(l.filter(d=>d.sym===sym&&d.action!=='Cash'),divNet),cash:sum(l.filter(d=>d.sym===sym&&d.action==='Cash'),divNet)})),{empty:'No dividends in this period.'});
  }else if(kind==='Realized gains'){
    const l=sales().filter(s=>inPeriod(s.sold)&&inScope(s.sym)), cash=sum(DB.dividends.filter(d=>d.action==='Cash'&&inPeriod(d.date)&&inScope(d.sym)),divNet);
    body=`<div class="strip" style="justify-content:flex-start"><div>Short term<b>${signed(sum(l.filter(s=>s.term==='Short'),s=>s.gain))}</b></div><div>Long term<b>${signed(sum(l.filter(s=>s.term==='Long'),s=>s.gain))}</b></div><div>Cash dividends<b>${signed(cash)}</b></div></div>`+
      table('rgain',[['Holding',s=>hlink(s.sym),s=>s.sym],['Quantity',s=>qtyFmt(s.qty),s=>s.qty,1],['Bought',s=>niceDate(s.bought),s=>s.bought],['Sold',s=>niceDate(s.sold),s=>s.sold],['Proceeds',s=>money(s.proceeds),s=>s.proceeds,1],['Cost',s=>money(s.cost),s=>s.cost,1],['Gain',s=>colored(s.gain),s=>s.gain,1],['Gain %',s=>pct(s.gain/s.cost*100),s=>s.gain/s.cost,1],['Term',s=>s.term,s=>s.term]],l,{empty:`No sales in ${fy?year+'-'+String(year+1).slice(2):year}.`});
  }else{
    const valueOn=(hs,d)=>sum(hs,h=>usd(heldOn(h.sym,d)*(d===TODAY?h.price:priceOn(h,at(d))),h.sym));
    const startDay=iso(at(from)-DAYMS), endDay=to>TODAY?TODAY:to;
    const rows=from>TODAY?[]:byPortfolio().filter(p=>(!pf||p.id===+pf)).map(p=>{
      const hs=allFigures().filter(h=>h.pf===p.id&&(!mkt||h.mkt===mkt)), end=valueOn(hs,endDay), start=valueOn(hs,startDay);
      const flows=[...DB.tx.filter(t=>inPeriod(t.date)&&hs.some(h=>h.sym===t.sym)).map(t=>[t.date,(t.type==='buy'?1:-1)*usd(t.qty*t.price,t.sym)]),...DB.dividends.filter(d=>d.action==='Cash'&&inPeriod(d.date)&&hs.some(h=>h.sym===d.sym)).map(d=>[d.date,-divNet(d)])];
      const added=sum(flows.filter(f=>f[1]>0),f=>f[1]), out=-sum(flows.filter(f=>f[1]<0),f=>f[1]), gain=end-start-added+out;
      const base=start+sum(flows,([d,a])=>a*(at(endDay)-at(d)+DAYMS)/(at(endDay)-at(startDay)));
      return {name:p.name,start,end,added,out,gain,ret:base>0?gain/base*100:NaN}});
    body=table('rperf',[['Portfolio',r=>esc(r.name),r=>r.name],['Start value',r=>money(r.start,0),r=>r.start,1],['End value',r=>money(r.end,0),r=>r.end,1],['Money added',r=>money(r.added,0),r=>r.added,1],['Money taken out',r=>money(r.out,0),r=>r.out,1],['Gain',r=>colored(r.gain,0),r=>r.gain,1],['Return',r=>pct(r.ret),r=>r.ret||0,1]],rows,{empty:'Nothing in this period.',foot:l=>`<tr class="sum"><td>Total</td>${['start','end','added','out'].map(k=>`<td class="r">${money(sum(l,r=>r[k]),0)}</td>`).join('')}<td class="r">${colored(sum(l,r=>r.gain),0)}</td><td></td></tr>`})+'<p class="q">Past values in this mockup are estimated.</p>';
  }
  return `${seg('report',['Dividend income','Realized gains','Performance'],'Dividend income','Report','tabs')}<section class="panel"><div class="group">${select('ytype',[['Calendar','Calendar'],['Financial','Financial']],'Calendar','Year type')}${select('ryear',years.map(y=>[y,fy?y+'-'+String(y+1).slice(2):y]),'2026','Year')}${select('rpf',[['','All'],...pfOptions()],'','Portfolio')}${select('rmkt',[['','All'],['US','US'],['India','India']],'','Market')}</div></section>
  <section class="panel"><p class="q" style="margin-bottom:12px">${niceDate(from)} to ${niceDate(to)}${to>TODAY?' (so far)':''}. Shown in ${CUR==='INR'?'INR':'USD'}. $1 = ₹92.93 on 24 December 2026.</p>${body}<p class="q" style="margin-top:12px">For information only. Not for filing taxes.</p></section>`;
};

/* ---- audit ---- */
PAGES.Audit=()=>{
  const view=pick('aview','All'), type=pick('atype',''), due=DB.audit.filter(a=>a.due&&!a.done);
  const list=DB.audit.filter(a=>(view==='All'||a.due&&!a.done)&&(!type||a.type===type));
  return `<div class="bar">${seg('aview',['All','Follow-ups'],'All','Audit view','tabs')}<div class="group"><span class="q">${due.length} open follow-ups</span><button class="btn main" data-act="addNote">Add note</button></div></div>
  <section class="panel"><div class="bar">${select('atype',[['','All'],...['Portfolio','Goal','Holding','Note','System'].map(t=>[t,t])],'','Type')}</div>${table('audit',[['When',a=>niceDate(a.when)+', '+a.when.slice(11),a=>a.when],['Type',a=>a.type,a=>a.type],['Holding',a=>a.sym?(holding(a.sym)?hlink(a.sym):esc(a.sym)):'',a=>a.sym],['What happened',a=>esc(a.text),a=>a.text],
    ['Follow up',a=>a.due?(a.done?'✓ Done':`<span class="tag ${a.due<TODAY?'neg':'warn'}">Due ${niceDate(a.due)}</span> <button class="link" data-act="done" data-id="${a.id}">Mark done</button>`):'',a=>a.due||''],
    ['',a=>a.auto?`<button class="link" data-act="follow" data-id="${a.id}">Follow up</button>`:`<button class="link" data-act="editNote" data-id="${a.id}">Edit</button><button class="link" data-act="delNote" data-id="${a.id}">Delete</button>`]],list)}</section>`;
};
function noteForm(n,from){
  form(n?'Edit note':'Add note',[['text','Note','text',n?.text||(from?'Follow up: '+from.text:'')],['sym','Holding','select',n?.sym||from?.sym||'',[['','None'],...symOptions()]],['due','Follow-up date (optional)','date',n?.due||'']],v=>{
    if(!v.text.trim())return 'Write the note.';
    const data={text:v.text.trim(),sym:v.sym,due:v.due};
    if(n)Object.assign(n,data);else DB.audit.unshift({id:DB.next++,when:TODAY+' '+new Date().toTimeString().slice(0,5),type:'Note',auto:false,done:false,...data});
    say('Note saved');
  });
}
const entry=id=>DB.audit.find(a=>a.id===+id);
Object.assign(ACT,{
  addNote:()=>noteForm(), editNote:id=>noteForm(entry(id)), follow:id=>noteForm(null,entry(id)),
  delNote(id){const n=entry(id);confirmDelete('Delete note',esc(n.text),()=>{DB.audit=DB.audit.filter(a=>a!==n)})},
  done(id){entry(id).done=true;save();draw();say('Marked done')}
});

/* ---- calculators ---- */
const CALC={principal:10000,contrib:200,every:'12',rate:8,years:10,n:'12',loan:300000,lrate:6,lyears:30,start:'2027-01',cur:'USD',lcur:'USD'};
let KIND='Compound interest';
const plain=(n,c)=>(c==='INR'?'₹':'$')+n.toLocaleString(c==='INR'?'en-IN':'en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const input=(k,label,type='number')=>`<label>${label}<input name="${k}" type="${type}" value="${CALC[k]}" step="any"></label>`;
const choice=(k,label,options)=>`<label>${label}<select name="${k}">${options.map(([v,t])=>`<option value="${v}" ${CALC[k]===v?'selected':''}>${t}</option>`).join('')}</select></label>`;
function compound(){
  const P=+CALC.principal,C=+CALC.contrib,m=+CALC.every,n=+CALC.n,r=CALC.rate/100,Y=Math.floor(+CALC.years),c=CALC.cur;
  if(!(P>=0&&C>=0&&r>=0&&r<=1&&Y>=1&&Y<=50))return '<p class="error">Use amounts of zero or more, a rate from 0 to 100 and 1 to 50 years.</p>';
  const per=m||n, i=Math.pow(1+r/n,n/per)-1, rows=[];let bal=P,paid=P;
  for(let y=1;y<=Y;y++){for(let k=0;k<per;k++){bal*=1+i;if(m){bal+=C;paid+=C}}rows.push({y,paid,interest:bal-paid,bal})}
  return `<div class="strip" style="justify-content:flex-start"><div>Final amount<b>${plain(bal,c)}</b></div><div>Paid in<b>${plain(paid,c)}</b></div><div>Interest<b>${plain(bal-paid,c)}</b></div></div>${yearChart(rows,'paid','interest','Paid in','#06D6A0','Interest','#FFC145',c)}${table('calc',[['Year',x=>x.y,x=>x.y],['Paid in',x=>plain(x.paid,c),x=>x.paid,1],['Interest',x=>plain(x.interest,c),x=>x.interest,1],['Balance',x=>plain(x.bal,c),x=>x.bal,1]],rows)}`;
}
function yearChart(rows,a,b,an,ac,bn,bc,cur){
  const max=Math.max(1,...rows.map(r=>r[a]+r[b])), step=1000/rows.length;
  return `<p class="q"><span class="key" style="background:${ac}"></span>${an} &nbsp; <span class="key" style="background:${bc}"></span>${bn}</p><svg viewBox="0 0 1000 240">${rows.map((r,i)=>{const h1=r[a]/max*210,h2=r[b]/max*210,w=step*.7,x=i*step+step*.15;return `<g data-tip="Year ${r.y}&#10;${an} ${plain(r[a],cur)}&#10;${bn} ${plain(r[b],cur)}"><rect x="${x}" y="${220-h1}" width="${w}" height="${h1}" fill="${ac}"/><rect x="${x}" y="${218-h1-h2}" width="${w}" height="${h2}" fill="${bc}"/>${rows.length<=15||(i+1)%5===0?`<text x="${x+w/2}" y="238" text-anchor="middle">${r.y}</text>`:''}</g>`}).join('')}</svg>`;
}
function loan(){
  const P=+CALC.loan,i=CALC.lrate/1200,n=Math.floor(+CALC.lyears)*12,c=CALC.lcur;
  if(!(P>0&&i>=0&&i<=1/12&&n>=12&&n<=600&&CALC.start))return '<p class="error">Use a loan above zero, a rate from 0 to 100, 1 to 50 years and a first payment month.</p>';
  const cent=x=>Math.round(x*100)/100, pay=cent(i?P*i/(1-Math.pow(1+i,-n)):P/n), months=[], years=[];let bal=P,[y,m]=CALC.start.split('-').map(Number);
  for(let k=0;k<n&&bal>0;k++){
    const interest=cent(bal*i), principal=k===n-1||pay-interest>bal?bal:cent(pay-interest);bal=cent(bal-principal);
    months.push({when:`${MONTHS[m-1]} ${y}`,order:k,pay:cent(principal+interest),principal,interest,bal});
    let row=years.at(-1);if(!row||row.y!==y)years.push(row={y,principal:0,interest:0,pay:0,when:String(y),order:y});
    row.principal+=principal;row.interest+=interest;row.pay+=principal+interest;row.bal=bal;if(++m>12){m=1;y++}
  }
  const by=pick('loanby','By year');
  return `<div class="strip" style="justify-content:flex-start"><div>Monthly payment<b>${plain(pay,c)}</b></div><div>Total interest<b>${plain(sum(months,x=>x.interest),c)}</b></div><div>Paid off<b>${months.at(-1).when}</b></div></div>${yearChart(years,'principal','interest','Principal','#06D6A0','Interest','#F78C6B',c)}${seg('loanby',['By year','By month'],'By year','Table detail')}${table('calc'+by.slice(3),[['When',x=>x.when,x=>x.when],['Payment',x=>plain(x.pay,c),x=>x.pay,1],['Principal',x=>plain(x.principal,c),x=>x.principal,1],['Interest',x=>plain(x.interest,c),x=>x.interest,1],['Balance',x=>plain(x.bal,c),x=>x.bal,1]],by==='By year'?years:months)}`;
}
PAGES.Calculators=()=>{
  KIND=pick('calckind','Compound interest');
  const inputs=KIND==='Compound interest'?input('principal','Starting amount')+input('contrib','Contribution')+choice('every','How often',[['0','None'],['26','Biweekly'],['12','Monthly'],['1','Yearly']])+input('rate','Yearly rate, %')+input('years','Years')+choice('n','Compounds',[['1','Yearly'],['4','Quarterly'],['12','Monthly'],['365','Daily']])+choice('cur','Currency',[['USD','USD'],['INR','INR']])
    :input('loan','Loan amount')+input('lrate','Yearly rate, %')+input('lyears','Years')+input('start','First payment','month')+choice('lcur','Currency',[['USD','USD'],['INR','INR']]);
  return `${seg('calckind',['Compound interest','Loan schedule'],'Compound interest','Calculator','tabs')}<div class="calc"><section class="panel inputs">${inputs}</section><section class="panel" id="result">${KIND==='Compound interest'?compound():loan()}</section></div>`;
};
document.addEventListener('input',e=>{if(e.target.closest('.inputs')){CALC[e.target.name]=e.target.value;$('#result').innerHTML=KIND==='Compound interest'?compound():loan()}});
