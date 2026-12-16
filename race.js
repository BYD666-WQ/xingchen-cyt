'use strict'
const {names,cycle,all,year,time,stamp,clock,phase,parse,library,sign,cn,pad,odd,wx,wave}=Ledger
const $=id=>document.getElementById(id),join=(a,fn)=>a.map(fn).join('')
const demo=window.SNAPSHOT,now=()=>demo?demo.at:Date.now()
const page=document.body.dataset.page||'home',params=new URLSearchParams(location.search)
const aliases={newhk:'xg',newmo:'xa'},query=params.get('game')||params.get('g')||location.hash.slice(1)
let key=Object.hasOwn(aliases,query)?aliases[query]:(['xg','hk','xa'].includes(query)?query:'hk'),mode='全部',size=10,lookup='',highlight='',tr='码'
const tables={},source={},syncs={},old={},detail=new Set(),routes={home:'index.html',gallery:'gallery.html',history:'history.html'}
let config,clocks,busy=false,wasDue=0,lastRelease=0,clockFailed=false,lastLoaded=0
const no=r=>String(r.no).padStart(3,'0'),period=r=>r.y+' · '+no(r)+' 期'
const color=n=>({'红':'r','蓝':'b','绿':'g'})[wave(n)]
const token=(n,b)=>`<span class="ball ${color(n)}" title="${wave(n)}波 · ${sign(n,b)}">${pad(n)}</span>`
function figure(k){
 const paths={
 hk:'<path d="M20 7c10 3 10 10 0 14C11 16 14 11 20 7" />',
 xg:'<path d="M7 26h27l-5 5H12zM19 8v16H9zm3 2v14h10z"/>',
 xa:'<path d="M20 7q-10 12 0 20 10-8 0-20M6 14q1 13 12 14Q16 16 6 14m28 0Q24 16 22 28q11-1 12-14M7 29q13 6 26 0v2q-13 6-26 0"/>',
 }
 const motif=k==='hk'?join([0,72,144,216,288],a=>`<g transform="rotate(${a} 20 20) scale(.88) translate(2.7 1.5)">${paths.hk}</g>`):paths[k]
 return `<svg class="badge ${k}" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="19"/><g fill="white">${motif}</g></svg>`
}
function href(target,game=key){return './'+routes[target]+'?game='+game}
function renderNav(){
 $('games').innerHTML=join(['hk','xg','xa'],k=>`<button data-game="${k}" aria-pressed="${k===key}">${figure(k)}${names[k]}</button>`)
 document.querySelectorAll('[data-page]:is(a)').forEach(a=>{a.href=href(a.dataset.page);a.classList.toggle('active',a.dataset.page===page)})
 document.querySelector('.logo').href=href('home')
}
function line(r,large=false){
 return `<div class="nums ${large?'large':''}">`+join(r.nums,(n,i)=>(i===6?(large?'<button class="reload" data-refresh aria-label="刷新开奖">刷新</button>':'<i>+</i>'):'')+
 `<div class="unit ${i===6?'sp':''}">${token(n,r.b)}<span>${sign(n,r.b)}${i===6?'<small>特</small>':''}</span></div>`)+'</div>'
}
function updateState(){
 const t=syncs[key],warn=old[key]||!t||clockFailed&&['hk','xa'].includes(key)
 $('status').className=warn||demo?'warn':''
 $('status').innerHTML=busy?'正在读取':demo?'快照 '+stamp(t).slice(6,11):!t?'暂无数据':old[key]?'上次成功 '+stamp(t).slice(6):warn?'时钟待核对':'已更新 '+stamp(t).slice(6)
}
function chart(rows){
 const rs=rows.slice(0,10).reverse()
 const x=i=>23+326*i/Math.max(1,rs.length-1),val=q=>tr==='码'?q.s:q.s%10,y=q=>95-val(q)*(tr==='码'?1.48:8)
 let pts=rs.map((r,i)=>x(i)+','+y(r)).join(' ')
 return `<section class="graph"><div class="heading"><b>近 ${rs.length} 期走势</b><div class="switch">${join(['码','尾'],v=>`<button data-curve="${v}" aria-pressed="${tr===v}">特${v}</button>`)}</div></div>
 <svg viewBox="0 0 372 127" role="img" aria-label="特${tr}按期次走势"><defs><linearGradient x2="0" y2="1" id="fade"><stop stop-color="#148766" stop-opacity=".2"/><stop offset="1" stop-color="#148766" stop-opacity="0"/></linearGradient></defs>
 ${join([25,60,95],v=>`<path d="M10 ${v}H362" stroke="#dce5de" stroke-dasharray="3 3"/>`)}
 <polygon fill="url(#fade)" points="23,109 ${pts} ${x(rs.length-1)},109"/><polyline fill="none" stroke="#217d62" stroke-width="1.8" points="${pts}"/>
 ${join(rs,(q,i)=>`<g transform="translate(${x(i)} ${y(q)})"><title>${q.id} 期 · ${pad(q.s)} ${sign(q.s,q.b)}</title><circle r="11.5" fill="white"/><circle class="${color(q.s)}" r="10"/><text class="chartnumber" y="4">${tr==='码'?pad(q.s):val(q)}</text><text y="${122-y(q)}">${no(q)}</text></g>`)}
 </svg><div class="chartfoot">${join(['红','蓝','绿'],v=>`<span><i class="${color({红:1,蓝:3,绿:5}[v])}"></i>${v}波 <b>${rs.filter(r=>wave(r.s)===v).length}</b></span>`)}<a href="${href('history')}">看历史 ›</a></div></section>`
}
function renderPanel(rows){
 const r=rows[0]
 $('panel').innerHTML=r?`<div class="results"><div class="heading"><div><b>${names[key]}开奖</b><span class="issue">${period(r)}</span></div>
 <span class="muted">${r.t?(key==='hk'||key==='xa'?'采集 ':'公布 ')+stamp(r.t).slice(0,11):'时间待核'}</span></div>
 ${line(r,true)}<div class="next"><span class="watch">◷</span><span id="slot"></span><b id="timer"></b></div></div>${chart(rows)}`:
 `<div class="empty">${busy?'正在加载 '+names[key]+' 的公开记录…':'暂时没有可用的完整记录。'} <button data-refresh>刷新开奖</button></div>`
}
function tick(){
 if(!$('timer'))return
 const t=now(),c=clock(key,t,config),r=tables[key]?.[0],due=t-c.last<2700000&&(!r?.t||r.t<c.last)
 const left=Math.ceil((c.next-t)/1000)
 $('slot').textContent=due?'计划 '+c.hm:('下期 '+(cn(t).slice(0,10)===cn(c.next).slice(0,10)?'今天':stamp(c.next).slice(0,5))+' '+c.hm)
 $('timer').textContent=due?'到点核对中':[Math.floor(left/3600),Math.floor(left/60)%60,left%60].map(pad).join(':')
 if(demo)return
 if(lastRelease&&t>=lastRelease){lastRelease=0;render()}
 if(due&&!document.hidden&&!busy&&t-wasDue>7000){wasDue=t;refresh()}
}
function stats(rows){
 const rs=rows.slice(0,size),tot=rs.length
 return `<div class="counts">${join([['单数',n=>n%2],['双数',n=>n%2===0],['大号',n=>n>24],['小号',n=>n<=24]],([k,f])=>`<div>${k}<b>${rs.filter(r=>f(r.s)).length}</b><small> / ${tot}</small></div>`)}</div>`
}
function buttons(values,selected,field){
 return join(values,v=>`<button data-${field}="${v}" aria-pressed="${v===selected}">${v}</button>`)
}
function pieces(card,hits=[]){
 const span=card.name==='肖＋码'?2:card.name==='六肖十二码'?3:0
 const html=(v,i)=>`<em class="${hits[i]?'yes':''}">${v.v}</em>`
 if(!span)return `<span class="pieces ${card.items.length===16?'sixteen':''}">${join(card.items,html)}</span>`
 return `<span class="pieces pairs">${join([0,1,2,3,4,5],i=>'<span>'+join(card.items.slice(i*span,i*span+span),(v,k)=>html(v,i*span+k))+'</span>')}</span>`
}
function block(c,p){
 const played=c.history,win=played.filter(v=>v.ok).length,open=detail.has(c.name)
 const rows=join(played.slice(0,open?30:3),({r,prior,card,hits,ok})=>{
  const paired=['肖＋码','六肖十二码','一肖主一码'].includes(c.name)
  const exact=hits.some((hit,i)=>hit&&/^\d\d$/.test(card.items[i].v))
  const result=!ok?'未中':paired?(exact?'肖码中':'肖中'):'中'
  return `<div class="record" title="${r.y} 年 · 据 ${prior.id} 期回算"><span class="iss">${no(r)}期</span>${pieces(card,hits)}<div class="actual"><b>${c.scope==='七'?'全期':sign(r.s,r.b)+pad(r.s)}</b><i class="${ok?'ok':''}">${result}</i></div></div>`
 })
 return `<article class="card" data-name="${c.name}"><header><h3>${c.name}</h3><span>${c.scope==='七'?'核对七码':'核对特码'}</span><button data-rule="${c.name}" aria-expanded="${open}">${open?'收起 −':'规则 ＋'}</button></header>
 ${open?`<p class="how">${c.how} 当前可回算 ${played.length} 期，符合 ${win} 期，最多显示近 30 期。${c.preview?'本行取自 '+p.from.id+' 期。':''}</p>`:''}
 <div class="record lead"><span class="iss">${p.label}期</span>${c.preview?pieces(c):'上期资料不足'}<strong>${p.held?'锁定':'待开'}</strong></div>
 ${rows||'<div class="empty">尚无连续两期可核对资料</div>'}
 ${played.length>3?`<button class="more" data-rule="${c.name}">${open?'收起记录 ↑':'查看 '+Math.min(played.length,30)+' 期回算 ↓'}</button>`:''}</article>`
}
function books(rows){
 const p=phase(rows,now()),allCards=library(rows,now())
 lastRelease=p.held?p.until:0
 const cards=allCards.filter(c=>mode==='全部'||c.cat===mode)
 return `<div class="sectionTitle"><h2>资料核对</h2><span>历史按规则回算 · 保留未中记录</span></div>
 <div class="release"><b>${p.label} 期${p.held?'已锁定':'待开'}</b><span>${p.held?(p.until?stamp(p.until)+' 起核对':'等待完整采集时间'):'开奖后满 5 小时核对'}</span></div>
 <div class="filters">${buttons(['全部','肖码','生肖','波尾','号码'],mode,'cat')}</div>
 <div class="cards">${join(cards,c=>block(c,p))||'<div class="empty">等待足够的连续记录和采集时间</div>'}</div>
 <div class="sectionTitle"><h2>近期开奖</h2><a href="${href('history')}">全部记录 ›</a></div>
 <div class="histlist">${join(rows.slice(0,4),histRow)}</div>`
}
function histRow(r){
 return `<div class="histrow"><div><b>${period(r)}</b><small>${r.t?stamp(r.t):'时间待核'}</small></div>${line(r)}</div>`
}
function audit(rows){
 const list=Ledger.review(rows,now()).filter(x=>!lookup||x.r.id.includes(lookup)||no(x.r).includes(lookup))
 if(!list.length)return ''
 const verdict=ok=>ok?'<b>符合</b>':'<b class="miss">未中</b>'
 return `<details id="audit"><summary>旧版资料复核 · 单双与肖＋码</summary>
 <p>按旧版取值重新核对，便于对照旧页面。单双看上期特号单双或前三肖，肖＋码看上期前六码是否含本期特号。以下是回算，非原始存档。</p>
 ${join(list.slice(0,size),({r,prev,signs,group,codes,parityOK,codeOK})=>`<div><strong>${period(r)}　特 ${sign(r.s,r.b)}${pad(r.s)}</strong><small>取自 ${no(prev)} 期</small>
 <section>单双　${group}数＋${signs.join('')}${verdict(parityOK)}</section>
 <section>肖＋码　${codes.map(pad).join(' ')}${verdict(codeOK)}</section></div>`)}</details>`
}
function historyPage(rows){
 const rs=rows.filter(r=>!lookup||r.id.includes(lookup)||no(r).includes(lookup))
 return `<div class="sectionTitle"><h2>开奖记录</h2><span>按期号从新至旧 · 共 ${rows.length} 期</span></div>
 <div class="tools"><div class="switch">${buttons([10,30,50,'全部'],size===9999?'全部':size,'size')}</div><input placeholder="搜索期号" type="search" aria-label="搜索期号" id="query" value="${lookup}" maxlength="10" inputmode="numeric"></div>
 <div id="filterResults">${rs.length?stats(rs)+audit(rows)+'<div class="histlist">'+join(rs.slice(0,size),histRow)+'</div>':'<div class="empty">当前记录中没有这一期</div>'}</div>
 <p class="memo">统计仅使用选中范围内的特码。01 至 24 为小，25 至 49 为大。香港与新澳显示首次完整采集时间。</p>`
}
function portrait(z){
 const i=cycle.indexOf(z)
 return `<span class="portrait" style="background-position:${i%4*100/3}% ${Math.floor(i/4)*50}%"></span>`
}
function gallery(rows){
 const r=rows[0],b=r.b
 return `<div class="sectionTitle"><h2>生肖图鉴</h2><span>点选查看近期特肖</span></div>
 ${b==null?'<div class="empty">本期生肖对应关系待核对</div>':`<div class="animals">${join([...cycle],(z,i)=>`<button data-sign="${z}" aria-pressed="${highlight===z}">${portrait(z)}<strong>${z}<small>冲${cycle[(i+6)%12]}</small></strong><span>${join(all.filter(n=>sign(n,b)===z),n=>token(n,b))}</span></button>`)}</div>`}
 <div id="signlist">${highlight?`<div class="sectionTitle"><h2>特肖 · ${highlight}</h2></div><div class="histlist">${join(rows.filter(q=>sign(q.s,q.b)===highlight),histRow)||'<div class="empty">本组样本未出现</div>'}</div>`:''}</div>
 <div class="sectionTitle"><h2>波色与五行</h2><span>${r.y} 年 · 本站对照表</span></div>
 <div class="atlas">${join(['红','蓝','绿'],v=>tableLine(v+'波',all.filter(n=>wave(n)===v),b))}
 ${r.y===2026&&b===6?join(wx,(a,i)=>tableLine('金木水火土'[i],a,b)):'<p>本年度五行表待核对</p>'}</div>`
}
function tableLine(name,a,b){return `<div><b>${name}</b><div>${join(a,n=>token(n,b))}</div></div>`}
let screenKey=''
function render(){
 const rows=tables[key]||[]
 const fp=JSON.stringify([key,rows,mode,size,lookup,highlight,tr,[...detail],phase(rows,now())?.held,phase(rows,now())?.label,busy&&!rows.length])
 if(fp===screenKey){updateState();return}
 screenKey=fp
 const auditOpen=$('audit')?.open
 const keep=document.activeElement?.id==='query',pos=window.scrollY
 renderNav();updateState();renderPanel(rows)
 $('main').innerHTML=rows.length?({home:books,history:historyPage,gallery})[page](rows):''
 if(keep&&$('query'))$('query').focus({preventScroll:true})
 if(auditOpen&&$('audit'))$('audit').open=true
 if(pos)window.scrollTo(0,pos)
 tick()
}

const roots=['https://789012.com/data/','https://raw.githubusercontent.com/BYD666-WQ/xingchen-caixun/gh-pages/data/','https://cdn.jsdelivr.net/gh/BYD666-WQ/xingchen-caixun@gh-pages/data/']
async function read(url){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),7500)
 try{
  const r=await fetch(url+'?v='+Date.now(),{signal:controller.signal,cache:'no-store',credentials:'omit'})
  if(r.ok)return await r.json()
 }catch{}finally{clearTimeout(timer)}
}
async function get(name,accept){
 if(demo)return demo[name]
 for(const base of (name==='issue-clock'?['./']:name==='site-config'?roots.slice(0,1):roots)){
  const value=await read(base+name+'.json')
  if(value&&(!accept||accept(value)))return value
 }
}
function adopt(g,j){
 const rows=parse(g,j,clocks,now()),prev=tables[g]
 const older=prev&&rows.length&&(rows[0].y<prev[0].y||rows[0].y===prev[0].y&&rows[0].no<prev[0].no)
 if(rows.length&&!older){
  tables[g]=rows;syncs[g]=now();old[g]=false
 }else old[g]=true
}
async function refresh(){
 if(busy)return
 busy=true;updateState()
 const refreshConfig=!config||now()-lastLoaded>300000
 const timerRequest=get('issue-clock').then(v=>{
  clockFailed=!(v?.hk&&v?.xa)
  if(!clockFailed){
   clocks=v
   for(const m of ['hk','xa'])if(source[m]){
    const checked=parse(m,source[m],clocks,now())
    if(checked.length)tables[m]=checked
    else {delete tables[m];delete syncs[m]}
   }
  }
 })
 const tasks=[
  timerRequest,
  refreshConfig?get('site-config').then(v=>{if(v?.drawTimes){config=v;lastLoaded=now()}}):null,
  get('manual-draw',v=>parse('xg',v,null,now()).length).then(v=>{adopt('xg',v);if(key==='xg')render()}),
  get('draw',v=>['hk','xa'].some(k=>parse(k,v,null,now()).length)).then(async v=>{
   await timerRequest
   for(const k of ['hk','xa']){
    adopt(k,v)
    if(!old[k])source[k]=v
   }
   if(['hk','xa'].includes(key))render()
   for(const k of ['hk','xa'])if(old[k]&&v){
    const backup=await get('draw',j=>parse(k,j,clocks,now()).length)
    if(backup){adopt(k,backup);if(!old[k])source[k]=backup}
   }
  }),
 ]
 await Promise.allSettled(tasks)
 busy=false;render()
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return
 const a=b.dataset
 if(b.id==='info')return $('about').showModal()
 if('refresh' in a)return refresh()
 if(a.game){
  key=a.game;highlight=lookup='';detail.clear();mode='全部'
  if(!demo)history.replaceState(null,'',href(page))
 }else if(a.curve)tr=a.curve
 else if(a.cat){mode=a.cat;detail.clear()}
 else if(a.size)size=a.size==='全部'?9999:+a.size
 else if(a.sign)highlight=highlight===a.sign?'':a.sign
 else if(a.rule){if(detail.has(a.rule))detail.delete(a.rule);else detail.add(a.rule)}
 else return
 const pin=b.closest('article'),y=pin?.getBoundingClientRect().top
 render()
 if(pin){const item=[...document.querySelectorAll('article')].find(c=>c.dataset.name===a.rule);if(item)window.scrollBy(0,item.getBoundingClientRect().top-Math.max(y,-5))}
 if(a.sign&&highlight)$('signlist').scrollIntoView({block:'nearest'})
 if(a.cat)document.querySelector('.filters').scrollIntoView({block:'nearest'})
})
document.addEventListener('input',e=>{
 if(e.target.id!=='query')return
 lookup=e.target.value.replace(/\D/g,'').slice(0,10)
 e.target.value=lookup
 const temp=document.createElement('template');temp.innerHTML=historyPage(tables[key])
 const open=$('audit')?.open
 $('filterResults').innerHTML=temp.content.querySelector('#filterResults').innerHTML
 if(open&&$('audit'))$('audit').open=true
})
window.addEventListener('scroll',()=>{$('back').hidden=scrollY<600},{passive:true})
if(demo){$('preview').hidden=false;$('preview').textContent='离线快照 · '+cn(demo.at).slice(0,16).replace('T',' ')+' · 仅供验收'}
else{
 setInterval(()=>{if(!document.hidden)refresh()},30000)
 setInterval(tick,1000)
 window.addEventListener('online',refresh)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){tick();refresh()}})
 let checking=false
 async function checkBuild(){
  if(checking||document.hidden)return
  checking=true
  try{
   const r=await fetch('./index.html?check='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(7000)})
   if(!r.ok)return
   const match=(await r.text()).match(/src="\.\/race\.js\?v=(\d+)"/)
   const here=document.querySelector('script[src*="race.js"]')?.src.match(/\?v=(\d+)/)
   if(match&&here&&+match[1]>+here[1]&&sessionStorage.getItem('next-version')!==match[1]){
    sessionStorage.setItem('next-version',match[1]);sessionStorage.setItem('resume-race',JSON.stringify({key,mode,size,lookup,tr,highlight,detail:[...detail],pos:scrollY}))
    location.reload()
   }
  }catch{}finally{checking=false}
 }
 setInterval(checkBuild,30000)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkBuild()})
 window.addEventListener('online',checkBuild)
}
renderNav()
refresh().then(()=>{
 if(demo)return
 try{
  const r=JSON.parse(sessionStorage.getItem('resume-race'))
  sessionStorage.removeItem('resume-race')
  if(!r||r.key!==key)return
  if(['全部','肖码','生肖','波尾','号码'].includes(r.mode))mode=r.mode
  if([10,30,50,9999].includes(r.size))size=r.size
  if(/^\d{0,10}$/.test(r.lookup))lookup=r.lookup
  if(['码','尾'].includes(r.tr))tr=r.tr
  if(r.highlight?.length===1&&cycle.includes(r.highlight))highlight=r.highlight
  r.detail?.forEach(x=>detail.add(x));render();scrollTo(0,r.pos)
 }catch{}
})
