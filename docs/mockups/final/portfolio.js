/* Portfolio page: table, board, transactions, forms, and the holding page. */
const pfOptions=()=>DB.portfolios.map(p=>[p.id,p.name]);
const symOptions=()=>DB.holdings.map(h=>[h.sym,`${h.sym}, ${h.name}`]);
const native=(n,sym)=>(holding(sym).mkt==='India'?'₹':'$')+n.toLocaleString(holding(sym).mkt==='India'?'en-IN':'en-US',{minimumFractionDigits:2,maximumFractionDigits:2});

/* movable columns: [title, cell, sortValue, isNumber, key, total] */
const HOLDING_COLS={
  qty:['Quantity',h=>qtyFmt(h.qty),h=>h.qty,1,'qty'],
  price:['Price',h=>money(usd(h.price,h.sym),2,h.mkt),h=>usd(h.price,h.sym),1,'price'],
  cost:['Cost',h=>money(h.cost,0,h.mkt),h=>h.cost,1,'cost',l=>money(sum(l,h=>h.cost),0)],
  value:['Value',h=>money(h.value,0,h.mkt),h=>h.value,1,'value',l=>money(sum(l,h=>h.value),0)],
  day:['Day',h=>`${colored(h.dayUsd,0,h.mkt)}<small>${pct(h.day)}</small>`,h=>h.day,1,'day',l=>colored(sum(l,h=>h.dayUsd),0)],
  unreal:['Unrealized',h=>`${colored(h.unreal,0,h.mkt)}<small>${pct(h.unreal/h.cost*100)}</small>`,h=>h.unreal,1,'unreal',l=>colored(sum(l,h=>h.unreal),0)],
  realized:['Realized',h=>colored(h.realized,0,h.mkt),h=>h.realized,1,'realized',l=>colored(sum(l,h=>h.realized),0)]
};
const columnOrder=()=>DB.cols||Object.keys(HOLDING_COLS);
/* move column `key` to where column `target` is */
function moveColumn(key,target){
  const before=columnOrder(), order=before.filter(k=>k!==key);
  if(key===target||!HOLDING_COLS[key]||!HOLDING_COLS[target])return;
  order.splice(before.indexOf(target),0,key);
  /* sorting is stored by position (0 is Holding), so keep it on the same column */
  DB.portfolios.forEach(p=>{const s=S['sh'+p.id];if(s&&s.i)s.i=order.indexOf(before[s.i-1])+1});
  DB.cols=order;save();draw();
}
document.addEventListener('dragstart',e=>{const t=e.target.closest?.('[data-column]');if(t)e.dataTransfer.setData('text/column',t.dataset.column)});
document.addEventListener('dragover',e=>{if(e.target.closest?.('[data-column]')&&e.dataTransfer.types.includes('text/column'))e.preventDefault()});
document.addEventListener('drop',e=>{const t=e.target.closest?.('[data-column]');if(!t)return;e.preventDefault();moveColumn(e.dataTransfer.getData('text/column'),t.dataset.column)});
document.addEventListener('keydown',e=>{
  const t=e.target.closest?.('[data-column]'), step={ArrowLeft:-1,ArrowRight:1}[e.key];if(!t||!e.altKey||!step)return;
  e.preventDefault();
  const key=t.dataset.column, table=t.closest('.scroll').id, next=columnOrder()[columnOrder().indexOf(key)+step];
  if(next){moveColumn(key,next);$(`#${table} [data-column="${key}"] button`)?.focus()}
});

function holdingsTable(){
  const sold=pick('sold','Held'), f=allFigures().filter(h=>sold==='All'||h.qty>1e-6);
  const movable=columnOrder().map(k=>HOLDING_COLS[k]);
  const cols=[['Holding',h=>`${hlink(h.sym)}<small>${esc(h.name)}</small>`,h=>h.sym+' '+h.name],...movable,
    ['',h=>`<button class="link" data-act="editHolding" data-id="${h.sym}">Edit</button><button class="link" data-act="delHolding" data-id="${h.sym}">Delete</button>`]];
  const foot=list=>`<tr class="sum"><td>Total (${list.length})</td>${movable.map(c=>`<td class="r">${c[5]?c[5](list):''}</td>`).join('')}<td></td></tr>`;
  const reset=DB.cols?'<button class="link" data-act="resetColumns">Reset columns</button>':'';
  return `<div class="bar">${seg('sold',['Held','All'],'Held','Include sold holdings')}<span class="q">Click a heading to sort. Drag it, or press Alt with an arrow key, to move the column. ${reset}</span></div>`+DB.portfolios.map(p=>`<section class="panel"><div class="bar"><h2><span class="key" style="background:${PALETTE[Math.min(p.color,5)]}"></span>${esc(p.name)}</h2><span><button class="link" data-act="editPortfolio" data-id="${p.id}">Rename</button><button class="link" data-act="delPortfolio" data-id="${p.id}">Delete</button></span></div>${table('h'+p.id,cols,f.filter(h=>h.pf===p.id),{foot,empty:'No holdings here.'})}</section>`).join('');
}
function board(){
  const f=allFigures().sort((a,b)=>a.position-b.position);
  return `<p class="q" style="margin-bottom:8px">Drag a card to another portfolio, or use "Move to" on the card.</p><div class="board">${DB.portfolios.map(p=>{const list=f.filter(h=>h.pf===p.id);return `<div class="column" data-pf="${p.id}"><b>${esc(p.name)}</b><div class="num">${money(sum(list,h=>h.value),0)}</div><div class="q">${list.length} holdings</div>${list.map(h=>`<div class="card" draggable="true" data-sym="${h.sym}"><div class="line">${hlink(h.sym)}<span class="num ${cls(h.day)}">${pct(h.day)}</span></div><div class="q">${esc(h.name)}</div><div class="num">${money(h.value,0,h.mkt)}</div><select data-move="${h.sym}" aria-label="Move ${h.sym} to">${pfOptions().map(([id,n])=>`<option value="${id}" ${id===h.pf?'selected':''}>${id===h.pf?'Move to…':esc(n)}</option>`).join('')}</select></div>`).join('')}</div>`}).join('')}</div>`;
}
function move(sym,pf,before){
  const h=holding(sym), from=pfName(h.pf);
  const order=DB.holdings.filter(x=>x!==h).sort((a,b)=>a.position-b.position), i=before?order.findIndex(x=>x.sym===before):-1;
  order.splice(i<0?order.length:i,0,h);order.forEach((x,k)=>x.position=k);
  h.pf=+pf;
  if(from!==pfName(h.pf)){log('Portfolio',sym,`Moved from ${from} to ${pfName(h.pf)}`);say(`${sym} moved to ${pfName(h.pf)}`)}
  save();draw();
}
document.addEventListener('dragstart',e=>{const c=e.target.closest?.('.card');if(c)e.dataTransfer.setData('text/plain',c.dataset.sym)});
document.addEventListener('dragover',e=>{const c=e.target.closest?.('.column');if(c){e.preventDefault();c.classList.add('over')}});
document.addEventListener('dragleave',e=>{const c=e.target.closest?.('.column');if(c&&!c.contains(e.relatedTarget))c.classList.remove('over')});
document.addEventListener('drop',e=>{const c=e.target.closest?.('.column');if(!c)return;e.preventDefault();const sym=e.dataTransfer.getData('text/plain');if(holding(sym))move(sym,c.dataset.pf,e.target.closest('.card')?.dataset.sym)});
document.addEventListener('change',e=>{const s=e.target.dataset.move;if(s)move(s,e.target.value)});

function txTable(sym){
  const broker=pick('broker',''), list=DB.tx.filter(t=>sym?t.sym===sym:!broker||t.broker===broker).sort((a,b)=>b.date.localeCompare(a.date));
  return table(sym?'htx':'tx',[['Date',t=>niceDate(t.date),t=>t.date],['Type',t=>t.type==='buy'?'Buy':'Sell',t=>t.type],['Holding',t=>hlink(t.sym),t=>t.sym],['Quantity',t=>qtyFmt(t.qty),t=>t.qty,1],['Price',t=>native(t.price,t.sym),t=>t.price,1],['Fees',t=>native(t.fees||0,t.sym),t=>t.fees||0,1],['Amount',t=>native(t.qty*t.price,t.sym),t=>usd(t.qty*t.price,t.sym),1],['Broker',t=>esc(t.broker||'–'),t=>t.broker||''],
    ['',t=>`<button class="link" data-act="editTx" data-id="${t.id}">Edit</button><button class="link" data-act="delTx" data-id="${t.id}">Delete</button>`]],list);
}
const brokers=()=>[...new Set(DB.tx.map(t=>t.broker).filter(Boolean))];

PAGES.Portfolio=()=>{
  const view=pick('pview','Table');
  return `<div class="bar">${seg('pview',['Table','Board','Transactions'],'Table','Portfolio view','tabs')}<div class="group"><button class="btn main" data-act="buy">Record buy</button><button class="btn" data-act="sell">Record sell</button><button class="btn" data-act="importCsv">Import</button><button class="btn" data-act="addHolding">Add holding</button><button class="btn" data-act="addPortfolio">Add portfolio</button></div></div>`+
  (view==='Table'?holdingsTable():view==='Board'?board():`<section class="panel"><div class="bar"><h2>Transactions</h2>${select('broker',[['','All'],...brokers().map(b=>[b,b])],'','Broker')}</div>${txTable()}</section>`);
};

/* ---- holding page ---- */
function priceChart(h){
  const own=DB.tx.filter(t=>t.sym===h.sym), start=at(own.reduce((d,t)=>t.date<d?t.date:d,'2025-01-01')), end=at(TODAY);
  const times=[...new Set([...Array(121).keys()].map(i=>start+(end-start)*i/120).concat(own.map(t=>at(t.date))))].sort((a,b)=>a-b);
  const all=times.map(t=>priceOn(h,t)), marks=own.map(t=>t.price), lo=Math.min(...all,...marks)*.95, hi=Math.max(...all,...marks)*1.05;
  const X=t=>(t-start)/(end-start)*1000, Y=v=>220-(v-lo)/(hi-lo)*220;
  return `<svg viewBox="-4 -10 1008 250" role="img" aria-label="${h.sym} price with buys and sales"><path d="${all.map((v,i)=>(i?'L':'M')+X(times[i])+' '+Y(v)).join('')}" fill="none" stroke="#118AB2" stroke-width="2.5"/>${own.map(t=>`<circle cx="${X(at(t.date))}" cy="${Y(t.price)}" r="7" fill="${t.type==='buy'?'#06D6A0':'#EF476F'}" stroke="#073B4C" stroke-width="2" data-tip="${t.type==='buy'?'Bought':'Sold'} ${qtyFmt(t.qty)} at ${native(t.price,h.sym)}&#10;${niceDate(t.date)}"/>`).join('')}<path d="M0 220H1000" stroke="#E1E9EB"/><text x="0" y="238">${new Date(start).getUTCFullYear()}</text><text x="1000" y="238" text-anchor="end">Today</text></svg>`;
}
PAGES.holding=sym=>{
  if(!holding(sym))return '<section class="panel">That holding no longer exists. <a href="#Portfolio">Back to Portfolio</a></section>';
  const h=figures(holding(sym)), inGoals=goals().filter(g=>g.shares.some(s=>s.sym===sym)), news=DB.news.filter(n=>n.sym===sym);
  return `<p><a href="#Portfolio">Back to Portfolio</a></p><section class="panel strip"><div><div class="q">${esc(h.name)}, ${h.sym}, ${h.mkt}, ${esc(pfName(h.pf))}</div><div class="lead">${money(h.value,2,h.mkt)}</div><div class="${cls(h.day)}">${pct(h.day)} on the day</div></div><div>Quantity<b>${qtyFmt(h.qty)}</b></div><div>Unrealized<b class="${cls(h.unreal)}">${signed(h.unreal,0,h.mkt)}</b></div><div>Realized<b class="${cls(h.realized)}">${signed(h.realized,0,h.mkt)}</b></div><div class="group"><button class="btn main" data-act="buy" data-id="${sym}">Record buy</button><button class="btn" data-act="sell" data-id="${sym}">Record sell</button></div></section>
  <section class="panel"><h2>Price, with your buys (green) and sales (pink)</h2>${priceChart(holding(sym))}</section>
  <div class="cols"><section class="panel"><h2>Open lots</h2>${table('lots',[['Bought',l=>niceDate(l.date),l=>l.date],['Left',l=>qtyFmt(l.left),l=>l.left,1],['Price',l=>native(l.price,sym),l=>l.price,1],['Term',l=>longTerm(l.date,TODAY)?'Long':'Short',l=>longTerm(l.date,TODAY)?'Long':'Short']],lots(sym),{empty:'No open lots.'})}</section>
  <section class="panel"><h2>Goals</h2>${inGoals.length?`<ul class="rows">${inGoals.map(g=>`<li>${goalLink(g)}<span class="num">${qtyFmt(g.shares.find(s=>s.sym===sym).qty)} shares</span></li>`).join('')}</ul>`:'<p class="q">Not assigned to a goal.</p>'}<h2 style="margin-top:24px">News</h2>${news.length?newsList(news):`<p class="q">No recent news found for ${sym}.</p>`}</section></div>
  <section class="panel"><h2>Transactions</h2>${txTable(sym)}</section>
  <section class="panel"><h2>Dividends</h2>${dividendTable(sym)}</section>`;
};

/* ---- forms ---- */
function buyForm(sym,old){
  const h=holding(old?.sym||sym||DB.holdings[0].sym);
  form(old?'Edit '+(old.type==='buy'?'buy':'sell'):'Record buy',[['sym','Holding','select',h.sym,old?[[h.sym,h.sym]]:symOptions()],['date','Date','date',old?.date||TODAY],['qty','Quantity','number',old?.qty??''],['price','Price per share, in the holding\'s currency','number',old?+old.price.toFixed(4):''],['fees','Fees','number',old?.fees||0],['broker','Broker','text',old?.broker||'']],v=>{
    const qty=+v.qty, price=+v.price;
    if(!v.date||v.date>TODAY)return 'Choose a date up to today.';
    if(!(qty>0)||!(price>0))return 'Enter a quantity and a price above zero.';
    if(old){
      const used=old.type==='buy'?old.qty-lotLeft(old):0;
      if(old.type==='buy'&&qty<used-1e-6)return `${qtyFmt(used)} of these shares were sold, so the quantity can't be lower.`;
      if(old.type==='sell'&&Math.abs(qty-old.qty)>1e-6)return 'To change the quantity, delete this sale and record it again.';
      const before={...old};Object.assign(old,{date:v.date,qty,price,fees:+v.fees,broker:v.broker.trim()});
      const short=shortfall(old.sym);if(short){Object.assign(old,before);return short}
    }else DB.tx.push({id:DB.next++,type:'buy',sym:v.sym,date:v.date,qty,price,fees:+v.fees,broker:v.broker.trim()});
    log('Holding',v.sym,`${old?'Edited a transaction':'Bought'}: ${qtyFmt(qty)} at ${native(price,v.sym)}`);say(old?'Transaction saved':'Buy saved');
  },{button:old?'Save changes':'Save buy'});
}
/* goals can't hold more shares than are owned */
function shortfall(sym){
  const owned=sum(lots(sym),l=>l.left), assigned=sum(DB.goals.flatMap(g=>g.shares).filter(s=>s.sym===sym),s=>s.qty);
  return assigned>owned+1e-3?`Goals have ${qtyFmt(assigned)} ${sym} shares assigned, but only ${qtyFmt(owned)} would be owned. Remove some from a goal first.`:'';
}
function sellForm(sym){
  form('Record sell',[['sym','Holding','select',sym||DB.holdings[0].sym,symOptions()],['date','Date','date',TODAY],['qty','Quantity to sell','number'],['price','Price per share, in the holding\'s currency','number'],['fees','Fees','number',0],['broker','Broker']],(v,el)=>{
    const qty=+v.qty, chosen=[...el.querySelectorAll('[data-lot]')].map(i=>[+i.dataset.lot,+i.value]).filter(l=>l[1]>0);
    if(!(qty>0)||!(+v.price>0))return 'Enter a quantity and a price above zero.';
    if(!v.date||v.date>TODAY)return 'Choose a date up to today.';
    if(Math.abs(sum(chosen,l=>l[1])-qty)>1e-6)return `The lots chosen add up to ${qtyFmt(sum(chosen,l=>l[1]))}, not ${qtyFmt(qty)}.`;
    if(chosen.some(([id,n])=>n>lotLeft(DB.tx.find(t=>t.id===id))+1e-6))return 'A lot can\'t give more shares than it has left.';
    const tx={id:DB.next++,type:'sell',sym:v.sym,date:v.date,qty,price:+v.price,fees:+v.fees,broker:v.broker.trim(),lots:chosen};
    DB.tx.push(tx);
    const short=shortfall(v.sym);if(short){DB.tx.pop();return short}
    log('Holding',v.sym,`Sold ${qtyFmt(qty)} at ${native(+v.price,v.sym)}`);say('Sale saved');
  },{button:'Save sale',extra:'<div id="lotpick" style="margin-bottom:16px"></div>'});
  const el=$('#dialog form'), box=$('#lotpick');
  const fill=()=>{let left=+el.qty.value||0;box.innerHTML='<b>Shares from each lot</b> <span class="q">Oldest first to start with.</span>'+lots(el.sym.value,el.date.value).map(l=>{const n=Math.min(left,l.left);left-=n;const g=(+el.price.value-l.price)*n;return `<label>${niceDate(l.date)}: ${qtyFmt(l.left)} left at ${native(l.price,l.sym)}, ${longTerm(l.date,el.date.value)?'long':'short'} term${n&&el.price.value?`, gain ${g<0?'−':'+'}${native(Math.abs(g),l.sym)}`:''}<input type="number" step="any" min="0" data-lot="${l.id}" value="${+n.toFixed(6)}"></label>`}).join('')};
  ['sym','date','qty','price'].forEach(n=>el[n].addEventListener('change',fill));fill();
}
const CSV='date,type,symbol,market,quantity,price,fees,broker\n2026-12-01,BUY,AAPL,US,2,255.10,0,Fidelity\n2026-12-02,BUY,TCS,India,5,3450,20,Zerodha';
function importForm(){
  let rows=[];
  form('Import transactions',[['file','CSV file','file']],()=>{
    if(!rows.length)return 'Choose a CSV file, or use the example.';
    if(rows.some(r=>r.error))return 'Fix the rows marked below. Nothing has been saved.';
    rows.forEach(r=>DB.tx.push({id:DB.next++,type:'buy',sym:r.symbol,date:r.date,qty:+r.quantity,price:+r.price,fees:+r.fees||0,broker:r.broker||''}));
    log('System','',`Imported ${rows.length} buys from CSV`);say(`${rows.length} buys imported`);
  },{button:'Import rows',extra:`<p class="q" style="margin-bottom:12px">This mockup imports buys of holdings you already have. Columns: ${CSV.split('\n')[0]}. <button type="button" class="link" id="example">Use the example</button> <a href="data:text/csv,${encodeURIComponent(CSV)}" download="template.csv">Download template</a></p><div id="preview" style="margin-bottom:16px"></div>`});
  const preview=text=>{
    const [head,...lines]=text.trim().split(/\r?\n/), names=head.split(',').map(s=>s.trim().toLowerCase());
    rows=lines.filter(Boolean).map(line=>{const r=Object.fromEntries(line.split(',').map((v,i)=>[names[i],v.trim()]));r.symbol=(r.symbol||'').toUpperCase();
      r.error=!/^\d{4}-\d\d-\d\d$/.test(r.date)||r.date>TODAY?'Bad date':(r.type||'').toUpperCase()!=='BUY'?'Only BUY here':!holding(r.symbol)?'Unknown symbol':!(+r.quantity>0&&+r.price>0)?'Bad quantity or price':'';return r});
    $('#preview').innerHTML=`<table><tr><th>Date</th><th>Symbol</th><th>Quantity</th><th>Price</th><th>Check</th></tr>${rows.map(r=>`<tr><td>${esc(r.date)}</td><td>${esc(r.symbol)}</td><td>${esc(r.quantity)}</td><td>${esc(r.price)}</td><td class="${r.error?'loss':'gain'}">${r.error||'✓ OK'}</td></tr>`).join('')}</table>`;
  };
  $('#dialog [name=file]').onchange=async e=>{const f=e.target.files[0];if(f)preview(await f.text())};
  $('#example').onclick=()=>preview(CSV);
}
function portfolioForm(p){
  form(p?'Rename portfolio':'Add portfolio',[['name','Name','text',p?.name||'']],v=>{
    const name=v.name.trim();if(!name)return 'Enter a name.';
    if(DB.portfolios.some(x=>x!==p&&x.name.toLowerCase()===name.toLowerCase()))return 'You already have a portfolio with that name.';
    if(p){log('Portfolio','',`Renamed ${p.name} to ${name}`);p.name=name}else{DB.portfolios.push({id:DB.next++,name,color:Math.min(DB.portfolios.length,5)});log('Portfolio','',`Added ${name}`)}
    say('Portfolio saved');
  });
}
/* stands in for the app's symbol lookup: a few invented names and prices */
const QUOTES={
  US:{GOOG:['Alphabet',312.4],META:['Meta Platforms',658.2],TSLA:['Tesla',455.1],AMD:['AMD',214.8],NFLX:['Netflix',94.3],JPM:['JPMorgan Chase',322.6],KO:['Coca-Cola',70.1],QQQ:['Invesco QQQ Trust',622.5],VTI:['Vanguard Total Stock Market ETF',338.9]},
  India:{RELIANCE:['Reliance Industries',1562.3],WIPRO:['Wipro',266.4],SBIN:['State Bank of India',968.7],ICICIBANK:['ICICI Bank',1354.2],HINDUNILVR:['Hindustan Unilever',2288.5]}
};
function lookupOnSymbol(){
  const el=$('#dialog form');
  el.sym.insertAdjacentHTML('afterend','<span class="q" id="found" role="status">Try GOOG or, for India, WIPRO.</span>');
  let filled={name:'',price:''};
  const look=()=>{
    const sym=el.sym.value.trim().toUpperCase(), q=QUOTES[el.mkt.value][sym];
    /* clear what an earlier lookup filled in, but keep anything typed */
    for(const k in filled)if(el[k].value===filled[k])el[k].value='';
    filled={name:q?q[0]:'',price:q?q[1].toFixed(2):''};
    if(q)for(const k in filled)el[k].value=filled[k];
    $('#found').textContent=!sym?'':q?'Name and latest price filled in.':`No price found for ${sym}. Enter the name and price.`;
  };
  el.sym.addEventListener('change',look);el.mkt.addEventListener('change',look);
}
function holdingForm(h){
  form(h?'Edit '+h.sym:'Add holding',[...(h?[]:[['sym','Symbol'],['mkt','Market','select','US',[['US','US'],['India','India']]]]),['name','Name','text',h?.name||''],['pf','Portfolio','select',h?.pf||DB.portfolios[0].id,pfOptions()],...(h?[]:[['qty','Quantity','number'],['date','Date of purchase','date',TODAY],['paid','Price paid per share, in the holding\'s currency','number']]),['price','Latest price, in the holding\'s currency','number',h?+h.price.toFixed(2):'']],v=>{
    if(!v.name.trim()||!(+v.price>0))return 'Enter a name and a price above zero.';
    if(!h&&(!(+v.qty>0)||!(+v.paid>0)))return 'Enter a quantity and a price paid above zero.';
    if(!h&&(!v.date||v.date>TODAY))return 'Choose a purchase date up to today.';
    if(h){Object.assign(h,{name:v.name.trim(),pf:+v.pf,price:+v.price});log('Holding',h.sym,'Edited holding')}
    else{const sym=v.sym.trim().toUpperCase();if(!/^[A-Z0-9.&-]+$/.test(sym))return 'Enter a symbol using letters and numbers.';if(holding(sym))return 'You already have that holding.';
      DB.holdings.push({sym,name:v.name.trim(),mkt:v.mkt,pf:+v.pf,price:+v.price,day:0,position:DB.holdings.length});
      DB.tx.push({id:DB.next++,type:'buy',sym,date:v.date,qty:+v.qty,price:+v.paid,fees:0,broker:''});
      log('Holding',sym,`Added holding: ${qtyFmt(+v.qty)} at ${native(+v.paid,sym)}`)}
    say('Holding saved');
  });
  if(!h)lookupOnSymbol();
}
Object.assign(ACT,{
  resetColumns(){DB.portfolios.forEach(p=>delete S['sh'+p.id]);delete DB.cols;save();draw()},
  buy:id=>buyForm(id), sell:id=>sellForm(id), importCsv:importForm,
  addPortfolio:()=>portfolioForm(), editPortfolio:id=>portfolioForm(DB.portfolios.find(p=>p.id===+id)),
  delPortfolio(id){
    const p=DB.portfolios.find(p=>p.id===+id), n=DB.holdings.filter(h=>h.pf===p.id).length, others=pfOptions().filter(o=>o[0]!==p.id);
    if(!others.length)return say('The last portfolio can\'t be deleted.');
    form('Delete '+esc(p.name),[['to',`Move its ${n} holdings to`,'select',others[0][0],others]],v=>{DB.holdings.forEach(h=>{if(h.pf===p.id)h.pf=+v.to});DB.portfolios=DB.portfolios.filter(x=>x!==p);log('Portfolio','',`Deleted ${p.name}`);say('Portfolio deleted')},{button:'Delete',danger:true});
  },
  addHolding:()=>holdingForm(), editHolding:id=>holdingForm(holding(id)),
  delHolding(id){
    const n=DB.tx.filter(t=>t.sym===id).length, d=DB.dividends.filter(x=>x.sym===id).length;
    confirmDelete('Delete '+id,`This also deletes ${n} transactions, ${d} dividends, its news and its goal assignments. Audit entries stay.`,()=>{
      DB.holdings=DB.holdings.filter(h=>h.sym!==id);DB.tx=DB.tx.filter(t=>t.sym!==id);DB.dividends=DB.dividends.filter(x=>x.sym!==id);DB.news=DB.news.filter(x=>x.sym!==id);DB.suggestions=DB.suggestions.filter(x=>x.sym!==id);
      DB.goals.forEach(g=>g.shares=g.shares.filter(s=>s.sym!==id));log('Holding',id,'Deleted holding')});
  },
  editTx:id=>{const t=DB.tx.find(t=>t.id===+id);buyForm(t.sym,t)},
  delTx(id){
    const t=DB.tx.find(t=>t.id===+id);
    confirmDelete('Delete this '+t.type,`${qtyFmt(t.qty)} ${t.sym} on ${niceDate(t.date)}.${t.type==='sell'?' Its shares return to their lots.':''}`,()=>{
      if(t.type==='buy'&&lotLeft(t)<t.qty-1e-6)return 'Some of these shares were sold. Delete that sale first.';
      const all=DB.tx;DB.tx=all.filter(x=>x!==t);const short=shortfall(t.sym);if(short){DB.tx=all;return short}
      log('Holding',t.sym,`Deleted a ${t.type} of ${qtyFmt(t.qty)}`)});
  }
});
