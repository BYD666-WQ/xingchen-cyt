/* Independent of the DOM. All release times are absolute milliseconds. */
(function (global) {
'use strict'
const delay=18000000,day=86400000,zone=28800000
const names={hk:'香港',xg:'新港',xa:'新澳'}, cycle='鼠牛虎兔龙蛇马羊猴鸡狗猪',pad=v=>String(v).padStart(2,'0')
const slots={hk:['21:30',[2,4,6]],xg:['21:30'],xa:['21:30']}
const cn=t=>new Date(t+zone).toISOString(),stamp=t=>cn(t).slice(5,19).replace('T',' '),year=t=>+cn(t).slice(0,4)
const red=[1,2,7,8,12,13,18,19,23,24,29,30,34,35,40,45,46],blue=[3,4,9,10,14,15,20,25,26,31,36,37,41,42,47,48]
const wave=n=>red.includes(n)?'红':blue.includes(n)?'蓝':'绿', all=Array.from({length:49},(_,i)=>i+1)
const wx=[[4,5,12,13,26,27,34,35,42,43],[8,9,16,17,24,25,38,39,46,47],[1,14,15,22,23,30,31,44,45],[2,3,10,11,18,19,32,33,40,41,48,49],[6,7,20,21,28,29,36,37]]
function time(x){
 if(typeof x!=='string'||!/^20\d\d-\d\d-\d\d[T ]\d\d:\d\d(:\d\d(\.\d{1,9})?)?(Z|[+-]\d\d:\d\d)?$/.test(x))return 0
 const v=x.replace(' ','T').replace(/(\.\d{3})\d+/, '$1'),d=Date.parse(v.slice(0,10)+'T00:00:00Z')
 if(!d||new Date(d).toISOString().slice(0,10)!==v.slice(0,10))return 0
 return Date.parse(v+(/(Z|[+-]\d\d:\d\d)$/.test(v)?'':'+08:00'))||0
}
function clock(key,now,config){
 const [base,week]=slots[key],s=config?.drawTimes?.[({xg:'newhk',xa:'newmo',hk:'hk'})[key]]
 const ok=/^([01]\d|2[0-3]):[0-5]\d$/.test(s?.time)&&Array.isArray(s.days)&&s.days.length&&s.days.every(x=>Number.isInteger(x)&&x>=0&&x<7)
 const hm=key==='xg'?(config?.newhkCountdownTime||base):ok?s.time:base,days=ok?s.days:week,[h,m]=hm.split(':').map(Number)
 let last,next
 for(let i=-8;i<=8;i++){
  const a=(Math.floor((now+zone)/day)+i)*day-zone+(h*60+m)*60000
  if(days&&!days.includes(new Date(a+zone).getUTCDay()))continue
  if(a<=now)last=a;else{next=a;break}
 }
 return {last,next,hm}
}
function parse(key,json,clocks,now=Date.now()){
 if(!Object.hasOwn(names,key))return []
 const xg=key==='xg'
 const src=xg?json?.history:json?.games?.find?.(g=>g.rule===(key==='hk'?'HongKong':'Macau'))?.history
 const result=new Map(),bad=new Set()
 if(!Array.isArray(src)||json?.ok===false||json?.test===true||json?.isTest===true)return []
 for(const r of src){
  if(!r||r.test||r.isTest||/test|demo|测试/i.test(r.status))continue
  const id=String(r.issue)
  if(!/^\d{1,10}$/.test(id)||!+id)continue
  const pub=time(r.publishedAt),vis=time(r.visibleFrom)
  if(xg&&(!pub||!vis)||r.publishedAt&&!pub||r.visibleFrom&&!vis||Math.max(pub,vis)>now)continue
  const first=Number(clocks?.[key]?.[id]),recorded=Number.isSafeInteger(first)&&first>946684800000&&first<4102444800000?first:0
  if(recorded>now)continue
  const t=xg?Math.max(pub,vis):recorded
  const y=id.length>=7?+id.slice(0,4):t?year(t):0
  if(!y||y>year(now)||y<2000||xg&&id.length>=7&&year(t)!==y)continue
  const no=id.length>=7?+id.slice(4):+id
  if(!no)continue
  const codes=Array.isArray(r.nums)?r.nums.map(v=>v?.c):[]
  const zs=(Array.isArray(r.nums)?r.nums.map(v=>v?.z):[])
  if(codes.length!==7||codes.some(v=>!/^\d{1,2}$/.test(v)||+v<1||+v>49)||new Set(codes.map(Number)).size!==7)continue
  const signs=zs.map(z=>String(z||'').replace(/[龍馬雞豬]/g,c=>({龍:'龙',馬:'马',雞:'鸡',豬:'猪'})[c]))
  const bases=new Set(codes.flatMap((n,i)=>signs[i]?.length===1&&cycle.includes(signs[i])?[(cycle.indexOf(signs[i])+(+n)-1)%12]:[]))
  const b=bases.size===1?[...bases][0]:null
  const row={key,y,id,no,t,pub,vis,b,nums:codes.map(Number)}
  row.s=row.nums[6];row.uid=key+'-'+y+'-'+no
  if(result.has(row.uid)){
   const q=result.get(row.uid)
   if(String(q.nums)!==String(row.nums)||q.b!==b)bad.add(row.uid)
   else q.t=Math.max(q.t,t)
  }else result.set(row.uid,row)
 }
 return [...result.values()].filter(v=>!bad.has(v.uid)).sort((a,b)=>b.y-a.y||b.no-a.no)
}
// The last scheduled draw in Beijing precedes 001, including a leap year's 366.
function lastOfYear(r){
 if(!r?.t||year(r.t)!==r.y)return false
 if(r.key==='hk')return year(clock(r.key,r.t).next)===r.y+1
 return cn(r.t).slice(5,10)==='12-31'&&r.no===(new Date(Date.UTC(r.y,1,29)).getUTCDate()===29?366:365)
}
function follows(r,prior){
 if(!r||!prior||r.key!==prior.key||!prior.t||r.t<=prior.t)return false
 if(r.y===prior.y)return r.no===prior.no+1
 return r.y===prior.y+1&&r.no===1&&lastOfYear(prior)&&
  (r.key==='hk'||cn(r.t).slice(5,10)==='01-01')
}
function phase(rows,now=Date.now()){
 const top=rows[0]
 if(!top)return null
 const until=top.t?top.t+delay:0,held=!until||now<until
 const rollover=!held&&lastOfYear(top)
 const number=held?top.no:rollover?1:top.no+1
 const gap=!held&&!rollover&&year(now)>top.y
 const label=gap?'下':String(number).padStart(3,'0')
 const target=held?top.id:String(top.id).length>=7?(top.y+Number(rollover))+label:number
 return {held,until,label,target,gap,from:held?rows[1]:top,top}
}
const sign=(n,b)=>b==null?'—':cycle[(b+49-n)%12],odd=n=>n%2?'单':'双',wild='鼠虎兔龙蛇猴',domestic='牛马羊鸡狗猪'
const distinct=(a,n,fill=[])=>[...new Set([...a,...fill])].slice(0,n)
function generate(before){
 if(!before)return []
 const {b,nums:a,s}=before,z=n=>sign(n,b),list=a.map(z),zod=distinct(list,12,cycle),pick=n=>zod.slice(0,n)
 const cards=[],token=(v,test)=>({v,test}),add=(cat,name,how,items,scope='特')=>cards.push({cat,name,how,items,scope})
 const zt=(v,p='')=>token(p+v,n=>z(n)===v),nt=v=>token(pad(v),n=>v===n)
 const tail=s%10,tails=n=>Array.from({length:n},(_,k)=>(tail+k)%10),tt=t=>token(t+'尾',n=>n%10===t)
 const outside=str=>[...zod].filter(x=>str.includes(x))
 const codesOf=x=>all.filter(v=>z(v)===x)
 if(b!=null){
  for(const [name,lead,len] of [['单双＋二肖',a[0],2],['单双＋三肖',s,3]]){
   const group=odd(lead),other=zod.filter(x=>odd(codesOf(x)[0])!==group).slice(0,len)
   add('肖码',name,'取上期'+(len===2?'首码':'特码')+'的单双，从相反组依次补不同生肖。任一项符合即中。',[token(group+'数',n=>odd(n)===group),...other.map(v=>zt(v,'＋'))])
  }
  const isWild=wild.includes(list[0]),group=isWild?wild:domestic,gName=isWild?'野兽':'家禽'
  const gt=token(gName,n=>group.includes(z(n)))
  add('肖码','家野主三肖','按上期首肖定组。组内前三个不同生肖为主肖，组名与主肖可同时标记。',[gt,...outside(group).slice(0,3).map(x=>zt(x,'主'))])
  add('肖码','家野＋三肖','按上期首肖定组，再从另一组补三个不同生肖。',[gt,...outside(isWild?domestic:wild).slice(0,3).map(x=>zt(x,'＋'))])
  add('肖码','一肖主一码','以上期首个生肖为主肖，首码为主码，分项核对。',[zt(list[0]),nt(a[0])])
  for(const [name,count] of [['肖＋码',1],['六肖十二码',2]]){
   const pieces=[]
   for(const x of pick(6)){
    const options=codesOf(x),i=Math.max(0,options.indexOf(a.find(n=>z(n)===x)))
    pieces.push(zt(x),...Array.from({length:count},(_,j)=>nt(options[(i+j)%options.length])))
   }
   add('肖码',name,'按上期出号顺序取六个不同生肖，缺肖按生肖表补足。每肖从首个对应号码起循环取'+count+'码，生肖与号码分别标记。',pieces)
  }
  for(const [title,size] of [['七肖布阵图',7],['九肖围猎',9],['五肖争锋',5],['四肖回春',4],['连肖三杰',3]])
   add('生肖',title,'按上期出号顺序去重取肖，不足按鼠至猪补齐。核对本期特肖。',pick(size).map(x=>zt(x)))
  const next=cycle[(cycle.indexOf(z(s))+1)%12]
  for(const [name,set] of [['平特一肖',[next]],['平特双肖',[z(s),next]]])
   add('生肖',name,'以上期特肖为起点，'+(set.length===1?'取下一个生肖。':'取本肖和下一个生肖。')+'按本栏约定核对第七位。',set.map(x=>zt(x)))
 }
 const pair=[wave(s),wave(s)==='红'?'蓝':'红']
 add('波尾','主防一波','上期特波为主，红配蓝、蓝绿配红。分别核对两种波色。',pair.map((x,i)=>token((i?'防':'主')+x,n=>wave(n)===x)))
 add('波尾','精选双波','按上期出号顺序取两种不同波色，不足按红蓝绿补齐。',distinct(a.map(wave),2,'红蓝绿').map(x=>token(x+'波',n=>wave(n)===x)))
 add('波尾','精选三头','取上期前三个不同十位，不足按 0 至 4 补齐。01 到 09 是 0 头。',distinct(a.map(v=>Math.floor(v/10)),3,[0,1,2,3,4]).map(v=>token(v+'头',n=>Math.floor(n/10)===v)))
 add('波尾','精选七尾','按上期出号顺序取七个不同个位，不足从 0 尾开始补齐。',distinct(a.map(v=>v%10),7,[0,1,2,3,4,5,6,7,8,9]).map(tt))
 for(const [k,name] of ['平特一尾','平特双尾','平特三尾'].entries())add('波尾',name,'以上期特码个位起顺取，9 之后回到 0，核对本期特码个位。',tails(k+1).map(tt))
 add('波尾','斩尾三刀','排除上期特码个位及后两个尾数，仅显示保留的七尾。',[0,1,2,3,4,5,6,7,8,9].filter(x=>!tails(3).includes(x)).map(tt))
 add('号码','来财十六码','循环读取上期七码，第 k 项从 0 开始加 3k，超过 49 回绕，跳过重复值直到取满 16 码。',distinct(Array.from({length:343},(_,k)=>(a[k%7]+3*k-1)%49+1),16).map(nt))
 add('号码','前二码复现','取上期前两个正码，与本期全部七个号码逐一比对。',a.slice(0,2).map(nt),'七')
 return cards
}
function judge(card,r){
 const hits=card.items.map(x=>card.scope==='七'?r.nums.some(x.test):x.test(r.s))
 return {hits,ok:hits.some(Boolean)}
}
function review(rows,now=Date.now()){
 return rows.flatMap((r,i)=>{
  const prev=rows[i+1]
  if(!prev||!follows(r,prev)||prev.b==null||prev.b!==r.b||!prev.t||prev.t>=r.t||r.t+delay>now)return []
  const signs=prev.nums.slice(0,3).map(n=>sign(n,prev.b)),group=odd(prev.s),codes=prev.nums.slice(0,6)
  return [{r,prev,signs,group,codes,parityOK:group===odd(r.s)||signs.includes(sign(r.s,r.b)),codeOK:codes.includes(r.s)}]
 })
}
function library(rows,now=Date.now()){
 const p=phase(rows,now);if(!p)return []
 const works=new Map(),cache=r=>{if(!works.has(r.uid))works.set(r.uid,generate(r));return works.get(r.uid)}
 const pairs=rows.flatMap((r,i)=>{
  const prior=rows[i+1]
  if(!prior||!follows(r,prior)||prior.b!==r.b||!prior.t||!r.t||r.t<=prior.t||r.t+delay>now)return []
  return [{r,prior,cards:cache(prior)}]
 })
 const base=p.from
 const valid=!p.gap&&base&&base.t&&base.t+delay<=now&&(!p.held||(follows(p.top,base)&&base.b===p.top.b))
 const master=valid?cache(base):pairs[0]?.cards||[]
 return master.map((c,i)=>({...c,preview:!!valid,history:pairs.flatMap(({r,prior,cards})=>{
  const card=cards.find(a=>a.name===c.name)
  return card?[{r,prior,card,...judge(card,r)}]:[]
 })}))
}
const api={follows,names,time,year,clock,phase,generate,judge,parse,library,review,sign,stamp,pad,cn,delay,wave,wx,all,cycle,odd}
if(typeof module==='object')module.exports=api;else global.Ledger=api
})(globalThis)
