'use strict';
/* Touch interface. The engine keeps running on its original (hidden) markup in #game.
   This file reads that markup several times per second, draws it as cards and forwards
   taps to the original buttons, so rules, prices and saves stay untouched. */
(function(){
const $1=(s,p=document)=>p.querySelector(s),$a=(s,p=document)=>[...p.querySelectorAll(s)],byId=i=>document.getElementById(i);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const prefs=Object.assign({calm:false,buzz:true},(()=>{try{return JSON.parse(localStorage.getItem('skin'))||{}}catch(e){return{}}})());
const savePrefs=()=>{localStorage.setItem('skin',JSON.stringify(prefs));document.body.classList.toggle('calm',prefs.calm)};
const fmt=(n,d)=>Game.settings.format(n,d||0);
const num=n=>Math.abs(n)<10&&Math.abs(n%1)>.04?fmt(n,1):fmt(Math.floor(n));
const time=s=>s<60?Math.ceil(s)+'s':s<3600?Math.ceil(s/60)+'m':s<172800?(s/3600).toFixed(1)+'h':s<31536000?Math.round(s/86400)+'d':'1y+';
const buzz=n=>{if(prefs.buzz)try{navigator.vibrate&&navigator.vibrate(n)}catch(e){}};
const has=(a,x)=>a.indexOf(x)>-1,V=n=>+window[n]||0,res=r=>r==='antimatter'?antimatter:r==='darkMatter'?Game.stargaze.entries.darkMatter.count:getResource(r);

const VERSION='1.0.0';
const RES={metal:['Metal','#9db2be'],gem:['Gems','#5fcdea'],wood:['Wood','#d59a5a'],charcoal:['Charcoal','#ff9b51'],oil:['Oil','#9a8bd3'],silicon:['Silicon','#6aa9d6'],
energy:['Energy','#ffc861'],plasma:['Plasma','#c98bf2'],uranium:['Uranium','#7cc761'],lava:['Lava','#ff7a45'],rocketFuel:['Rocket Fuel','#f58a6c'],
lunarite:['Lunarite','#c9bdf2'],methane:['Methane','#4db6a5'],titanium:['Titanium','#aebcdc'],gold:['Gold','#ffcf57'],silver:['Silver','#d3dde3'],
hydrogen:['Hydrogen','#9fd2ff'],helium:['Helium','#f2c14e'],ice:['Ice','#b8e6f7'],meteorite:['Meteorite','#c08a96'],science:['Science','#8fb7ff']};
const GROUPS=[['Earth',['metal','gem','wood','charcoal','oil','silicon']],['Power',['energy','plasma','uranium','lava','rocketFuel']],['Inner planets',['lunarite','methane','titanium','gold','silver']],['Outer planets',['hydrogen','helium','ice','meteorite']]];
const NAMES={gems:'gem','rocket fuel':'rocketFuel','dark matter':'darkMatter'};
const artOf=n=>{const k=n.trim().toLowerCase();return NAMES[k]||(ICON[k]?k:null)};

/* ---------- Reading the original markup ---------- */
let ids=0;const EL={};const idOf=el=>{if(!el._sk){el._sk='e'+(++ids);EL[el._sk]=el}return el._sk};
const off=el=>el.classList.contains('hidden')||el.style.display==='none';
const shown=(el,root)=>{for(let e=el;e&&e!==root;e=e.parentElement)if(off(e))return false;return true};
function parse(root){
 const segs=[];let s=null,line=[];
 const need=()=>s||(segs.push(s=blank()),s),blank=()=>({level:0,title:'',count:'',countId:'',lines:[],costs:[],btns:[],prog:null});
 const add=(v)=>{const l=line[line.length-1];if(typeof v==='string'&&typeof l==='string')line[line.length-1]=l+v;else line.push(v)};
 const flush=()=>{const t=line;line=[];const txt=t.map(x=>typeof x==='string'?x:x.v).join('').replace(/\s+/g,' ').trim();if(!txt)return;const q=need(),cost=[];
  t.forEach((x,i)=>{if(typeof x==='string')return;const m=/^\s*([A-Za-z][A-Za-z ]*?)(?=\s*(?:[,.)]|$| and | for | to | in total))/.exec(typeof t[i+1]==='string'?t[i+1]:'');if(m)cost.push({v:x.v,name:m[1].trim(),red:x.red,raw:x.id&&typeof window[x.id]==='number'?window[x.id]:null})});
  if(/^cost/i.test(txt)&&!cost.length){const m=/([\d.,]+\w?)\s+(Dark Matter)/.exec(txt);if(m)cost.push({v:m[1],name:m[2],red:Game.stargaze.entries.darkMatter.count<parseFloat(m[1]),raw:null})}
  const far=/^(Distance: [\d.]+) \(([^ ]+) Antimatter\)$/.exec(txt);
  if(far){q.costs.push({v:far[2],name:'Antimatter',red:t.some(x=>x.red)||antimatter<parseFloat(far[1].slice(10))*1e4,raw:null});q.lines.push(far[1]+' light years');return}
  if(cost.length&&/^(costs?\b|the next segment costs|he requ|the overlord wishes)/i.test(txt)){q.costs.push(...cost);return}
  if(cost.length&&/require/i.test(txt))q.costs.push(...cost);
  q.lines.push(txt)};
 const walk=n=>{
  if(n.nodeType===3){add(n.data);return}if(n.nodeType!==1||off(n))return;
  const T=n.tagName;
  if(n.classList.contains('modal')||n.classList.contains('table-responsive')||T==='SCRIPT'||T==='INPUT'||T==='TEXTAREA'||T==='SELECT'||T==='LABEL')return;
  if(T==='H2'||T==='H3'){flush();const t=n.textContent.replace(/\s+/g,' ').trim(),i=t.indexOf(':');segs.push(s=blank());s.level=+T[1];s.title=i<0?t:t.slice(0,i).trim();s.count=i<0?'':t.slice(i+1).trim();const c=$1('span[id]',n);s.countId=c?c.id:'';return}
  if(T==='BUTTON'||n.classList.contains('btn')){const oc=n.getAttribute('onclick'),dt=n.dataset.target;if(oc||dt){flush();need().btns.push({id:idOf(n),label:n.textContent.replace(/\s+/g,' ').trim(),on:oc||'',target:dt||'',dis:n.classList.contains('disabled')})}return}
  if(n.classList.contains('progress')){flush();need().prog=parseFloat(n.textContent)||0;return}
  if(T==='BR'){flush();return}
  if(T==='SPAN'&&!n.firstElementChild&&(n.id||n.className)){add({v:n.textContent.trim(),red:n.classList.contains('red'),id:n.id});return}
  const block=/^(P|DIV|TD|TR|TABLE|H4|H5|LI|HIDE)$/.test(T);if(block)flush();n.childNodes.forEach(walk);if(block)flush()};
 root.childNodes.forEach(walk);flush();return segs}
const cache={};let tick=0;
const pane=id=>{const c=cache[id];if(c&&c.t===tick)return c.s;const e=byId(id),s=e?parse(e):[];cache[id]={t:tick,s};return s};

/* ---------- Cards ---------- */
let buyN=1;
const isMake=b=>/^(get|Game\.interstellar\.(comms|antimatter)\.buildMachine|Game\.interstellar\.military\.buildShip)/.test(b.on)&&!/getDyson|getRocket/.test(b.on);
const isDrop=b=>/destroy/i.test(b.on);
const sum=n=>(Math.pow(1.1,n)-1)/.1;
const poor=s=>s.costs.some(c=>c.red);
function howMany(s){if(buyN!=='max')return buyN;if(!s.costs.length||s.costs.some(c=>c.raw===null||!artOf(c.name)))return 1;let n=1;while(n<500&&s.costs.every(c=>c.raw*sum(n+1)<=res(artOf(c.name))))n++;return n}
const short=l=>{const w=l.split(' ')[0];return/^(Get|Buy)$/.test(w)?'Buy':w==='Construct'?'Build':w};
const chips=(costs,n=1)=>costs.filter(c=>c.v!=='').map(c=>{const a=artOf(c.name),many=n>1&&c.raw!==null,v=many?fmt(c.raw*sum(n)):c.v,no=many&&a?c.raw*sum(n)>res(a):c.red;return`<span class="${no?'no':''}">${a?ic(a):''}${esc(v)}${a?'':' '+esc(c.name)}</span>`}).join('');
const effect=l=>/per second|each second|(energy|plasma) storage by/i.test(l);
const tidy=l=>esc(l.replace(/^Each (one|engine) produces/i,'Produces').replace(/^They /,'').replace(/^(use|produce)\b/,(m)=>m[0].toUpperCase()+m.slice(1)+'s').replace(/ (per|each) second/g,'/s'));
function card(s,o={}){
 const main=s.btns.find(b=>!isDrop(b)&&!/^(Turn|Toggle)/.test(b.label)),make=main&&isMake(main),n=make?howMany(s):1;
 const many=n>1&&s.costs.length&&s.costs.every(c=>c.raw!==null&&artOf(c.name)),bad=many?s.costs.some(c=>c.raw*sum(n)>res(artOf(c.name))):poor(s);
 const fx=s.lines.filter(effect),fl=s.lines.filter(l=>!effect(l)),rest=s.btns.filter(b=>b!==main);
 return`<div class="mach ${main?'':'nobuy'}"><b>${esc(s.title)}${s.count!==''?` <span class="n">${esc(s.count)}</span>`:''}</b>${fx.length?`<p>${fx.map(tidy).join('<br>')}</p>`:''}${fl.length?`<p class="${fx.length?'fl':''}">${fl.map(esc).join('<br>')}</p>`:''}${s.costs.length?`<div class="cost">${chips(s.costs,n)}</div>`:''}${main?`<button class="buy" data-b="${main.id}" data-k="${make?n:1}" ${bad||main.dis?'disabled':''}>${o.label||short(main.label)}${make&&n>1?' '+n:''}</button>`:''}${s.prog!==null?`<div class="spg"><i style="transform:scaleX(${Math.min(1,s.prog/100)})"></i></div>`:''}${rest.length?`<div class="also">${rest.map(b=>`<button class="ghost ${isDrop(b)?'warn':''}" data-b="${b.id}" ${b.dis?'disabled':''}>${isDrop(b)?'Remove one':esc(b.label)}</button>`).join('')}</div>`:''}</div>`}
const seg=()=>`<div class="seg">${[1,10,'max'].map(n=>`<button data-n="${n}" class="${buyN===n?'on':''}">${n==='max'?'Max':'× '+n}</button>`).join('')}</div>`;
const ready=id=>pane(id).some(s=>s.level===3&&s.title!=='Storage Upgrade'&&s.costs.length&&s.btns.length&&!s.btns[0].dis&&!poor(s));
const chev=`<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m8 4 8 8-8 8" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

/* ---------- Drawing: only changed parts of the page are replaced ---------- */
const box=document.createElement('template');
function morph(a,b){
 if(a.nodeType!==b.nodeType||a.nodeName!==b.nodeName){a.replaceWith(b.cloneNode(true));return}
 if(a.nodeType===3){if(a.data!==b.data)a.data=b.data;return}
 if(a.dataset&&a.dataset.art&&a.dataset.art===b.dataset.art&&a.className===b.className)return;
 for(const x of [...a.attributes])if(!b.hasAttribute(x.name))a.removeAttribute(x.name);
 for(const x of b.attributes)if(a.getAttribute(x.name)!==x.value)a.setAttribute(x.name,x.value);
 kids(a,b)}
function kids(a,b){const x=[...a.childNodes],y=[...b.childNodes];y.forEach((n,i)=>x[i]?morph(x[i],n):a.append(n.cloneNode(true)));for(let i=y.length;i<x.length;i++)x[i].remove()}
const last=new WeakMap();
const draw=(el,html)=>{if(last.get(el)===html)return;last.set(el,html);box.innerHTML=html;kids(el,box.content)};

/* ---------- Base ---------- */
const HASGAIN={};const manual=r=>r in HASGAIN?HASGAIN[r]:HASGAIN[r]=!!$1('#'+r+'Tab .gainButton');
const visible=r=>r==='rocketFuel'?Game.tech.isPurchased('unlockSolarSystem')||rocketLaunched:r==='metal'||r==='gem'||r==='wood'||!off(byId(r+'Nav'));
const tabOf=r=>r+'Tab';let dots={};
function rowRes(r){const a=getResource(r),c=getStorage(r),v=getProduction(r),lim=c>=0,f=lim&&a>=c;
 return`<div class="row" data-res="${r}"><button class="open" data-sheet="${r}">${pic(r)}<span class="mid"><span class="l"><b>${RES[r][0]}${dots[r]?'<i class="dot"></i>':''}</b><span class="amt">${num(a)}${lim?` <small>/ ${fmt(c)}</small>`:''}</span></span>${lim?`<span class="bar" style="display:block"><i style="background:${RES[r][1]};transform:scaleX(${c?Math.min(1,a/c):0})"></i></span>`:''}<span class="l"><small class="${v<0?'neg':''}">${v>0?'+':''}${num(v)}/s</small><small class="${f?'full':v<0?'neg':''}">${f?'Full':v>0&&lim?'full in '+time((c-a)/v):v<0&&a>0?'empty in '+time(-a/v):''}</small></span></span></button>${manual(r)?`<button class="hit" data-gain="${r}" aria-label="Collect ${RES[r][0]}">+${gainNum}</button>`:''}</div>`}
function base(){const g=GROUPS.map(([n,l])=>[n,l.filter(visible)]).filter(x=>x[1].length);
 draw($1('#list'),g.map(([n,l])=>(g.length>1?`<h3 class="sec">${n}</h3>`:'')+l.map(rowRes).join('')).join(''));
 const e=!off(byId('energyNav')),eps=getProduction('energy'),sci=researchUnlocked||getResource('science')>0;
 draw($1('#hud'),`<span class="chips">${e?`<button class="chip ${eps<0?'low':''}" data-sheet="energy">${ic('energy')}<b>${num(getResource('energy'))}</b><small>${eps>0?'+':''}${num(eps)}/s</small></button>`:''}${sci?`<button class="chip" data-go="research">${ic('science')}<b>${num(getResource('science'))}</b><small>+${num(V('scienceps'))}/s</small></button>`:''}</span>${gear}`);
 const G=goal();draw($1('#goal'),G?`<button class="goal"><div><b>${G[0]}</b><small>${G[1]}</small><div class="pg"><i style="transform:scaleX(${Math.max(0,Math.min(1,G[2]()||0))})"></i></div></div>${chev}</button>`:'');
 const o={lab:V('lab')+V('labT2')+V('labT3'),rocket:rocket||rocketLaunched,solar:V('solarPanel'),pump:V('pump')+V('pumpjack')+V('oilField')+V('oilRig'),burner:V('woodburner')+V('furnace')+V('charcoalEngine'),saw:V('woodcutter')+V('laserCutter'),cart:V('miner'),drill:V('heavyDrill')+V('gigaDrill')};
 $a('.obj').forEach(x=>x.classList.toggle('on',!!o[x.dataset.o]))}
const gear=`<button class="gear" data-sheet="settings" aria-label="Settings"><svg viewBox="0 0 24 24"><path d="M4 7h9m5 0h2M4 17h2m5 0h9" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"/><circle cx="15.500" cy="7" r="2.600" fill="none" stroke="currentColor" stroke-width="2.400"/><circle cx="8.500" cy="17" r="2.600" fill="none" stroke="currentColor" stroke-width="2.400"/></svg></button>`;

/* ---------- Goals: one next step at a time ---------- */
const need=c=>()=>Math.min(...Object.keys(c).map(r=>res(r)/(typeof c[r]==='function'?c[r]():c[r])));
const tech=(id,text)=>['Research '+Game.techData[id].name,text,()=>science/Game.techData[id].cost.science,()=>Game.tech.isPurchased(id),'go:research',()=>Game.tech.isUnlocked(id)];
const fly=(p,name,text)=>['Fly to '+name,text,()=>rocketFuel/FUEL[p],()=>has(explored,p[0].toLowerCase()+p.slice(1)),'planet:'+p];
const FUEL={Moon:20,Venus:50,Mars:80,AsteroidBelt:200,WonderStation:500,Jupiter:1000,Saturn:2000,Pluto:5000,KuiperBelt:6000,SolCenter:7000};
const wonder=(key,nav,title,text,cost)=>[title,text,need(cost),()=>has(activated,key),'pane:'+nav];
let GOALS;const makeGoals=()=>GOALS=[
['Collect 10 metal','Tap the rock in the landscape',()=>metal/10,()=>miner>0||metal>=10||rocketLaunched,'res:metal'],
['Hire your first miner','He digs while you do something else',need({metal:10,wood:5}),()=>miner>0,'res:metal'],
['Hire a gem miner','15 metal and 10 gems',need({metal:15,gem:10}),()=>gemMiner>0,'res:gem'],
['Hire a woodcutter','10 metal and 5 wood',need({metal:10,wood:5}),()=>woodcutter>0,'res:wood'],
['Build a laboratory','Science opens up new machines',need({metal:20,gem:15,wood:10}),()=>lab>0,'go:research'],
tech('unlockStorage','Build bigger storages for every resource'),tech('unlockBasicEnergy','Burn wood to charcoal and turn it into power'),tech('unlockOil','Pump oil for advanced machines'),tech('unlockSolar','Clean power that needs no fuel'),tech('unlockMachines','Drills, laser cutters and pumpjacks'),tech('unlockSolarSystem','Build a rocket and leave Earth'),
['Build a chemical plant','It turns oil and charcoal into rocket fuel',need({metal:1000,gem:750,oil:500}),()=>chemicalPlant+oxidisation+hydrazine>0||rocketLaunched,'res:rocketFuel'],
['Build a rocket','One is enough, you can reuse it for every trip',need({metal:1200,gem:900,oil:1000}),()=>rocket>0||rocketLaunched,'planet:Moon'],
['Launch your rocket','The first launch takes 20 fuel',()=>rocketFuel/20,()=>rocketLaunched,'planet:Moon'],
fly('Moon','the Moon','Lunarite is waiting there'),
['Send workers to the Moon','They mine lunarite for you',()=>gem/moonWorkerGemCost,()=>moonWorker+moonDrill+moonQuarry>0,'res:lunarite'],
tech('unlockLabT2','Better laboratories, ten times the science'),fly('Venus','Venus','Its methane feeds strong generators'),fly('Mars','Mars','Titanium and silicon for better machines'),fly('AsteroidBelt','the Asteroid Belt','Gold and silver between the rocks'),
fly('WonderStation','the Wonder Station','Something is orbiting inside the belt'),
['Honour the Precious Wonder','The Overlord asks for gems, silver and gold',need({gem:()=>preciousGemCost,silver:()=>preciousSilverCost,gold:()=>preciousGoldCost}),()=>has(buttonsHidden,'preciousWonderButton'),'pane:theWonderStationTab'],
wonder('precious','preciousWonderTab','Activate the Precious Wonder','It teaches you about uranium',{gem:()=>preciousActivateGemCost,silver:()=>preciousActivateSilverCost,gold:()=>preciousActivateGoldCost}),
['Build the Energetic Wonder','A pyramid for the Overlord',need({wood:()=>energeticWoodCost,charcoal:()=>energeticCharcoalCost,uranium:()=>energeticUraniumCost}),()=>has(buttonsHidden,'energeticWonderButton'),'pane:theWonderStationTab'],
wonder('energetic','energeticWonderTab','Activate the Energetic Wonder','It opens a new source of power',{wood:()=>energeticActivateWoodCost,charcoal:()=>energeticActivateCharcoalCost,uranium:()=>energeticActivateUraniumCost}),
['Build the Technological Wonder','It leads to third tier machines',need({silicon:()=>techSiliconCost,gold:()=>techGoldCost,gem:()=>techGemCost}),()=>has(buttonsHidden,'techWonderButton'),'pane:theWonderStationTab'],
wonder('tech','techWonderTab','Activate the Technological Wonder','Third tier machines for every resource',{silicon:()=>techActivateSiliconCost,gold:()=>techActivateGoldCost,gem:()=>techActivateGemCost}),
fly('Jupiter','Jupiter','Hydrogen from the giant'),fly('Saturn','Saturn','Its rings hide helium'),fly('Pluto','Pluto','Ice from the edge of the system'),fly('KuiperBelt','the Kuiper Belt','Someone lives out there'),fly('SolCenter','the Sol Center','Trade with those who live there'),
['Learn about plasma','The Sol Center shares its research',need({hydrogen:1500,uranium:1500,oil:15000,wood:15000}),()=>Game.tech.isUnlocked('unlockPlasma')||Game.tech.isPurchased('unlockPlasma'),'pane:unlockPlasmaResearch'],
tech('unlockPlasma','The fourth state of matter'),
['Learn energy conversion','Turn energy straight into resources',need({energy:75000,plasma:100}),()=>Game.tech.isUnlocked('unlockEmc')||Game.tech.isPurchased('unlockEmc'),'pane:unlockEmcResearch'],
tech('unlockEmc','Turn energy straight into resources'),tech('unlockMeteorite','The strongest material there is'),
['Build the Meteorite Wonder','It leads to fourth tier machines',need({meteorite:()=>meteoriteMeteoriteCost,ice:()=>meteoriteIceCost,silicon:()=>meteoriteSiliconCost}),()=>has(buttonsHidden,'meteoriteWonderButton'),'pane:theWonderStationTab'],
wonder('meteorite','meteoriteWonderTab','Activate the Meteorite Wonder','Opens the second floor of the station',{meteorite:()=>meteoriteActivateMeteoriteCost,ice:()=>meteoriteActivateIceCost,silicon:()=>meteoriteActivateSiliconCost}),
['Understand Dyson structures','Catch the light of the sun',need({energy:100000,plasma:10000}),()=>Game.tech.isUnlocked('unlockDyson')||Game.tech.isPurchased('unlockDyson'),'pane:unlockDysonResearch'],
tech('unlockDyson','Catch the light of the sun'),
wonder('comms','communicationWonderTab','Rebuild the Communication Wonder','Listen to other star systems',{gold:()=>commsWonderGoldCost,silicon:()=>commsWonderSiliconCost,ice:()=>commsWonderIceCost}),
wonder('rocket','rocketWonderTab','Rebuild the Rocket Wonder','Ships that reach other stars',{lunarite:()=>rocketWonderLunariteCost,titanium:()=>rocketWonderTitaniumCost,metal:()=>rocketWonderMetalCost}),
wonder('antimatter','antimatterWonderTab','Rebuild the Antimatter Wonder','Fuel for the long way',{uranium:()=>antimatterWonderUraniumCost,lava:()=>antimatterWonderLavaCost,oil:()=>antimatterWonderOilCost,methane:()=>antimatterWonderMethaneCost}),
wonder('portalRoom','portalRoomTab','Activate the portal','The way to the third floor',{meteorite:()=>portalMeteoriteCost,helium:()=>portalHeliumCost,silicon:()=>portalSiliconCost}),
wonder('stargate','stargateTab','Rebuild the Stargate','Leave the solar system behind',{plasma:()=>stargateWonderPlasmaCost,silicon:()=>stargateWonderSiliconCost,meteorite:()=>stargateWonderMeteoriteCost}),
tech('unlockDysonSphere','Everything the sun can give'),
['Build a Dyson sphere','250 segments and a lot of rocket fuel',()=>dyson/250,()=>sphere>0||Game.stargaze.unlocked,'pane:unlockDysonResearch'],
['Conquer a star system','Travel, spy and build a fleet',()=>Game.interstellar.stars.systemsConquered,()=>Game.interstellar.stars.systemsConquered>0,'sub:interstellarTab_pane']];
const goal=()=>GOALS.find(g=>{try{return!g[3]()&&(!g[5]||g[5]())}catch(e){return false}});
function follow(t){const i=t.indexOf(':'),k=t.slice(0,i),v=t.slice(i+1);if(k==='go')go(v);else if(k==='res')openSheet(v);else if(k==='planet'){sub='map';far=OUT.includes(v);sel=v;go('space')}else if(k==='sub'){sub=v;go('space')}else if(k==='pane'){const s=SUBS.find(x=>byId(x[0])&&byId(x[0]).contains(byId(v)));if(s)sub=s[0];go('space');openSheet('pane:'+v)}}

/* ---------- Research ---------- */
function research(){const labs=pane('scienceTab').filter(s=>s.level===3),T=Game.tech.entries,open=pane('technologiesTab').filter(s=>s.level>1&&s.btns.length),done=Object.keys(T).filter(k=>T[k].current>0&&Game.tech.isMaxLevel(k));
 draw($1('#rchip'),`${ic('science')}<b>${num(science)}</b><small>+${num(V('scienceps'))}/s</small>`);
 draw($1('#techs'),`<h3 class="sec">Laboratories</h3>${seg()}${labs.map(s=>card(s,{label:'Build'})).join('')}<h3 class="sec">Technologies</h3>${open.map(s=>{const id=/'(\w+)'/.exec(s.btns[0].on)[1],t=T[id],c=t.cost.science;return`<div class="mach"><b>${esc(s.title)}${t.current>0?` <span class="n">${t.current}</span>`:''}</b><p>${s.lines.map(esc).join('<br>')}</p><button class="buy" data-b="${s.btns[0].id}" data-tech="${id}" ${science<techCost(t)?'disabled':''}>${ic('science')} ${fmt(techCost(t))}</button><div class="spg"><i style="transform:scaleX(${Math.min(1,science/techCost(t))})"></i></div></div>`}).join('')||'<p class="hint">Nothing to research right now. New discoveries open up more.</p>'}${done.length?`<h3 class="sec">Finished <small>${done.length}</small></h3>${done.map(k=>`<div class="mach done"><b>${esc(T[k].name)}</b><span class="ok">Done</span></div>`).join('')}`:''}`)}
const techCost=t=>t.current>0?getCost(t.cost.science,t.current):t.cost.science;

/* ---------- Space ---------- */
const W={ // orbit radius, size, colour, speed, what it holds
Mercury:[52,8,'#b7a79a',.03,'Nothing of value'],Venus:[82,13,'#e9b872',.021,'Methane'],Earth:[116,16,'#4aa3c7',.015,'Home'],Mars:[152,12,'#d9694a',.011,'Titanium and silicon'],Moon:[0,7,'#dcd6c6',0,'Lunarite'],AsteroidBelt:[186,0,'#b9a58a',0,'Gold and silver'],WonderStation:[186,0,'#e9b44c',.006,'A mysterious construct'],
Jupiter:[62,18,'#d8a878',.012,'Hydrogen'],Saturn:[98,13,'#e6cf94',.009,'Helium'],Uranus:[128,11,'#9adbe0',.007,'Nothing of value'],Neptune:[152,11,'#5b86e0',.005,'Nothing of value'],Pluto:[174,7,'#cdb8a4',.004,'Ice'],KuiperBelt:[196,0,'#a9c6d4',0,'The edge of the system'],SolCenter:[196,0,'#8fe0ff',.003,'A hidden base']};
const NEAR=['Mercury','Venus','Earth','Mars','AsteroidBelt','WonderStation','Moon'],OUT=['Jupiter','Saturn','Uranus','Neptune','Pluto','KuiperBelt','SolCenter'];
const label=n=>n.replace(/([a-z])([A-Z])/g,'$1 $2'),low=n=>n[0].toLowerCase()+n.slice(1);
const avail=n=>n==='Earth'||(n==='SolCenter'?has(explored,'kuiperBelt'):OUT.includes(n)||n==='WonderStation'?has(explored,'asteroidBelt'):rocketLaunched);
const SUBS=[['map','Map'],['wonder','Wonders',()=>has(tabsUnlocked,'wonderTab')||has(explored,'wonderStation')],['solCenterPage','Sol Center',()=>has(explored,'solCenter')],['interstellarTab_pane','Stars',()=>['comms','rocket','antimatter','stargate'].some(a=>has(activated,a))],['stargazeTab_pane','Rebirth',()=>Game.stargaze.unlocked||sphere>0||Game.stargaze.entries.darkMatter.count>0]];
const GLYPH={wonder:'wonder',solCenterPage:'solCenter',interstellarTab_pane:'interstellar',stargazeTab_pane:'stargaze'};
const glyph=t=>{const e=byId(t+'TabGlyph');return!!e&&!e.classList.contains('hidden')};
let sub='map',far=false,sel='Moon',busy=false,wide=false;
function mapSVG(){let st='';for(let i=0;i<90;i++)st+=`<circle cx="${(i*137)%560-80}" cy="${(i*89)%640-90}" r="${.6+(i%3)*.4}" fill="#fff" opacity=".7"/>`;
 const L=far?OUT:NEAR,ring=n=>{const r=W[n][0];let b='';for(let i=0;i<84;i++){const a=i*.0748,q=r+(i*7)%9-4;b+=`<circle cx="${(200+q*Math.cos(a)).toFixed(1)}" cy="${(215+q*Math.sin(a)).toFixed(1)}" r="${1+(i%3)*.5}" fill="${W[n][2]}"/>`}
  return`<g class="pl" data-p="${n}" role="button" aria-label="${label(n)}"><circle cx="200" cy="215" r="${r}" fill="none" stroke="#ffb84d" stroke-opacity="0" class="belt" stroke-width="22"/>${b}<text x="200" y="${215+r+5}">${label(n)}</text></g>`};
 let inner='';if(far)for(let i=0;i<40;i++){const a=i*.157;inner+=`<circle cx="${200+36*Math.cos(a)}" cy="${215+36*Math.sin(a)}" r="1" fill="#b9a58a"/>`}
 $1('#map').innerHTML=`<svg viewBox="-14 -4 428 440" preserveAspectRatio="xMidYMid meet" style="overflow:visible"><defs><radialGradient id="sg"><stop offset="0" stop-color="#fff0bd"/><stop offset=".3" stop-color="#ffc45c" stop-opacity=".75"/><stop offset="1" stop-color="#ff9a3d" stop-opacity="0"/></radialGradient>${L.map(p=>`<radialGradient id="g${p}" cx=".35" cy=".3"><stop offset="0" stop-color="#fff" stop-opacity=".65"/><stop offset=".45" stop-color="${W[p][2]}"/><stop offset="1" stop-color="#0b1a24"/></radialGradient>`).join('')}</defs>${st}${L.filter(p=>W[p][0]&&W[p][1]).map(p=>`<circle cx="200" cy="215" r="${W[p][0]}" fill="none" stroke="#7ea7ad" stroke-opacity=".3" stroke-width="1.300"/>`).join('')}${ring(far?'KuiperBelt':'AsteroidBelt')}${inner}<circle cx="200" cy="215" r="${far?44:66}" fill="url(#sg)" pointer-events="none"/><circle cx="200" cy="215" r="${far?11:22}" fill="#ffd77d"/>${L.filter(p=>!/Belt/.test(p)).map(body).join('')}</svg>${has(explored,'asteroidBelt')?`<button id="zoom">${far?'Inner planets':'Outer planets'}</button>`:''}`;orbit(0);marks()}
function body(p){const w=W[p],r=w[1]||13;let art=`<circle r="${r}" fill="${w[2]}"/><circle r="${r}" fill="url(#g${p})"/>`;
 if(p==='WonderStation')art='<path d="M0-14 14 10h-28z" fill="#e9b44c"/><path d="M0-14 14 10H2z" fill="#b9822b"/><circle cy="3" r="3" fill="#fff0bd"/>';
 if(p==='SolCenter')art='<circle r="7" fill="#dfe8e6"/><ellipse rx="15" ry="5" fill="none" stroke="#8fe0ff" stroke-width="3"/><circle class="blink" r="2.500" fill="#ff8d74"/>';
 return`<g class="pl" data-p="${p}" role="button" aria-label="${label(p)}"><circle r="${p==='Moon'?17:24}" fill="transparent"/><circle class="ring" r="${r+6}" fill="none" stroke="#ffb84d" stroke-width="2.500"/>${p==='Saturn'?'<ellipse rx="24" ry="7" fill="none" stroke="#c9b27a" stroke-width="4" transform="rotate(-16)"/>':''}${art}${p==='Earth'?'<path d="M-7-6q6-5 9 0t-3 6-6-1zM2 5q4-2 6 1t-5 3z" fill="#5fbf7f"/>':''}<g class="flag" transform="translate(${r*.8} ${-r*.8})"><circle r="6" fill="#48cfa4"/><path d="m-3 0 2 2.500 4-4.500" stroke="#06281d" stroke-width="2" fill="none"/></g><text y="${r+18}">${label(p)}</text></g>`}
let ang=0;const START={Mercury:.6,Venus:3.4,Earth:1.2,Mars:5.4,WonderStation:3.9,Jupiter:.8,Saturn:2.9,Uranus:4.4,Neptune:5.9,Pluto:2.1,SolCenter:4};
function orbit(dt){if(!prefs.calm)ang+=dt*9;let e;for(const p of far?OUT:NEAR){const w=W[p];if(/Belt/.test(p))continue;if(p==='Moon'){const a=ang*.09;pos(p,e[0]+30*Math.cos(a),e[1]-24+9*Math.sin(a));continue}const a=w[3]*ang+START[p],x=200+w[0]*Math.cos(a),y=215+w[0]*Math.sin(a);if(p==='Earth')e=[x,y];pos(p,x,y)}}
const pos=(n,x,y)=>{const g=$1(`#map [data-p=${n}]`);if(g)g.setAttribute('transform',`translate(${x.toFixed(1)} ${y.toFixed(1)})`)};
function marks(){$a('#map .pl').forEach(g=>{const p=g.dataset.p,r=$1('.ring',g),f=$1('.flag',g),b=$1('.belt',g);g.classList.toggle('off',!avail(p));if(r)r.style.display=p===sel?'':'none';if(f)f.style.display=has(explored,low(p))?'':'none';if(b)b.setAttribute('stroke-opacity',p===sel?.16:0)})}
const unlocks={Moon:'lunarite',Venus:'methane',Mars:'titanium',AsteroidBelt:'gold',Jupiter:'hydrogen',Saturn:'helium',Pluto:'ice'};
function planet(){const p=sel,ex=has(explored,low(p)),desc=p==='Earth'?'Your home base. Pick another world to see what it holds.':(pane(low(p)+'Tab')[0]||{lines:[]}).lines.join(' ');
 const about=`<p class="${wide?'':'clamp'}" data-wide>${esc(desc)}</p>`,fuel=n=>`<div class="need"><span class="${rocketFuel>=n?'yes':'no'}">Fuel ${num(rocketFuel)} / ${fmt(n)}</span>${rocketFuel<n&&rocketFuelps>0?`<span style="color:var(--dim);font-weight:400">ready in ${time((n-rocketFuel)/rocketFuelps)}</span>`:''}</div>`,make=n=>rocketFuel<n&&rocketFuelps<=0?'<button class="wide soft" data-sheet="rocketFuel">Make rocket fuel</button>':'';
 let h=`<h3>${label(p)}</h3>${p==='Earth'?'':`<p>${W[p][4]}</p>`}`;
 if(p==='Earth')h+=about;
 else if(ex)h+=`<p class="state">Explored</p>${about}`+(unlocks[p]?`<button class="wide soft" data-sheet="${unlocks[p]}">Go to ${RES[unlocks[p]][0].toLowerCase()}</button>`:p==='WonderStation'?'<button class="wide soft" data-sub="wonder">Enter the station</button>':p==='SolCenter'?'<button class="wide soft" data-sub="solCenterPage">Visit the Sol Center</button>':'');
 else if(!Game.tech.isPurchased('unlockSolarSystem')&&!rocketLaunched)h+=`<p>Research Space first, then build a rocket.</p><button class="wide" data-go="research">Go to research</button>`;
 else if(!rocketLaunched&&rocket<1){const s=pane('rocketTab').find(s=>s.title==='Rocket'&&s.btns.length);h+=`<p>You need a rocket. One is enough, it can be reused for every trip.</p>${s?`<div class="cost" style="margin-top:9px">${chips(s.costs)}</div><button class="wide" data-b="${s.btns[0].id}" data-say="Rocket is on the pad" ${poor(s)?'disabled':''}>Build rocket</button>`:''}`}
 else if(!rocketLaunched)h+=`<p>Your rocket is on the pad. The first launch opens up space mining and all inner planets.</p>${fuel(20)}<button class="wide" id="first" ${rocketFuel<20?'disabled':''}>First launch</button>${make(20)}`;
 else if(!avail(p))h+=`${about}<p>${p==='SolCenter'?'Explore the Kuiper Belt first.':'Explore the Asteroid Belt first.'}</p>`;
 else if(!FUEL[p])h+=about;
 else h+=`${about}${fuel(FUEL[p])}<button class="wide" id="fly" ${rocketFuel<FUEL[p]?'disabled':''}>Launch</button>${make(FUEL[p])}`;
 draw($1('#planet'),h)}
const ROWART={theWonderStationTab:'wonder',preciousWonderTab:'gold',energeticWonderTab:'energy',techWonderTab:'silicon',meteoriteWonderTab:'meteorite',communicationWonderTab:'radar',rocketWonderTab:'ship',antimatterWonderTab:'antimatter',portalRoomTab:'plasma',stargateTab:'star',unlockPlasmaResearch:'plasma',unlockEmcResearch:'convert',unlockDysonResearch:'dyson',interstellarTab_comms_nec:'radar',interstellarTab_rocket_nec:'ship',interstellarTab_antimatter_nec:'antimatter',interstellarTab_travel_nec:'star',interstellarTab_military_nec:'ship',stargazeTab_intro_nec:'star',stargazeTab_darkMatter_nec:'darkMatter'};
function navRows(root){return $a('tr[href^="#"]',byId(root)).filter(t=>!t.classList.contains('hidden')&&t.children.length&&!$1('td.hidden',t)).map(t=>{const id=t.getAttribute('href').slice(1),td=[...t.children].map(x=>x.textContent.replace(/\s+/g,' ').trim()).filter(Boolean);const i=(td[0]||'').indexOf(': ');return i>0?{id,name:td[0].slice(0,i),info:td[0].slice(i+2)}:{id,name:td[0]||'',info:td.slice(1).join(', ').replace('/Sec','/s')}}).filter(r=>r.name&&byId(r.id))}
const INTRO={wonder:'Wonders reward generous donations. Build one, then activate it.',solCenterPage:'The people of the Sol Center trade blueprints for resources.',interstellarTab_pane:'Travel to other stars and win them over, by force or by friendship.',stargazeTab_pane:'Start over with dark matter and permanent upgrades.'};
function space(){const av=SUBS.filter(s=>!s[2]||s[2]());if(!av.some(s=>s[0]===sub))sub='map';
 draw($1('#subs'),av.length>1?av.map(s=>`<button data-sub="${s[0]}" class="${s[0]===sub?'on':''} ${s[0]!==sub&&glyph(GLYPH[s[0]])?'new':''}">${s[1]}</button>`).join(''):'');$1('#subs').style.display=av.length>1?'':'none';
 const fu=visible('rocketFuel');$1('#fchip').style.display=fu?'':'none';draw($1('#fchip'),`${ic('rocketFuel')}<b>${num(rocketFuel)}</b><small>+${num(rocketFuelps)}/s</small>`);
 const m=sub==='map';$1('#space').classList.toggle('map',m);$1('#map').style.display=$1('#planet').style.display=m?'':'none';$1('#sublist').style.display=m?'none':'';
 if(m){planet();marks()}else draw($1('#sublist'),`<p class="intro">${INTRO[sub]}</p>`+navRows(sub).map(r=>`<div class="row"><button class="open" data-sheet="pane:${r.id}">${pic(ROWART[r.id]||'faction')}<span class="mid"><b style="font-size:17px">${esc(r.name)}${ready(r.id)?'<i class="dot"></i>':''}</b>${r.info?`<span class="sub">${esc(r.info)}</span>`:''}</span>${chev}</button></div>`).join(''))}

/* ---------- Awards ---------- */
const artName=n=>{n=n.replace('Icon','');n=n[0].toLowerCase()+n.slice(1);return n==='technology'?'science':n};
function awards(){const E=Game.achievements.entries,C={};let got=0,all=0;for(const k in E){const d=E[k];(C[d.category]=C[d.category]||[]).push(d);got+=d.unlocked+1;all+=d.brackets.length}
 const rk=Game.achievements.rank,bar=byId('rankBar'),pr=bar?parseFloat(bar.style.width)||0:0;
 draw($1('#achip'),`<b>${got}</b><small>of ${all} stars</small>`);
 draw($1('#medals'),`<div class="rank"><b>${esc(Game.constants.rank[Math.min(rk,Game.constants.rank.length-1)]||'')}</b><div class="bar"><i style="transform:scaleX(${Math.max(0,Math.min(1,pr/100))})"></i></div></div>`+Object.keys(C).map(c=>`<h3 class="sec">${c}<small>${C[c].reduce((a,d)=>a+d.unlocked+1,0)} of ${C[c].reduce((a,d)=>a+d.brackets.length,0)}</small></h3><div class="meds">${C[c].map(d=>{const n=d.unlocked+1,m=d.brackets.length,full=n>=m,ok=n>0,p=full?1:Math.max(0,Math.min(1,d.progressDisplay/100));return`<div class="med ${ok?'':'no'}"><svg viewBox="0 0 84 84" data-art="${d.iconName}${ok}${p.toFixed(2)}"><circle cx="42" cy="42" r="36" fill="${ok?'#ffb84d':'#193039'}"/><circle cx="42" cy="42" r="29" fill="${ok?'#ffd58f':'#10212b'}"/><circle cx="42" cy="42" r="39" fill="none" stroke="${full?'#ffb84d':'#48cfa4'}" stroke-width="4" stroke-linecap="round" stroke-dasharray="${p?245*p:0} 245" stroke-opacity="${p?1:0}" transform="rotate(-90 42 42)"/><g transform="translate(22 22) scale(.83)" opacity="${ok?1:.4}">${ICON[artName(d.iconName)]||ICON.star}</g></svg><span class="st"><b>${'★'.repeat(n)}</b>${'★'.repeat(m-n)}</span>${esc(Game.achievements.getAchievementTitle(d,false))}</div>`}).join('')}</div>`).join(''))}

/* ---------- Sheet ---------- */
let open=null,confirmDo=null,moved=null,offl=null;
const head=(art,t,s)=>`<div class="grip"></div><div class="sh">${art?pic(art):''}<div><h3>${esc(t)}</h3>${s?`<p>${s}</p>`:''}</div><button class="x" data-close aria-label="Close">×</button></div>`;
const isGain=b=>/gainResource/.test(b.on);
function resSheet(r){const S=pane(tabOf(r)),a=getResource(r),c=getStorage(r),v=getProduction(r),top=S[0]||{lines:[],btns:[]},M=S.filter(s=>s.level===3),store=M.find(s=>s.title==='Storage Upgrade'),rest=M.filter(s=>s!==store);
 const lines=top.lines.filter(l=>!/^Time remaining/.test(l)),bt=top.btns.filter(b=>!isGain(b)),g=top.btns.find(isGain);
 return head(r,RES[r][0],`${num(a)}${c>=0?' of '+fmt(c):''}, <span ${v<0?'style="color:var(--bad)"':''}>${v>=0?'+':''}${num(v)}/s</span>`)+
 `<div class="gain">${g?`<button class="plus" data-gain="${r}">${r==='charcoal'||r==='meteorite'?'Convert':'Collect'} +${gainNum}</button>`:''}${bt.map(b=>`<button data-b="${b.id}">${esc(b.label)}</button>`).join('')}</div>`+
 (store?`<div class="mach"><b>Bigger storage</b><p>${fmt(c)} → ${esc((byId(r+'NextStorage')||{}).textContent||'')}</p><div class="cost">${chips(store.costs)}</div><button class="buy" data-b="${store.btns[0].id}" data-say="Storage upgraded" ${poor(store)?'disabled':''}>Upgrade</button></div>`:'')+
 (rest.length?seg()+rest.map(s=>card(s)).join(''):'<p class="hint">Research new technologies to unlock machines for this.</p>')+`<p class="intro" style="margin-top:14px">${lines.map(esc).join(' ')}</p>`}
function emc(){const list=[].concat(resources),auto=!$1('#emcPage th.autoEmcHide').classList.contains('hidden');return`<h3 class="sec">Convert</h3><div class="seg"><button data-emc="2">Less</button><button class="on" data-emc="0">${esc(byId('emcButton').textContent)}</button><button data-emc="0">More</button></div><p class="intro">${num(energy)} energy and ${num(plasma)} plasma available.</p>`+list.filter(r=>byId(r+'EmcVal')).map(r=>`<div class="conv">${pic(r)}<div><b>${byId(r+'EmcAmount').textContent} ${RES[r][0]}</b><small>for ${byId(r+'EmcVal').textContent} ${r==='meteorite'?'plasma':'energy'}, you have ${num(getResource(r))} of ${fmt(getStorage(r))}</small></div>${auto?`<label style="text-align:center;font-size:13px;color:var(--dim)"><input type="checkbox" class="sw" data-auto="${r}" ${byId(r+'AutoEmc').checked?'checked':''}><br>Auto</label>`:''}<button class="ghost" data-emcdo="${r}">Convert</button></div>`).join('')}
function paneSheet(id){const S=pane(id),top=S[0]&&S[0].level===2?S[0]:null,B=S.filter(s=>s!==top&&(s.level||s.btns.length||s.lines.length)),act=B.some(s=>s.btns.some(isMake)),wond=/Wonder|portal|stargate/i.test(id);
 return head(ROWART[id]||'faction',top?top.title:'Details','')+(top&&top.btns.length?`<div class="gain">${top.btns.map(b=>`<button data-b="${b.id}">${esc(b.label)}</button>`).join('')}</div>`:'')+(act?seg():'')+B.map(s=>{const h=card(s);return wond&&!s.btns.length?h.replace('mach nobuy','mach done').replace('</b>','</b><span class="ok">Done</span>'):h}).join('')+(id==='unlockEmcResearch'&&!off(byId('emcPage'))?emc():'')+(top&&top.lines.length?`<p class="intro" style="margin-top:14px">${top.lines.map(esc).join('<br>')}</p>`:'')}
const opt=(t,s,c)=>`<label class="opt"><span>${t}${s?`<small>${s}</small>`:''}</span>${c}</label>`,sw=(k,v)=>`<input type="checkbox" class="sw" data-set="${k}" ${v?'checked':''}>`;
const SAVES=[['30secs','30 seconds',3e4],['2mins','2 minutes',12e4],['10mins','10 minutes',6e5],['off','Off',1e19]],FORM=[['shortName','1.5M'],['shortName2','Short (2)'],['name','1.5 million'],['rounded','Rounded'],['raw','All digits'],['scientific','1.5 × 10^6'],['scientific2','1.5E+6']];
const PAGES={
 settings:()=>{const e=Game.settings.entries,pick=(k,l,c)=>`<select data-set="${k}">${l.map(x=>`<option value="${x[0]}" ${c(x)?'selected':''}>${x[1]}</option>`).join('')}</select>`;return head('','Settings',esc(companyName)+' Company, version '+VERSION)+
  opt('Music','',sw('music',e.musicEnabled))+opt('Vibration','',sw('buzz',prefs.buzz))+opt('Calm view','Stops moving scenery',sw('calm',prefs.calm))+opt('Messages','New tabs, awards and battles',sw('notes',e.notificationsEnabled))+opt('Numbers','',pick('format',FORM,x=>x[0]===e.formatter))+opt('Company name','',`<input type="text" data-set="company" maxlength="24" value="${esc(companyName)}">`)+opt('Save automatically','Also whenever you leave the app',pick('auto',SAVES,x=>x[2]===e.autoSaveInterval))+
  `<button class="wide" data-do="save">Save now</button><h3 class="sec">More</h3>`+[['backup','Export and import','Move your save to another device'],['stats','Statistics',''],['help','How to play',''],['about','About, imprint and privacy','']].map(x=>`<button class="opt" data-sheet="${x[0]}"><span>${x[1]}${x[2]?`<small>${x[2]}</small>`:''}</span>${chev}</button>`).join('')+`<button class="opt" data-do="reset"><span style="color:var(--bad)">Delete everything<small>Starts the game from the beginning</small></span></button>`},
 backup:()=>head('','Export and import','')+`<p class="intro">Keep this text somewhere safe. Paste it here on another device to continue.</p><textarea id="code" spellcheck="false" autocomplete="off" aria-label="Save text"></textarea><button class="wide" data-do="export">Export and copy</button><button class="wide soft" data-do="import">Import this text</button>`,
 stats:()=>head('','Statistics','')+$a('#statisticContent table').map(t=>`<h3 class="sec">${esc($1('th',t).textContent)}</h3>`+$a('tr',t).filter(r=>r.children.length>1).map(r=>`<div class="stat"><span>${esc(r.children[0].textContent.trim().replace(/:$/,''))}</span><b>${esc(statText(r.children[1].textContent.trim()))}</b></div>`).join('')).join(''),
 help:()=>head('','How to play','')+`<div class="text">${HELP}</div>`,
 about:()=>head('','About','')+`<div class="text">${ABOUT}${byId('creditsTab')?'<h3>Credits</h3>'+plain(byId('creditsTab')):''}</div>`,
 back:()=>{const k=Object.keys(offl.g);return`<div class="grip"></div><div style="text-align:center"><div style="width:92px;margin:0 auto">${svg(ROCKET,'-30 -50 60 72')}</div><h3 style="font-size:26px;margin:6px 0 2px">Welcome back</h3><p style="color:var(--dim)">Your crew worked for ${esc(offl.t)}.</p><div class="offl">${k.map(r=>`<div>${pic(r)}<div style="min-width:0"><b>+${num(offl.g[r])}</b><small>${RES[r][0]}</small></div></div>`).join('')}</div></div><button class="wide" data-close>Continue</button>`},
 confirm:()=>head('',confirmDo.t,'')+`<p class="intro">${confirmDo.s}</p><button class="wide red" data-do="yes">${confirmDo.b}</button><button class="wide soft" data-close>Cancel</button>`};
const statText=t=>/^\d+\.\d{3,}$/.test(t)?num(+t):t;
const plain=e=>[...e.querySelectorAll('td')].map(t=>{const h=$1('h2,h3',t),c=t.cloneNode(true);$a('h2,h3,button,.btn,script',c).forEach(x=>x.remove());$a('[style],[class]',c).forEach(x=>{x.removeAttribute('style');x.removeAttribute('class')});return(h?`<h3>${esc(h.textContent.trim())}</h3>`:'')+`<div>${c.innerHTML.replace(/(\s*<br>\s*){2,}/g,'<br>')}</div>`}).join('');
const HELP=`<h3>First steps</h3><p>Tap the rock, the crystals and the trees to collect metal, gems and wood. Then tap a resource in the list and hire workers. They keep working while the app is closed.</p><h3>Storage</h3><p>A resource stops growing when its storage is full. Research Storage Upgrades and make it bigger.</p><h3>Research</h3><p>Laboratories make science. Every technology opens something new: machines, power, space.</p><h3>Power</h3><p>Bigger machines need energy. If the energy chip at the top turns red, you use more than you make. Build engines and solar panels, or switch machines off.</p><h3>Space</h3><p>Chemical plants turn oil and charcoal into rocket fuel. One rocket is enough for all trips. Each new world brings new resources.</p><h3>Later on</h3><p>Look for the Wonder Station in the Asteroid Belt and for the Sol Center beyond the Kuiper Belt. A green dot means that you can afford something new.</p>`;
const ABOUT=`<p>Original game by sparticle999, free software under the MIT License. <a href="https://github.com/sparticle999/SpaceCompany/">Source code</a></p><p>Android app and touch interface by <a href="https://www.adelmann-solutions.com">adelmann-solutions</a>. <a href="https://github.com/adelmann/spaceCompanyApp">Source code of this app</a></p><p>Music: “Epics” and “Freddie the Spider Swamp Theme” by Skrjablin (CC0, opengameart.org). Font: Source Sans Pro (SIL Open Font License).</p><h3>Imprint</h3><p>Andreas Baberowski-Adelmann<br>Barbarastraße 6<br>79106 Freiburg<br>Germany<br><a href="mailto:info@adelmann-solutions.com">info@adelmann-solutions.com</a></p><h3>Privacy</h3><p>This app does not collect or send any data and has no internet access. Your save is stored on this device only. If Android backup is switched on, Google may keep a copy of it in your own backup. Links open in your browser. <a href="https://pixel-pirates.com/spacecompany-datenschutz.html">Privacy policy</a></p><h3>Community</h3><p><a href="https://www.reddit.com/r/spacecompany">Subreddit</a>, <a href="https://www.reddit.com/r/SpaceCompany/wiki/index">Wiki</a></p>`;
const live=k=>RES[k]||/^pane:/.test(k)||k==='stats';
function sheetHTML(k){return RES[k]?resSheet(k):k.startsWith('pane:')?paneSheet(k.slice(5)):PAGES[k]()}
function openSheet(k,keep){giveBack();const S=$1('#sheet');if(!keep)S.scrollTop=0;open=k;tick++;last.delete(S);draw(S,sheetHTML(k));S.classList.add('on');$1('#shade').classList.add('on')}
function openWar(sel){const m=$1(sel);if(!m)return;const c=$1('.modal-content',m),t=$1('.modal-title',m).textContent;giveBack();const from=open;open='war';const S=$1('#sheet');last.delete(S);S.innerHTML=head('ship',t,'')+'<div class="war"></div>';moved={c,home:c.parentElement,from};$a('[onclick*="spy("],[onclick*="invadeSystem"],[onclick*="absorbSystem"]',c).forEach(b=>b.classList.add('big'));$a('.btn-group .btn',c).forEach(b=>{const n={'++':'All','+':'+1','-':'−1','--':'None'}[b.textContent.trim()];if(n)b.textContent=n});$1('.war',S).append(c);S.scrollTop=0;S.classList.add('on');$1('#shade').classList.add('on')}
function giveBack(){if(moved){moved.home.append(moved.c);moved=null;$1('#sheet').innerHTML='';last.delete($1('#sheet'))}}
function closeSheet(){const f=moved&&moved.from;if(f){openSheet(f);return}giveBack();open=null;$1('#sheet').classList.remove('on');$1('#shade').classList.remove('on')}
const ask=(t,s,b,f)=>{confirmDo={t,s,b,f};openSheet('confirm')};

/* ---------- Messages ---------- */
const queue=[];let talking=false;
function toast(t,s){if(queue.length>2)queue.shift();queue.push([t,s]);if(!talking)speak()}
function speak(){const m=queue.shift(),T=$1('#toast');if(!m||!T){talking=false;return}talking=true;T.innerHTML=esc(m[0])+(m[1]?`<small>${esc(m[1])}</small>`:'');T.classList.add('on');setTimeout(()=>{T.classList.remove('on');setTimeout(speak,350)},m[1]?Math.min(6000,1800+m[1].length*28):1800)}
Game.notifyInfo=(t,m)=>{if(t!=='Game Saved'&&Game.settings.entries.notificationsEnabled)toast(t,m)};
Game.notifySuccess=(t,m)=>{if(Game.settings.entries.notificationsEnabled){const n=/unlocked the (.+?) Tab/i.exec(m);n?toast(n[1]+' is open now'):toast(t,m)}};
Game.notifyStorage=()=>{};Game.notifyOffline=()=>{};
const gains=Game.handleOfflineGains;Game.handleOfflineGains=function(t){const b={};for(const r in RES)b[r]=getResource(r);gains.call(this,t);if(t>60){const g={};for(const r in RES){const d=getResource(r)-b[r];if(d>=1)g[r]=d}if(Object.keys(g).length)offl={t:t<3600?Math.max(1,Math.round(t/60))+' min':t<172800?Math.round(t/3600)+' h':Math.round(t/86400)+' days',g}}};

/* ---------- Rocket launch ---------- */
function launch(name,title,text,color,kind,after){const L=$1('#launch');busy=true;L.innerHTML=`<canvas></canvas><button class="skip">Skip</button><div class="end"><h3>${title}</h3><p>${text}</p><button class="wide" data-land>Continue</button></div>`;L.classList.add('on');L.after_=after;
 const c=$1('canvas',L),w=c.clientWidth,h=c.clientHeight,d=Math.min(2,devicePixelRatio||1);c.width=w*d;c.height=h*d;const x=c.getContext('2d');x.scale(d,d);const stars=Array.from({length:110},()=>[Math.random()*w,Math.random()*h,.4+Math.random()*1.6]),R=Math.min(w*.62,h*.36);let pa=[],t0=performance.now(),prev=t0,done=false;const img=new Image();img.src='data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="280" viewBox="-25 -50 50 70">${ROCKET}</svg>`);
 const finish=()=>{if(done)return;done=true;$1('.end',L).classList.add('on');$1('.skip',L).remove()};$1('.skip',L).onclick=()=>{t0=performance.now()-6000};if(prefs.calm||matchMedia('(prefers-reduced-motion:reduce)').matches)t0-=6000;
 (function f(n){if(!L.classList.contains('on'))return;const t=(n-t0)/1000,dt=Math.min(.05,Math.max(0,(n-prev)/1000));prev=n;const k=Math.min(1,Math.max(0,(t-1.1)/3)),sky=k*k*(3-2*k),mix=(a,b)=>a.map((v,i)=>Math.round(v+(b[i]-v)*sky)),g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,`rgb(${mix([35,80,107],[8,19,27])})`);g.addColorStop(1,`rgb(${mix([247,190,125],[16,34,46])})`);x.fillStyle=g;x.fillRect(0,0,w,h);
 const v=t<1.1?0:Math.min(1,(t-1.1)/1.6)*(t>4.6?Math.max(.08,1-(t-4.6)):1);x.globalAlpha=sky;x.strokeStyle='#fff6df';x.lineCap='round';for(const s of stars){s[1]+=v*s[2]*620*dt;if(s[1]>h+30){s[1]=-20;s[0]=Math.random()*w}x.lineWidth=s[2];x.beginPath();x.moveTo(s[0],s[1]);x.lineTo(s[0],s[1]-1-v*s[2]*26);x.stroke()}x.globalAlpha=1;
 const gy=h-120+Math.pow(Math.max(0,t-1.1),2.4)*170;if(gy<h+200){x.fillStyle='#234a4d';x.beginPath();x.ellipse(w/2,gy+160,w*1.1,170,0,0,7);x.fill();x.fillStyle='#8aa5ae';x.fillRect(w/2-58,gy-8,116,12)}
 const near=Math.max(0,Math.min(1,(t-4)/1.8)),e=1-Math.pow(1-near,3);if(near>0){const r=R,py=-r+e*(r+20);
  if(kind==='rocks')for(let i=0;i<34;i++){const a=(i*97)%100/100,b=(i*53)%100/100,s=10+(i*31)%34;x.fillStyle=i%3?'#b9a58a':'#8d7c66';x.beginPath();x.ellipse(a*w,py+b*r*1.2-r*.1,s,s*.75,i,0,7);x.fill();x.fillStyle='#0003';x.beginPath();x.ellipse(a*w+s*.2,py+b*r*1.2-r*.1+s*.2,s*.5,s*.35,i,0,7);x.fill()}
  else if(kind==='station'){const y=py+r*.1;x.fillStyle='#e9b44c';x.beginPath();x.moveTo(w/2,y-r*.35);x.lineTo(w/2+r*.7,y+r*.8);x.lineTo(w/2-r*.7,y+r*.8);x.fill();x.fillStyle='#b9822b';x.beginPath();x.moveTo(w/2,y-r*.35);x.lineTo(w/2+r*.7,y+r*.8);x.lineTo(w/2+r*.1,y+r*.8);x.fill();x.fillStyle='#fff0bd';x.beginPath();x.arc(w/2,y+r*.42,r*.1,0,7);x.fill()}
  else{const q=x.createRadialGradient(w/2-r*.4,py-r*.4,r*.1,w/2,py,r);q.addColorStop(0,'#fff');q.addColorStop(.35,color);q.addColorStop(1,'#12222c');x.fillStyle=q;x.beginPath();x.arc(w/2,py,r,0,7);x.fill();x.fillStyle=kind==='earth'?'#5fbf7faa':'#0002';for(const[a,b,s]of[[-.3,.5,.13],[.25,.62,.09],[.05,.3,.17],[.45,.25,.1],[-.5,.15,.09]]){x.beginPath();x.ellipse(w/2+a*r,py+b*r,s*r*(kind==='earth'?1.6:1),s*r*.7,0,0,7);x.fill()}
   if(kind==='rings'){x.strokeStyle='#c9b27acc';x.lineWidth=r*.1;x.beginPath();x.ellipse(w/2,py+r*.2,r*1.5,r*.3,-.2,0,7);x.stroke()}}}
 const rise=t<1.1?0:Math.min(1,(t-1.1)/2.4),ry=h-200-rise*Math.max(0,h-200-Math.max(h*.5,R+100))+Math.sin(t*2)*rise*5,sh=t>.3&&t<2.6?(Math.random()-.5)*5:0;if(t>.3&&t<6.2)for(let i=0;i<5;i++)pa.push([w/2+(Math.random()-.5)*20,ry+78,(Math.random()-.5)*(t<1.6?330:70),t<1.6?20+Math.random()*50:240+Math.random()*180,1,7+Math.random()*10]);
 pa=pa.filter(a=>(a[4]-=dt*1.25)>0);for(const a of pa){a[0]+=a[2]*dt;a[1]+=a[3]*dt;x.globalAlpha=a[4]*.8;x.fillStyle=a[4]>.75?'#fff0c4':a[4]>.5?'#ffb84d':a[4]>.3?'#e4694e':'#8b8f92';x.beginPath();x.arc(a[0],a[1],a[5]*(1.6-a[4]),0,7);x.fill()}x.globalAlpha=1;if(img.complete)x.drawImage(img,w/2-55+sh,ry-72,110,154);if(t>6)finish();requestAnimationFrame(f)})(t0)}
function land(){const L=$1('#launch');busy=false;L.classList.remove('on');L.innerHTML='';mapSVG();paint();if(L.after_)L.after_()}

/* ---------- Taps ---------- */
function collect(r,x,y){const was=getResource(r);gainResource(r);const got=getResource(r)-was,full=getStorage(r)>=0&&getResource(r)>=getStorage(r);buzz(8);
 const f=document.createElement('span');f.className='fly';f.style.cssText=`left:${x-14}px;top:${y-24}px;--x:${Math.random()*40-20}px`;f.innerHTML=got>0?ic(r)+'+'+num(got):full?'Full':'Not enough';$1('#app').append(f);setTimeout(()=>f.remove(),950);
 if(got>0&&!prefs.calm)for(let i=0;i<6;i++){const b=document.createElement('i');b.className='bit';b.style.cssText=`left:${x}px;top:${y}px;background:${RES[r][1]};--x:${Math.random()*90-45}px;--y:${Math.random()*50-10}px`;$1('#app').append(b);setTimeout(()=>b.remove(),700)}paint()}
const wealth=()=>{let s=antimatter+'|';for(const k in RESOURCE)s+=getResource(RESOURCE[k])+'|';return s};
function press(b){const el=EL[b.dataset.b],n=+b.dataset.k||1;if(!el)return;if(el.dataset.target)return openWar(el.dataset.target);
 if(/upgrade\('rebirth'\)/.test(el.getAttribute('onclick')||''))return ask('Rebirth','You start over from the beginning. Dark matter and permanent upgrades stay with you. This cannot be undone.','Start a new life',()=>{const c=window.confirm;window.confirm=()=>true;try{el.click()}finally{window.confirm=c}for(const k in HASGAIN)delete HASGAIN[k];sub='map';far=false;sel='Moon';closeSheet();mapSVG();go('base')});
 const w0=wealth();for(let i=0;i<n;i++){const w=wealth();el.click();if(wealth()===w)break}
 buzz(18);checkRedCost();paint();if(wealth()!==w0){b.animate&&!prefs.calm&&b.animate([{transform:'scale(1)'},{transform:'scale(.93)'},{transform:'scale(1)'}],160);if(b.dataset.say)toast(b.dataset.say);if(b.dataset.tech){buzz([15,40,25]);toast(Game.techData[b.dataset.tech].name,'is ready')}}}
const DO={save(){Game.save();Game.timeSinceAutoSave=0;toast('Game saved')},
 export(){Game.export();const t=byId('impexpField').value,a=byId('code');a.value=t;a.select();let ok=false;try{ok=document.execCommand('copy')}catch(e){}toast(ok?'Copied':'Long press the text to copy it')},
 import(){const t=byId('code').value.trim();let ok=false;try{const d=JSON.parse(LZString.decompressFromBase64(t));ok=!!d&&typeof d==='object'}catch(e){}if(!ok)return toast('This is not a valid save');ask('Import this save','It replaces your current progress on this device.','Replace my progress',()=>{byId('impexpField').value=t;Game.import()})},
 reset(){ask('Delete everything','All progress on this device is lost, including dark matter and awards. This cannot be undone.','Delete everything',()=>{localStorage.removeItem('save');location.reload()})},
 yes(){const f=confirmDo.f;f()}};
const old=(id,v)=>{const e=$('#'+id);if(typeof v==='boolean')e.prop('checked',v);else e.val(v);e.change()};
const SET={music:e=>old('musicEnabled',e.checked),notes:e=>old('notificationsEnabled',e.checked),buzz:e=>{prefs.buzz=e.checked;savePrefs();buzz(20)},calm:e=>{prefs.calm=e.checked;savePrefs()},format:e=>old('formatSelector',e.value),auto:e=>old(e.value,true),company:e=>{const v=e.value.trim();if(v){companyName=v;Game.settings.updateCompanyName()}}};
let view='base';
function go(v){view=v;$a('.view').forEach(e=>e.classList.toggle('on',e.dataset.view===v));$a('#nav button').forEach(b=>{b.classList.toggle('on',b.dataset.go===v);b.setAttribute('aria-current',b.dataset.go===v?'page':'false')});if(open)closeSheet();try{tabClicked({base:'resources',research:'research',space:'solarSystem',awards:'more'}[v])}catch(e){}if(v==='space'){mapSVG();seen()}paint()}
const seen=()=>{if(GLYPH[sub]){const g=byId(GLYPH[sub]+'TabGlyph');if(g)g.classList.add('hidden')}};
function click(e){const q=s=>e.target.closest(s),x=e.clientX,y=e.clientY;let b;
 if(q('#shade')||q('[data-close]'))return closeSheet();if(q('[data-land]'))return land();
 if(b=q('.war .btn')){if(b.dataset.dismiss&&!b.classList.contains('disabled')){const f=moved&&moved.from;setTimeout(()=>f?openSheet(f):closeSheet(),0)}return}
 if(b=q('[data-gain]'))return collect(b.dataset.gain,x,y);if(b=q('.tap'))return collect(b.dataset.t,x,y);
 if(b=q('[data-b]'))return b.disabled?0:press(b);
 if(b=q('[data-go]'))return go(b.dataset.go);if(b=q('[data-sheet]'))return openSheet(b.dataset.sheet);
 if(b=q('[data-n]')){buyN=b.dataset.n==='max'?'max':+b.dataset.n;return paint()}
 if(q('.goal'))return follow(goal()[4]);
 if(b=q('[data-sub]')){sub=b.dataset.sub;seen();$1('#sublist').scrollTop=0;return paint()}
 if(q('#zoom')){far=!far;sel=far?'Jupiter':'Moon';mapSVG();return paint()}
 if(b=q('.pl')){sel=b.dataset.p;wide=false;return paint()}
 if(q('[data-wide]')){wide=!wide;return paint()}
 if(b=q('[data-emc]')){changeEmcAmount({button:+b.dataset.emc});return paint()}
 if(b=q('[data-emcdo]')){(b.dataset.emcdo==='meteorite'?convertPlasma:convertEnergy)(b.dataset.emcdo);return paint()}
 if(b=q('[data-do]'))return DO[b.dataset.do]();
 if(q('#first')&&!busy){launchRocket();if(rocketLaunched)launch('Earth','You are in space','Space mining and the inner planets are open now.','#4aa3c7','earth',()=>toast('Pick a planet','Every trip only needs fuel'));return}
 if(q('#fly')&&!busy){const p=sel;explore(p);if(has(explored,low(p))){const u=unlocks[p];launch(p,label(p)+' reached',u?`${p==='Mars'?'Titanium and silicon are':p==='AsteroidBelt'?'Gold and silver are':RES[u][0]+' is'} now available.`:p==='KuiperBelt'?'A signal comes from the dark: the Sol Center.':'A new place is open to you.',W[p][2],/Belt/.test(p)?'rocks':p==='WonderStation'||p==='SolCenter'?'station':p==='Saturn'?'rings':'')}}}
window.skinBack=()=>{if(busy){if($1('#launch .end.on'))land();return true}if(open){closeSheet();return true}if(view!=='base'){if(view==='space'&&sub!=='map'){sub='map';paint()}else go('base');return true}return false};

/* ---------- Loop ---------- */
function paint(){tick++;if(view==='base')base();else if(view==='research')research();else if(view==='space')space();else awards();if(open&&live(open))draw($1('#sheet'),sheetHTML(open))}
function badges(){dots={};for(const r in RES)if(r!=='science'&&visible(r))dots[r]=ready(tabOf(r));
 const canTech=Object.keys(Game.tech.entries).some(k=>{const t=Game.tech.entries[k];return Game.tech.isUnlocked(k)&&!Game.tech.isMaxLevel(k)&&t.current===0&&science>=techCost(t)});
 const set=(v,on)=>$1(`#nav [data-go=${v}]`).classList.toggle('new',!!on&&view!==v);set('research',canTech);set('space',glyph('wonder')||glyph('solCenter')||glyph('interstellar')||glyph('stargaze')||(rocket>0&&!rocketLaunched&&rocketFuel>=20));set('awards',glyph('more'))}
const NAV={base:['Base','<path d="M4 24V13l10-8 10 8v11h-7v-7h-6v7z" fill="currentColor"/>'],research:['Research','<path d="M11 3h6v8l7 11a2 2 0 0 1-2 3H6a2 2 0 0 1-2-3l7-11z" fill="currentColor"/>'],space:['Space','<circle cx="14" cy="14" r="7" fill="currentColor"/><ellipse cx="14" cy="14" rx="13" ry="4.500" fill="none" stroke="currentColor" stroke-width="2.200" transform="rotate(-24 14 14)"/>'],awards:['Awards','<path d="M8 4h12v7a6 6 0 0 1-12 0zM12 17h4v4h4v3H8v-3h4zM4 6h3v5C5 11 4 9 4 6zM24 6h-3v5c2 0 3-2 3-5z" fill="currentColor"/>']};
function start(){makeGoals();savePrefs();
 const A=document.createElement('main');A.id='app';A.innerHTML=`<section id="base" data-view="base" class="view"><div id="scene">${sceneSVG()}<div class="hud" id="hud"></div></div><div id="goal"></div><div class="scroll" id="list"></div></section>
 <section id="view-research" data-view="research" class="view"><header class="top"><h2>Research</h2><div><span class="chip" id="rchip"></span>${gear}</div></header><div class="scroll" id="techs"></div></section>
 <section id="space" data-view="space" class="view"><header class="top"><h2>Space</h2><div><button class="chip" data-sheet="rocketFuel" id="fchip"></button>${gear}</div></header><div id="subs"></div><div id="map"></div><div id="planet"></div><div class="scroll" id="sublist"></div></section>
 <section id="awards" data-view="awards" class="view"><header class="top"><h2>Awards</h2><div><span class="chip" id="achip"></span>${gear}</div></header><div class="scroll" id="medals"></div></section>
 <nav id="nav">${Object.keys(NAV).map(v=>`<button data-go="${v}">${svg(NAV[v][1],'0 0 28 28')}${NAV[v][0]}</button>`).join('')}</nav><div id="shade"></div><div id="sheet" role="dialog" aria-modal="true"></div><div id="toast" role="status"></div><div id="launch"></div>`;
 // The engine looks up ids such as "research" with getElementById, so its own markup has to come first
 document.body.append(A);A.addEventListener('click',click);
 A.addEventListener('change',e=>{const d=e.target.dataset;if(d.set){SET[d.set](e.target);if(d.set!=='company')Game.save()}else if(d.auto){old(d.auto+'AutoEmc',e.target.checked)}});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')skinBack()});document.addEventListener('contextmenu',e=>{if(!e.target.closest('textarea,input,a,.text'))e.preventDefault()});
 checkRedCost();badges();go('base');if(offl)openSheet('back');
 let t0=performance.now(),a=0,b=0;(function loop(n){const dt=Math.min(1,(n-t0)/1000);t0=n;if(!document.hidden){if(view==='space'&&sub==='map'&&!busy)orbit(dt);a+=dt;b+=dt;if(b>1.5){b=0;badges()}if(a>.25){a=0;if(!busy)paint()}}requestAnimationFrame(loop)})(t0)}
const load=Game.loadDelay;Game.loadDelay=function(self,d){load.call(this,self,d);start()};
})();
