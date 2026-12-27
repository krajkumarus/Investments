/* Invented sample data and the figures worked out from it. */
const RATE=92.93, TODAY='2026-12-27', KEY='tracker-mockup-v3';
const PALETTE=['#06D6A0','#FFC145','#F78C6B','#118AB2','#EF476F','#9DB1B9'];
const MONTHS='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
let DB;

function seed(){
  const d={next:1000,portfolios:[],holdings:[],tx:[],dividends:[],goals:[],news:[],audit:[],suggestions:[]};
  d.portfolios=['US Growth','India Core','Dividend Income','Index Funds','Speculative'].map((name,i)=>({id:i+1,name,color:i}));
  // symbol, name, market, portfolio, value USD, day %, unrealized USD, quantity
  [['NVDA','NVIDIA','US',1,28400,3.42,11200,150],['MSFT','Microsoft','US',1,22010.2,.41,4600,46],['AAPL','Apple','US',1,14000,-.22,1900,54],['AMZN','Amazon','US',1,8000,.63,540,35],
   ['TCS','Tata Consultancy','India',2,14880.75,1.87,3100,400],['HDFCBANK','HDFC Bank','India',2,13000,-.92,2400,700],['INFY','Infosys','India',2,8500,-1.74,915,480],['ITC','ITC','India',2,5500,-.35,700,1150],
   ['SCHD','Schwab US Dividend','US',3,17615.4,1.15,1800,610],['O','Realty Income','US',3,9000,.2,420,155],['VYM','Vanguard High Dividend','US',3,7000,-.4,670,52],
   ['VOO','Vanguard S&P 500','US',4,19904.1,.7,3310,36],['NIFTYBEES','Nippon Nifty 50','India',4,9000,.3,900,3000],
   ['PLTR','Palantir','US',5,4510.1,-2.96,-1500,62],['IREDA','Indian Renewable','India',5,3000,3.8,249,1600]
  ].forEach(([sym,name,mkt,pf,value,day,gain,qty],i)=>{
    const fx=mkt==='India'?RATE:1, price=value*fx/qty, avg=(value-gain)*fx/qty, a=Math.round(qty*.6);
    d.holdings.push({sym,name,mkt,pf,price,day,position:i});
    const broker=mkt==='India'?'Zerodha':'Fidelity';
    d.tx.push({id:d.next++,type:'buy',sym,date:'2023-03-14',qty:a,price:avg*.9,fees:0,broker});
    d.tx.push({id:d.next++,type:'buy',sym,date:'2026-05-18',qty:qty-a,price:(avg*qty-avg*.9*a)/(qty-a),fees:0,broker});
  });
  // invented average yearly return of each stock over the last 5 years, %
  const past={NVDA:42,MSFT:18,AAPL:16,AMZN:12,TCS:11,HDFCBANK:9,INFY:10,ITC:13,SCHD:10.5,O:5,VYM:8,VOO:13,NIFTYBEES:12,PLTR:22,IREDA:30};
  d.holdings.forEach(h=>h.past=past[h.sym]);
  // closed lots, so realized gains have history
  [['AAPL',20,180,240.2,'2024-02-06','2026-03-11','Fidelity'],['MSFT',10,330,440,'2023-06-02','2025-08-19','Fidelity'],['INFY',300,1420,1617,'2025-10-07','2026-07-21','Zerodha']].forEach(([sym,qty,buy,sell,bd,sd,broker])=>{
    const id=d.next++;
    d.tx.push({id,type:'buy',sym,date:bd,qty,price:buy,fees:0,broker});
    d.tx.push({id:d.next++,type:'sell',sym,date:sd,qty,price:sell,fees:0,broker,lots:[[id,qty]]});
  });
  const months=[[120,48],[140,62],[310,155],[135,70],[180,66],[345,170],[150,88],[190,75],[365,180],[160,92],[210,90],[395,144]];
  [[2024,.5],[2025,.75],[2026,1]].forEach(([year,k])=>months.forEach(([r,c],m)=>{
    const date=`${year}-${String(m+1).padStart(2,'0')}-${m===11?'18':'22'}`;
    d.dividends.push({id:d.next++,sym:m%3===2?'SCHD':'VOO',date,amount:r*k,tax:0,action:'Reinvested',estimated:year===2026&&m===11});
    d.dividends.push({id:d.next++,sym:['O','ITC','MSFT'][m%3],date,amount:c*k,tax:0,action:'Cash',estimated:false});
  }));
  d.suggestions=[{id:1,sym:'O',date:'2023-01-13',amount:39.5},{id:2,sym:'SCHD',date:'2022-12-12',amount:118.2},{id:3,sym:'ITC',date:'2022-08-05',amount:41.3}];
  // the amounts above are in USD; Indian holdings keep theirs in rupees
  [...d.dividends,...d.suggestions].filter(x=>d.holdings.find(h=>h.sym===x.sym).mkt==='India').forEach(x=>x.amount*=RATE);
  // assigned: symbol and value in USD to set aside, turned into shares below
  // no investment amount is stored: it is the cost of the assigned shares
  [['Mortgage Backup','US','standard',15,'2024-01-08',[['VOO',10310]]],
   ['Retirement Income','US','standard',12,'2026-01-05',[['AAPL',14000],['MSFT',9900]]],
   ['Kids Education','US','standard',14,'2026-01-05',[['NVDA',18500]]],
   ['New Car','US','standard',1,'2025-01-06',[['SCHD',12480]]],
   ['Monthly Income','US','income',8,'2026-01-05',[['O',9000],['VYM',7000]]],
   ['Family Home','India','standard',0,'2023-04-03',[['HDFCBANK',6000],['NIFTYBEES',3060.58]]],
   ['Rupee Income','India','income',0,'2024-04-01',[['ITC',3300]]]
  ].forEach(([name,mkt,type,years,start,assigned])=>d.goals.push({id:d.next++,name,mkt,type,years,start,reinvest:name==='Monthly Income',
    shares:assigned.map(([sym,usd])=>{const h=d.holdings.find(h=>h.sym===sym);return {sym,qty:+(usd*(h.mkt==='India'?RATE:1)/h.price).toFixed(4)}})}));
  d.news=[['NVDA','pos','Sample: NVIDIA reports strong data centre demand','Sample Wire','2026-12-24'],['TCS','neu','Sample: Tata Consultancy sets date for quarterly results','Sample Daily','2026-12-23'],['INFY','neg','Sample: Infosys shares slip after a cautious outlook','Sample Daily','2026-12-23'],
    ['MSFT','pos','Sample: Microsoft wins a large cloud contract','Sample Wire','2026-12-22'],['HDFCBANK','neu','Sample: HDFC Bank names a new board member','Sample Daily','2026-12-21'],['PLTR','neg','Sample: Palantir faces questions over contract renewals','Sample Wire','2026-12-19'],['AAPL','pos','Sample: Apple holiday sales beat estimates','Sample Wire','2026-12-18'],['SCHD','neu','Sample: Schwab US Dividend announces index changes','Sample Wire','2026-12-15']]
    .map(([sym,mark,headline,source,date])=>({sym,mark,headline,source,date}));
  d.audit=[['2026-12-24 10:42','Holding','AAPL','Price saved for 24 December',true,''],['2026-12-20 18:05','Goal','','Changed Mortgage Backup target years from 12 to 15',true,''],['2026-12-18 09:00','Note','TCS','Check the dividend against the broker statement',false,'2027-01-02'],['2026-12-01 08:00','System','','Sample data loaded',true,'']]
    .map(([when,type,sym,text,auto,due])=>({id:d.next++,when,type,sym,text,auto,due,done:false}));
  return d;
}
function load(){try{DB=JSON.parse(localStorage.getItem(KEY))}catch(e){DB=null}if(!DB)DB=seed()}
function save(){try{localStorage.setItem(KEY,JSON.stringify(DB))}catch(e){}}
function log(type,sym,text){const t=new Date().toTimeString().slice(0,5);DB.audit.unshift({id:DB.next++,when:TODAY+' '+t,type,sym,text,auto:true,due:'',done:false})}

/* ---- figures. All totals are in USD; native amounts use the holding's market ---- */
const sum=(a,f=x=>x)=>a.reduce((s,x)=>s+f(x),0);
const holding=sym=>DB.holdings.find(h=>h.sym===sym);
const usd=(native,sym)=>holding(sym).mkt==='India'?native/RATE:native;
const pfName=id=>(DB.portfolios.find(p=>p.id===id)||{}).name;
const lotLeft=(buy,skip)=>buy.qty-sum(DB.tx.filter(t=>t.type==='sell'&&t.id!==skip),t=>sum(t.lots.filter(l=>l[0]===buy.id),l=>l[1]));
const lots=(sym,date=TODAY)=>DB.tx.filter(t=>t.type==='buy'&&t.sym===sym&&t.date<=date).map(t=>({...t,left:lotLeft(t)})).filter(t=>t.left>1e-6).sort((a,b)=>a.date.localeCompare(b.date));
const longTerm=(bought,sold)=>sold>(+bought.slice(0,4)+1)+bought.slice(4);
function sales(){return DB.tx.filter(t=>t.type==='sell').flatMap(s=>s.lots.map(([id,qty])=>{
  const b=DB.tx.find(t=>t.id===id), proceeds=usd(qty*s.price-(s.fees||0)*qty/s.qty,s.sym), cost=usd(qty*(b.price+(b.fees||0)/b.qty),s.sym);
  return {sym:s.sym,qty,bought:b.date,sold:s.date,proceeds,cost,gain:proceeds-cost,term:longTerm(b.date,s.date)?'Long':'Short'}}))}
const divNet=d=>usd(d.amount-d.tax,d.sym);
function figures(h){
  const open=lots(h.sym), qty=sum(open,l=>l.left), value=usd(qty*h.price,h.sym), cost=usd(sum(open,l=>l.left*(l.price+(l.fees||0)/l.qty)),h.sym);
  const realized=sum(sales().filter(s=>s.sym===h.sym),s=>s.gain)+sum(DB.dividends.filter(d=>d.sym===h.sym&&d.action==='Cash'),divNet);
  return {...h,qty,value,cost,unreal:value-cost,realized,dayUsd:value-value/(1+h.day/100)};
}
const allFigures=()=>DB.holdings.map(figures);
function totals(){
  const f=allFigures(), value=sum(f,h=>h.value), cost=sum(f,h=>h.cost), day=sum(f,h=>h.dayUsd);
  const sold=sum(sales(),s=>s.gain), divs=sum(DB.dividends.filter(d=>d.action==='Cash'),divNet);
  return {value,cost,day,dayPct:day/(value-day)*100,unreal:value-cost,sold,divs,realized:sold+divs};
}
const byPortfolio=()=>{const f=allFigures();return DB.portfolios.map(p=>{const h=f.filter(h=>h.pf===p.id);return {...p,value:sum(h,x=>x.value),day:sum(h,x=>x.dayUsd),unreal:sum(h,x=>x.unreal),count:h.length}})};

/* ---- goals: target path as defined in specs/goals.md ---- */
const DAYMS=864e5, at=s=>Date.parse(s+'T00:00:00Z'), iso=t=>new Date(t).toISOString().slice(0,10);
/* whole years passed, plus the share of the current year passed */
function yearsBetween(a,b){
  const plus=n=>{const d=new Date(a);d.setUTCFullYear(d.getUTCFullYear()+n);return +d};
  let n=new Date(b).getUTCFullYear()-new Date(a).getUTCFullYear();if(plus(n)>b)n--;
  return n+(b-plus(n))/(plus(n+1)-plus(n));
}
/* the invested amount grown from the start date: simple for the first year, then compound */
function pathAt(g,t){
  if(t<at(g.start))return 0;
  const y=yearsBetween(at(g.start),t), r=g.rate/100;
  return g.amount*(y<=1?1+r*y:Math.pow(1+r,y));
}
const endOf=g=>(+g.start.slice(0,4)+g.years)+g.start.slice(4);
/* yearly rate: each stock's past return, weighted by its value in the goal. Stocks without history are left out; never below 0 */
function goalRate(parts){
  const known=parts.filter(p=>p.past!=null), total=sum(known,p=>p.value);
  return total?Math.round(Math.max(0,sum(known,p=>p.value*p.past)/total)*10)/10:0;
}
function goalFig(g){
  const f=allFigures(), parts=g.shares.map(s=>{const h=f.find(h=>h.sym===s.sym);return {sym:s.sym,qty:s.qty,past:h.past,value:usd(s.qty*h.price,s.sym),cost:h.qty?h.cost*s.qty/h.qty:0}});
  const value=sum(parts,p=>p.value), cost=sum(parts,p=>p.cost), out={...g,parts,value,cost,amount:cost,gain:value-cost,rate:goalRate(parts)};
  if(g.mkt==='India')return out;
  const target=pathAt(out,at(endOf(g))), path=TODAY>endOf(g)?target:pathAt(out,at(TODAY));
  const status=!cost?'Not started':value>=target?'Complete':value>=path?'On track':'Behind';
  return {...out,target,path,status};
}
const goals=()=>DB.goals.map(goalFig);

/* ---- past prices: through every recorded trade to today's price, invented in between ---- */
function priceOn(h,t){
  const own=DB.tx.filter(x=>x.sym===h.sym).map(x=>[at(x.date),x.price]).sort((a,b)=>a[0]-b[0]);
  const anchors=[[Math.min(at('2023-01-02'),own[0]?.[0]??Infinity),own[0]?.[1]??h.price*.9],...own,[at(TODAY),h.price]];
  const found=anchors.findIndex(a=>a[0]>=t), k=found<0?anchors.length-1:Math.max(1,found);
  const [a,p]=anchors[k-1],[b,q]=anchors[k],s=b>a?Math.max(0,Math.min(1,(t-a)/(b-a))):1;
  return p+(q-p)*s+h.price*.05*Math.sin(s*9+h.sym.length)*Math.sin(s*Math.PI);
}
const heldOn=(sym,date)=>sum(DB.tx.filter(t=>t.sym===sym&&t.date<=date),t=>t.type==='buy'?t.qty:-t.qty);

/* ---- value and cost history, invented but ending on today's real totals ---- */
function history(){
  const {value,cost,day}=totals(), start=at('2020-01-06'), end=at(TODAY), n=Math.round((end-start)/DAYMS), out=[];
  for(let i=0;i<=n;i++){
    const p=i/n, c=cost*(.22+.78*Math.floor(i/30)/Math.floor(n/30));
    const wave=-.24*Math.exp(-(((p-.05)/.035)**2))-.17*Math.exp(-(((p-.39)/.06)**2))+.035*Math.sin(i/23)+.018*Math.sin(i/6.5);
    const ratio=.02+p*((value-cost)/cost-.02)+wave*Math.min(1,(1-p)*9);
    out.push({date:iso(start+i*DAYMS),cost:c,value:c*(1+ratio)});
  }
  out[n]={date:TODAY,value,cost};
  out[n-1]={date:iso(end-DAYMS),value:value-day,cost};
  return out;
}
