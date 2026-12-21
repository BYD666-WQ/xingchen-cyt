'use strict'
const {names,cycle,all,year,time,stamp,clock,phase,parse,library,sign,cn,pad,odd,wx,wave}=Ledger
// Only settled rows take part in the filter. Keep the original window and denominators.
const attachResultView=(()=>{
 const full=new Set()
 const style=document.createElement('style')
 style.textContent=`
 .rv-panel:not(.rv-all) .rv-miss{display:none!important}
 .rv-panel>.rv-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:2px 6px;background:var(--rv-bg,#f0f5fc);border-block:1px solid #0001;box-sizing:border-box;padding:3px 2%;color:#313a3a;font:normal clamp(13px,3.65vw,22px)/1.5 Arial,"PingFang SC","Microsoft YaHei",sans-serif;text-align:left;white-space:normal}
 .rv-panel>.rv-bar button{appearance:none;display:inline-flex;align-items:center;justify-content:center;background:white;border:1px solid currentColor;border-radius:5px;padding:2px .6em;font:inherit;font-weight:600;color:var(--rv-ink,#193c78);min-height:32px;cursor:pointer;white-space:nowrap}
 .rv-panel>.rv-bar button:focus-visible{outline:2px solid currentColor;outline-offset:1px}
 .rv-panel>.rv-bar span{font:inherit;color:inherit}
 .rv-panel>.rv-bar span:before{content:"";display:inline-block;width:.25em;height:1em;vertical-align:-.14em;background:var(--rv-ink,#193c78);margin-right:.45em;border-radius:2px}
 .rv-panel.classic-5{--rv-ink:#294b86;--rv-bg:#eef4ff}
 `
 document.head.append(style)
 return (section,game,rows,verdict)=>{
  const id=game+':'+section.id
  let count=0,success=0
  for(const row of rows){
   const ok=verdict(row)
   row.classList.toggle('rv-miss',ok===false)
   if(typeof ok==='boolean'){count++;if(ok)success++}
  }
  let bar=section.querySelector(':scope > .rv-bar')
  if(!rows.length){bar?.remove();return}
  section.classList.add('rv-panel')
  if(!bar){
   bar=document.createElement('div')
   bar.className='rv-bar'
   bar.innerHTML='<span></span><button type="button"></button>'
   const heading=section.querySelector(':scope > h2,:scope > h3,:scope > h5,:scope > .ss-hd,:scope > .lx-hd,:scope > .ds4-hd')
   if(heading)heading.after(bar)
   else section.prepend(bar)
  }
  const label=bar.firstElementChild,button=bar.lastElementChild
  const update=()=>{
   const all=full.has(id)
   section.classList.toggle('rv-all',all)
   const msg=(all?'全部结果':'仅看命中')+' · '+(count?'已核对'+count+'期，中'+success+'期':'暂无已核对期次')
   if(label.textContent!==msg)label.textContent=msg
   const action=all?'仅看命中':'查看全部'
   if(button.textContent!==action)button.textContent=action
   button.setAttribute('aria-controls',section.id)
  }
  button.onclick=()=>{if(full.has(id))full.delete(id);else full.add(id);update()}
  update()
 }
})()


const $=id=>document.getElementById(id),join=(a,fn)=>a.map(fn).join('')
const demo=window.SNAPSHOT,now=()=>demo?demo.at:Date.now()
const page=document.body.dataset.page||'home',params=new URLSearchParams(location.search)
const aliases={newhk:'xg',newmo:'xa'},query=params.get('game')||params.get('g')||location.hash.slice(1)
let key=Object.hasOwn(aliases,query)?aliases[query]:(['xg','hk','xa'].includes(query)?query:'xg'),mode='全部',size=10,lookup='',highlight='',tr='码'
const tables={},source={},syncs={},old={},detail=new Set(),routes={home:'index.html',gallery:'gallery.html',history:'history.html'}
let config,clocks,busy=false,wasDue=0,lastRelease=0,clockFailed=false,lastLoaded=0
const no=r=>String(r.no).padStart(3,'0'),period=r=>r.y+' · '+no(r)+' 期'
const color=n=>({'红':'r','蓝':'b','绿':'g'})[wave(n)]
const token=(n,b)=>`<span class="ball ${color(n)}" title="${wave(n)}波 · ${sign(n,b)}">${pad(n)}</span>`
function hub(game=key,view='history'){
 return 'https://11666611.com/history/?from=104401&game='+game+'&view='+view
}
function href(target,game=key){
 return target==='history'?hub(game):'./'+routes[target]+'?game='+game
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
function stats(rows){
 const rs=rows.slice(0,size),tot=rs.length
 return `<div class="counts">${join([['单数',n=>n%2],['双数',n=>n%2===0],['大号',n=>n>24],['小号',n=>n<=24]],([k,f])=>`<div>${k}<b>${rs.filter(r=>f(r.s)).length}</b><small> / ${tot}</small></div>`)}</div>`
}
function buttons(values,selected,field){
 return join(values,v=>`<button data-${field}="${v}" aria-pressed="${v===selected}">${v}</button>`)
}
const moreSections=(()=>{
const zodiac='马蛇龙兔虎牛鼠猪狗鸡猴羊'
const wave={红:'r',蓝:'b',绿:'g'}
const list=(a,fn)=>a.map(fn).join('')
const issue=q=>q.issue.slice(-3).padStart(3,'0')+'期'
const tag=q=>'<span class="result '+wave[q.s.color]+'">'+q.s.z+' '+q.s.c+'</span>'
const period=q=>'<span class="period">'+issue(q)+'</span>'
const code=n=>'<span class="token '+wave[n.color]+'">'+n.c+'</span>'
const codes=a=>list(a,code)||'—'
const regular=q=>q.nums.slice(0,6)
const count=(q,key,value)=>q.nums.filter(n=>n[key]===value).length
const textnums=a=>a.map(n=>n.c).join(' · ')||'—'
const sorted=q=>[...q.nums].sort((a,b)=>+a.c- +b.c)
function half(q){
 return period(q)+'<div class="ticket '+wave[q.s.color]+'"><b>'+q.s.color+'波</b><span>'+q.s.odd+'数</span></div>'+code(q.s)
}
function mix(q){
 return period(q)+list(['红','蓝','绿'],c=>'<div class="'+wave[c]+'">'+c+' <b>'+count(q,'color',c)+'</b></div>')+'<span class="strip">'+codes(q.nums)+'</span>'
}
function ends(q){
 return period(q)+'<span class="split"><b>'+q.s.head+'</b>头 <i>+</i> <b>'+q.s.tail+'</b>尾</span><span> ➠ </span>'+tag(q)
}
function same(q){
 return period(q)+'<div class="tailchips">'+list(regular(q),n=>'<span class="'+(q.s.tail===n.tail?'match':'')+'">'+n.c+'</span>')+'</div><strong>'+q.s.tail+'尾</strong>'
}
function sumtab(q){
 return '<div>'+period(q)+' 特码 '+code(q.s)+'</div><div>'+q.s.head+' ＋ '+q.s.tail+' ＝ <b>'+q.s.sum+'</b></div><mark>合'+(q.s.sum%2?'单':'双')+'</mark>'
}
function size(q){
 return period(q)+list(['小单','小双','大单','大双'],name=>'<span class="'+(name===q.s.size+q.s.odd?'on':'')+'">'+name+'</span>')+tag(q)
}
function chain(q){
 const a=sorted(q)
 return period(q)+'<div>'+list(a,(n,i)=>{
  const left=+n.c-1===Number(a[i-1]?.c),right=+n.c+1===Number(a[i+1]?.c)
  return '<span class="'+(left?'linked ':'')+(left||right?'glow':'')+'">'+n.c+'</span>'
 })+'</div>'
}
function overlap(q,p){
 if(!p||+q.issue!==+p.issue+1)return period(q)+'<span>缺上期记录</span>'
 const hits=q.nums.filter(n=>p.nums.some(m=>m.c===n.c))
 return '<span>'+issue(p)+' → '+issue(q)+'</span><div>'+(hits.length?codes(hits):'无重码')+'</div>'
}
function heads(q){
 return period(q)+list([0,1,2,3,4],h=>'<span>'+textnums(q.nums.filter(n=>n.head===h))+'</span>')
}
function bands(q){
 return period(q)+list([0,1,2],k=>'<div>'+textnums(sorted(q).filter(n=>Math.min(2,Math.floor((+n.c-1)/16))===k))+'</div>')
}
function odd(q){
 return '<div class="byline">'+period(q)+'<span>单 '+count(q,'odd','单')+'　双 '+count(q,'odd','双')+'</span></div><div class="duo">'+list(['单','双'],s=>'<div><b>'+s+'</b>'+textnums(sorted(q).filter(n=>n.odd===s))+'</div>')+'</div>'
}
function total(q){
 const a=sorted(q),v=a.reduce((t,n)=>t+Number(n.c),0)
 return period(q)+'<b>'+v+'</b><span>'+a[6].c+' − '+a[0].c+' = '+(+a[6].c- +a[0].c)+'</span>'
}
const elements=[[4,5,12,13,26,27,34,35,42,43],[8,9,16,17,24,25,38,39,46,47],[1,14,15,22,23,30,31,44,45],[2,3,10,11,18,19,32,33,40,41,48,49],[6,7,20,21,28,29,36,37]]
const elementCount=q=>elements.map(ns=>q.nums.filter(x=>ns.includes(+x.c)).length)
function elementRow(q){
 return period(q)+elementCount(q).map((n,i)=>'<span class="metal'+i+'">'+'金木水火土'[i]+'<b>'+n+'</b></span>').join('')
}
function conflicts(q){
 const seen=new Set(q.nums.map(x=>x.z))
 return [...zodiac.slice(0,6)].map((z,i)=>[z,zodiac[i+6]]).filter(pair=>pair.every(z=>seen.has(z)))
}
function conflictRow(q){
 const pairs=conflicts(q)
 return period(q)+'<div>'+(pairs.map(pair=>'<b>'+pair.join('冲')+'</b>').join('')||(q.nums.some(n=>n.z==='—')?'待核对':'无相冲'))+'</div><strong>'+pairs.length+'组</strong>'
}

const sections=[
 
 ['element116','五行分布','七码 · 每行合计七个',elementRow],
 ['clash116','相冲生肖','同期开奖 · 相隔六位',conflictRow],



 ['half','半波单双','特码波色 × 单双',half],
 ['mix','七码波色','正码六位 + 特码一位',mix],
 ['size','大小四门','小 01–24　大 25–49',size],
 ['sumtab','合数单双','特码两位数字相加',sumtab],
 ['ends','头尾对照','十位为头 · 个位为尾',ends],
 ['heads','五头分码','按十位归类',heads,'<div class="columns"><span>期次</span><span>0头</span><span>1头</span><span>2头</span><span>3头</span><span>4头</span></div>'],
 ['same','正特同尾','金圈与特码同尾',same],

 ['bands','三区号码','按号码区间排列',bands,'<div class="columns"><span>期次</span><span>01–16</span><span>17–32</span><span>33–49</span></div>'],
 ['odd','单双分列','七码由小到大',odd],
 ['total','和值跨度','七码合计 · 最大减最小',total,'<div class="columns"><span>期次</span><span>和值</span><span>跨度</span></div>'],
 ['chain','连号追踪','相邻号码连线显示',chain],
 ['overlap','相邻期重码','连续两期共同出现',overlap]
]
return sections})()
const games=['xg','xa','hk']
const icons=['M3 11 12 3l9 8M5 10v11h5v-7h4v7h5V10','M3 10a9 9 0 1 1 1 7M3 4v6h6m3-3v6l4 2','M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15','M2 21h20M5 16V9m7 7V3m7 13v-5','M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0m-2 6 6 6M7 10h6m-3-3v6']
const silks=[
'<path fill="#ffc441" d="M8 3h3v36H8z"/><path fill="#fff" d="M11 4h29v21H11z"/><path fill="#102655" d="M11 4h7v7h-7zm14 0h7v7h-7zm-7 7h7v7h-7zm14 0h8v7h-8zm-21 7h7v7h-7zm14 0h7v7h-7z"/><path fill="#ffbf36" d="M2 37h16v3H2z"/>',
'<path fill="#ffbf36" d="M4 9h10l3 4h21v25H4z"/><path fill="white" d="M10 3h22l6 6v19H10z"/><path stroke="#254388" stroke-width="3" d="M15 11h15m-15 6h17"/><path fill="#f6ab17" d="M3 23h39l-5 15H4z"/><path stroke="#fff0a9" stroke-width="2" d="M5 25h33"/>',
'<path fill="#fff" d="M4 26h7v12H4zm12-5h7v17h-7zm12-6h7v23h-7z"/><path fill="none" stroke="#ffd055" stroke-width="3.5" d="m2 20 12-9 7 2L38 3m-10 0h10v9"/>',
'<path fill="#ffcc61" d="M4 10 13 4h16l10 6-5 11-4-3v20H12V18l-4 3z"/><path fill="#102855" d="M15 4q6 12 12 0z"/><path fill="#fff" d="m6 10 4-2 4 8-4 2zm30 0-4-2-4 8 4 2z"/><path fill="#172e69" d="M21 14 24 20l7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z"/>'
]
const shortcut=([label,url],i)=>`<a href="${url}"><svg viewBox="0 0 44 42" aria-hidden="true">${silks[i]}</svg><b>${label}</b></a>`
const panels=()=>[['三彩开奖','查看总览','#overview'],['赛马资料','逐期核对','#directory'],['生肖图鉴','号码对照',href('gallery')]]
const panelText=(title,tag)=>`<span>${title}　›</span>`
function emblem(i){
 const petals=Array.from({length:5},(_,k)=>'<path transform="rotate('+k*72+' 16 16)" d="M16 16 C12 13 9 6 14 5 Q16 4 16 6 Q18 4 20 6 C22 9 18 14 16 16Z"/>').join('')
 const lotus='<path d="M16 21Q8 14 16 5Q24 14 16 21 M14 21Q5 20 5 11Q11 11 14 21 M18 21Q21 11 27 11Q27 20 18 21 M7 22Q16 24 25 22Q16 29 7 22"/>'
 return '<svg class="crest" aria-hidden="true" viewBox="0 0 32 32"><circle cx="16" cy="16" r="15"/><circle cx="16" cy="16" r="13" fill="none" stroke="#ffe995" stroke-width="1"/><g fill="white">'+(i%2?lotus:petals+'<circle cx="16" cy="16" r="3" fill="#ffe033"/>')+'</g></svg>'
}
function figure(key){return emblem(({xg:0,xa:1,hk:2})[key])}
function renderNav(){
 $('games').innerHTML=join(games,k=>`<button data-game="${k}" aria-pressed="${k===key}">${figure(k)}${names[k]}</button>`)
 const links=[['首页',page==='home'?'#top':href('home')],['历史开奖',href('history')],['资料大全',(page==='home'?'':href('home'))+'#directory'],['总站走势',hub(key,'trend')],['号码图鉴',href('gallery')]]
 const logo=document.querySelector('.logo');logo.href=links[0][1];logo.style.transform='scaleX('+(logo.parentElement.clientWidth*.596/logo.offsetWidth)+')'
 $('dock').innerHTML=join(links,([label,url],i)=>`<a href="${url}" class="${({home:0,history:1,gallery:4})[page]===i?'active':''}"><svg viewBox="0 0 24 24"><path d="${icons[i]}"/></svg>${label}</a>`)
 if(page==='home'){
  $('quick').innerHTML=join(links.slice(1),shortcut)
  flip(slide)
 }
}
let slide=0,paused=matchMedia('(prefers-reduced-motion:reduce)').matches
function flip(i){
 slide=(i+3)%3
 const slides=panels()
 const [title,tag,url]=slides[slide]
 $('cover').className='s'+slide;$('cover').href=url
 $('cover').innerHTML=panelText(title,tag)
 $('dots').innerHTML=join(slides,([t],k)=>`<button aria-label="${t}" aria-pressed="${k===slide}" data-slide="${k}"></button>`)
 $('play').textContent=paused?'▶':'Ⅱ';$('play').setAttribute('aria-label',paused?'开始轮播':'暂停轮播')
}
if(page==='home'){
 let x=0,y=0
 $('cover').ontouchstart=e=>{x=e.touches[0].clientX;y=e.touches[0].clientY}
 $('cover').ontouchend=e=>{const dx=e.changedTouches[0].clientX-x;if(Math.abs(dx)>Math.max(35,Math.abs(e.changedTouches[0].clientY-y))){e.preventDefault();flip(slide-Math.sign(dx))}}
 $('dots').onclick=e=>{if(e.target.dataset.slide!=null)flip(+e.target.dataset.slide)}
 $('play').onclick=()=>{paused=!paused;flip(slide)}
 setInterval(()=>{if(!paused&&!document.hidden&&scrollY<innerHeight)flip(slide+1)},7500)
}
function tiles(r,mini){
 return join(r?.nums||Array(7).fill(null),(n,i)=>(i===6?(mini?'<button data-refresh>刷新</button>':'<i>+</i>'):'')+`<span class="${n?color(n):''}">${n?pad(n):'–'}<b>${n?sign(n,r.b):'–'}</b></span>`)
}
function renderPanel(rows){
 const r=rows[0]
 $('panel').innerHTML=`<div><b>${r?'第'+no(r)+'期':busy?'读取中':'暂无数据'}</b><a href="${href('history')}">往期记录 ›</a></div>${tiles(r,true)}`
 if(page!=='home')return
 $('timerName').textContent=names[key]+'开奖倒计时'
 const news=join(games,g=>{const q=tables[g]?.[0];return q?`<a href="${href('history',g)}">${names[g]} ${no(q)}期　特 ${sign(q.s,q.b)}${pad(q.s)}　◆　</a>`:''})
 $('ticker').innerHTML='<div><span>'+news+'</span><span aria-hidden="true">'+news+'</span></div>'
 $('overview').innerHTML=`<h2>三彩开奖<a href="${href('history')}">往期查询 ›</a></h2>`+join(games,g=>{
  const q=tables[g]?.[0]
  return `<section class="draw"><div><span>${names[g]}${q?'第<b>'+no(q)+'</b>期':busy?'读取中':'暂无记录'}</span><strong id="t-${g}"></strong><a href="${href('history',g)}">历史记录</a></div><div class="blocks">${tiles(q,false)}</div><div><span id="d-${g}"></span><button data-refresh>刷新</button></div>${old[g]?'<small>读取失败，'+(q?'保留上次记录':'等待更新')+'</small>':''}</section>`
 })
}
function tick(){
 const t=now()
 let need=false
 for(const g of games){
  const c=clock(g,t,config),r=tables[g]?.[0],due=t-c.last<2700000&&(!r?.t||r.t<c.last)
  need||=due
  if(page!=='home')continue
  const left=Math.ceil((c.next-t)/1000),parts=[Math.floor(left/3600),Math.floor(left/60)%60,left%60].map(pad)
  const date=cn(c.next),when=+date.slice(5,7)+'月'+ +date.slice(8,10)+'日 星期'+'日一二三四五六'[new Date(date).getUTCDay()]+' '+c.hm
  $('t-'+g).textContent=due?'核对中':parts.join(':')
  $('d-'+g).textContent=due?(g==='xg'?'21:30 开始 · 21:33 公布　等待结果':'计划 '+c.hm+'　等待完整结果'):(r&&r.t>=c.last&&r.y===year(c.next)?'第'+no({no:r.no+1})+'期 ':'下期 ')+(g==='xg'?+date.slice(5,7)+'/'+ +date.slice(8,10)+' 21:30开 · 21:33公布':when)
  if(g===key){
   $('slot').textContent=g==='xg'?'21:30 开始 · 21:33 公布':(due?'计划 '+c.hm:when)+'（北京时间）'
   const out=due?(g==='xg'?'等待结果':'等待完整结果'):join(parts,(v,i)=>'<b>'+v+'</b>'+(i<2?'<i>:</i>':''))
   if($('timer').innerHTML!==out)$('timer').innerHTML=out
  }
 }
 if(demo)return
 if(lastRelease&&t>=lastRelease){lastRelease=0;render()}
 if(need&&!document.hidden&&!busy&&t-wasDue>7000){wasDue=t;refresh()}
}

function picks(c,hits=[]){
 const group=['肖＋码','六肖十二码'].indexOf(c.name)+2
 const piece=(v,i)=>`<em class="${hits[i]?'yes':''}">${v.v.replace(/^主(?=.$)/,s=>c.name==='家野主三肖'?'':s)}</em>`
 if(group>=2)return `<div class="clusters">${join([0,1,2,3,4,5],k=>'<span>'+join(c.items.slice(k*group,k*group+group),(v,i)=>piece(v,k*group+i))+'</span>')}</div>`
 return `<div class="bits len${c.items.length}">${join(c.items,(v,i)=>(i===1&&c.name==='家野主三肖'?'<small>主</small>':'')+piece(v,i))}</div>`
}
function archiveCard(c,p,i){
 const money=typeof moneyLibrary==='function'
 const isPair=c.name==='肖＋码'
 const short=!money&&['单双＋二肖','单双＋三肖','平特一肖'].includes(c.name)
 const special=money&&i<7
 if(!isPair&&!special&&!short)return ''
 const open=detail.has(c.name)
 const heading=c.name==='肖＋码'?'肖+码':c.name==='九肖对照'?'精准九肖':c.name
 const brand=money?'钱多多':'香港赛马会',domain=money?'206602.com':'104401.com'
 const limit=isPair?8:c.name==='20码中特'||c.name==='五尾主三码'?3:5
 const previous=c.history.slice(0,open?30:limit)
 const pending={card:c,hits:[],waiting:true}
 const entries=isPair?[...previous.reverse(),pending]:c.name==='20码中特'?[pending,...previous]:[...previous,pending]
 function line({r,card,hits,ok,waiting,prior}){
  const issue=(waiting?p.label:no(r))+'期',code=waiting?'':sign(r.s,r.b)+pad(r.s)
  const state=waiting?(p.held?'待核对':'待开'):ok?'准':'错'
  const out=waiting?state:'开:'+code
  const val=k=>card.items[k]?.v||''
  const hilite=(str,k)=>hits[k]?`<mark>${str}</mark>`:str
  const text=k=>hilite(val(k),k)
  const items=card.items.map((_,k)=>text(k))
  const missing=waiting&&!c.preview
  const tip=waiting?'':`data-verdict="${ok?'hit':'miss'}" title="${r.id}期 · 取自${prior.id}期"`
  if(isPair){
   const half=k=>join([k,k+2,k+4],j=>text(j)+text(j+1)+((j-k)<4?'.':''))
   return `<tr ${tip}><td>${issue}</td><td>${missing?'资料不足':half(0)+'<br>'+half(6)}</td><td>${waiting?state:'开:<b>'+code+(ok?'中':'错')+'</b>'}</td></tr>`
  }
  const result=`<strong>${out}</strong>${waiting?'':`<i class="${ok?'good':'bad'}">${state}</i>`}`
  const wrap=(s,cls='')=>`<div class="ar-line ${cls}" ${tip}><span>${issue}:</span>${s}${result}</div>`
  if(missing)return wrap('<b>连续资料不足</b>')
  if(short){
   const single=c.name==='平特一肖'
   return wrap(`<b>${single?'平特一肖':'单双'}【${single?hilite(val(0)+val(0)+'肖',0):items.join('')}】</b>`)
  }
  if(i===0)return wrap(`<b>杀<span>【${hilite(val(0).slice(1,2),0)}】</span>肖—杀<span>【${hilite(val(1).slice(1,2),1)}】</span>尾</b>`)
  if(i===1)return wrap(`<b>› <span>${items.join('')}</span> ‹</b>`)
  if(i===2)return wrap(`<b>特码波色【<span>${items.join('＋')}</span>】</b>`)
  if(i===3)return wrap(`<b>平特一尾【<span>${hilite(val(0).slice(0,1).repeat(5),0)}</span>】</b>`)
  if(i===4)return `<section class="ar-20" ${tip}><div><span>${issue}:</span> 20码中特　${result}</div><div>${join(items,s=>'<b>'+s+'</b>')}</div></section>`
  if(i===5)return `<section class="ar-5" ${tip}>${join([0,1,2,3,4],j=>{
   const tails=Array.from({length:j+1},(_,k)=>val(3*k).slice(-1)).join('-')
   const part=items.slice(j*3,j*3+3)
   const pass=hits.slice(0,j*3+3).some(Boolean)
   return `<div><span>${issue}:</span><b>${'一二三四五'[j]}尾 <em>${tails}</em> / ${['三码','六码','九码','12码','15码'][j]}</b><strong>${part.join(' ')}</strong><i class="${pass?'good':'bad'}">${waiting?state:pass?'准':'错'}</i></div>`
  })}<small>${out}</small></section>`
  return `<div class="ar-half" ${tip}><span>${issue}:</span> 三个半头数【<b>${items.join(' - ')}</b>】<div>${result}</div></div>`
 }
 const content=join(entries,line)
 return `<article class="archive ${isPair?'ar-z6':short?'ar-short':'ar-money'}" id="pick${i}" data-name="${c.name}"><h3>${brand}【${heading}】 <span>${domain}</span></h3>
 ${isPair?'<table><colgroup><col style="width:20%"><col style="width:60%"><col style="width:20%"></colgroup><tbody>'+content+'</tbody></table>':content}
 ${open?`<p class="how">${c.how} 近 ${c.history.length} 期可核对，符合 ${c.history.filter(q=>q.ok).length} 期。${c.preview?'待核对资料取自 '+p.from.id+' 期。':''}</p>`:''}
 <div class="links"><button data-rule="${c.name}" aria-expanded="${open}">${open?'收起 ↑':'规则与回算记录 ↓'}</button><a href="#directory">返回目录 ↑</a></div></article>`
}

function block(c,p,i){
 const archive=archiveCard(c,p,i);if(archive)return archive
 const open=detail.has(c.name),played=c.history
 const type=['sun','jade','seal','sun','stamp','blue','jade','seal','gold','stamp','seal','jade','sun','gold','stamp','sun','jade','blue','seal','stamp','sun','gold','blue','jade'][i]
 return `<article id="pick${i}" class="pick ${type}" data-name="${c.name}"><h3><span>港马资料【${c.name}】</span><small>104401.com</small></h3>
 ${c.name.includes('家野')?'<div class="hint">家禽　牛马羊鸡狗猪　｜　野兽　鼠虎兔龙蛇猴</div>':''}
 <div class="pickrow pending"><span>${p.label}期</span>${c.preview?picks(c):'上期资料不足'}<strong>${p.held?'待核对':'待开'}</strong></div>
 ${join(played.slice(0,open?30:6),({r,card,hits,ok,prior})=>{
 const exact=hits.some((h,k)=>h&&/^\d\d$/.test(card.items[k].v))
 const result=!ok?'未中':c.scope==='七'?'中':/肖.*码/.test(c.name)?(exact?'码中':'肖中'):'中'
 return `<div class="pickrow" data-verdict="${ok?'hit':'miss'}" title="${r.id}期 · 取自${prior.id}期"><span>${no(r)}期</span>${picks(card,hits)}<strong>${c.scope==='七'?'全期':sign(r.s,r.b)+pad(r.s)}<i class="${ok?'hit':'miss'}">${result}</i></strong></div>`
 })||'<p class="empty">等待连续两期完整记录</p>'}
 ${open?`<p class="how">${c.how} 近 ${played.length} 期可核对，符合 ${played.filter(h=>h.ok).length} 期。${c.preview?'首行取自 '+p.from.id+' 期。':''}</p>`:''}
 <div class="links"><button data-rule="${c.name}" aria-expanded="${open}">${open?'收起 ↑':'规则与回算记录 ↓'}</button><a href="#directory">返回目录 ↑</a></div></article>`
}
function advert(k){
 const site=k%2?'11999911':'11666611'
 return `<a class="partner ad${k%2}" href="https://${site}.com/" target="_blank" rel="noopener noreferrer sponsored"><small>广告</small><strong>${site}<em>.com</em></strong><b>${site.slice(0,3)}开奖资料　›</b></a>`
}
function analyze(r){
 if(!r)return ''
 const s=r.s,z=sign(s,r.b),big=n=>n>24,ds=r.nums.filter(n=>odd(n)==='单').length,large=r.nums.filter(big).length
 return `<section id="analyze"><h2>${names[key]}第${no(r)}期 · 开奖分析<small>104401.com</small></h2><div class="feature">${z==='—'?'':portrait(z)}<div><b>特码　${z} ${pad(s)}</b><span>${wave(s)}波　${big(s)?'大':'小'}${odd(s)}　${s%10}尾</span></div><strong class="${color(s)}">${pad(s)}</strong></div><div class="ratio"><span>七码和值 <b>${r.nums.reduce((a,b)=>a+b)}</b></span><span>单双比 <b>${ds}∶${7-ds}</b></span><span>大小比 <b>${large}∶${7-large}</b></span></div></section>`
}
function books(rows){
 const p=phase(rows,now()),cards=library(rows,now()),ready=rows.filter(r=>r.t&&r.t+Ledger.delay<=now()).slice(0,10)
 lastRelease=p.held?p.until:0
 const rec=ready.map(r=>{const nums=r.nums.map(n=>({c:pad(n),color:wave(n),z:sign(n,r.b),head:Math.floor(n/10),tail:n%10,odd:odd(n),size:n<25?'小':'大',sum:Math.floor(n/10)+n%10}));return {issue:r.id,s:nums[6],nums,y:r.y,b:r.b}})
 const menus=[...cards.map((c,i)=>['pick'+i,c.name]),...moreSections.map(([id,name])=>[id,name]),['atlas','号码图鉴']]
 return `<div class="release"><b>${names[key]} ${p.label}期${p.held?'锁定':'待开'}</b><span>${p.held?(p.until?stamp(p.until)+' 起核对':'等待完整采集时间'):'开奖满 5 小时后核对'}</span></div>
 ${analyze(ready[0])}
 <section id="directory"><h2>资料大全<small>${names[key]} · 第${p.label}期</small></h2><div>${join(menus,([id,n],i)=>`<a href="#${id}"><b>${pad(i+1)}</b>${n}<i>›</i></a>`)}</div></section>
 <p class="note">按上期数据回算，黄标为符合项，默认仅看已命中记录，待开和待核对照常显示。「查看全部」可查未中记录。</p>
 ${join(cards,(c,i)=>block(c,p,i)+([3,10,17,23].includes(i)?advert([3,10,17,23].indexOf(i)):''))}

 <div id="materials">${join(moreSections,([id,label,sub,render,extra=''])=>`<section id="${id}"><h2>${label}<small>${sub}</small></h2>${extra}${join(rec.slice(0,6),(q,k)=>`<div class="entry">${id==='element116'&&(q.y!==2026||q.b!==6)?q.issue+' 期五行表待核对':render(q,rec[k+1])}</div>`)||'<p class="empty">等待资料开放</p>'}<a class="back" href="#directory">↑ 返回资料大全</a></section>`)}</div>
 <div id="atlas">${ready.length?gallery(ready):'等待资料开放'}</div>`
}


if(page==='home'){
 let queued=false
 function follow(){
  queued=false
  const passed=id=>$(id)&&$(id).getBoundingClientRect().top<=Math.max(100,innerHeight*.23)
  const active=passed('atlas')?4:passed('directory')?2:0
  Array.from($('dock').children).forEach((a,i)=>a.classList.toggle('active',i===active))
 }
 window.addEventListener('scroll',()=>{if(!queued){queued=true;requestAnimationFrame(follow)}},{passive:true})
 window.addEventListener('hashchange',()=>{if(location.hash==='#top')scrollTo(0,0)})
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
 const fp=JSON.stringify([key,tables,config,old,mode,size,lookup,highlight,tr,[...detail],phase(rows,now())?.held,phase(rows,now())?.label,busy&&!rows.length])
 if(fp===screenKey){updateState();return}
 screenKey=fp
 const auditOpen=$('audit')?.open
 const keep=document.activeElement?.id==='query',pos=window.scrollY
 renderNav();updateState();renderPanel(rows)
 $('main').innerHTML=rows.length?({home:books,history:historyPage,gallery})[page](rows):''
 if(page==='home')for(const section of $('main').querySelectorAll('article[id^=pick]')){
  attachResultView(section,key,section.querySelectorAll('[data-verdict],.pickrow.pending'),row=>{
   if(row.dataset.verdict==='hit')return true
   if(row.dataset.verdict==='miss')return false
  })
 }
 if(keep&&$('query'))$('query').focus({preventScroll:true})
 if(auditOpen&&$('audit'))$('audit').open=true
 if(pos)window.scrollTo(0,pos)
 tick()
}

const roots=['/data/','https://raw.githubusercontent.com/BYD666-WQ/xingchen-caixun/gh-pages/data/','https://cdn.jsdelivr.net/gh/BYD666-WQ/xingchen-caixun@gh-pages/data/']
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
  get('manual-draw',v=>parse('xg',v,null,now()).length).then(v=>{adopt('xg',v);render()}),
  get('draw',v=>['hk','xa'].some(k=>parse(k,v,null,now()).length)).then(async v=>{
   await timerRequest
   for(const k of ['hk','xa']){
    adopt(k,v)
    if(!old[k])source[k]=v
   }
   render()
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
  if(!demo)history.replaceState(null,'',page==='history'?'./history.html?game='+key:href(page));window.scrollTo(0,0)
 }else if(a.curve)tr=a.curve
 else if(a.cat){mode=a.cat;detail.clear()}
 else if(a.size)size=a.size==='全部'?9999:+a.size
 else if(a.sign)highlight=highlight===a.sign?'':a.sign
 else if(a.rule){if(detail.has(a.rule))detail.delete(a.rule);else detail.add(a.rule)}
 else return
 const pin=b.closest('article'),y=pin?.getBoundingClientRect().top
 render()
 if(pin){const item=[...document.querySelectorAll('article')].find(c=>c.dataset.name===a.rule);if(item)window.scrollBy(0,item.getBoundingClientRect().top-Math.max(y,55))}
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
   const here=document.querySelector('script[data-build]')?.src.match(/\?v=(\d+)/)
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
render()
refresh().then(()=>{
 if(location.hash.length>1)requestAnimationFrame(()=>$(location.hash.slice(1))?.scrollIntoView())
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
