/* 只控制资料公布时间。号码展示和历史查询独立读取。 */
(function(){
 const delay=5*3600000,keys=['xg','xa','hk','mo']
 let clock={},busy=null
 function sync(){
  if(busy)return busy
  busy=fetch('/issue-clock.json?t='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(7000)}).then(r=>r.ok?r.json():null).then(d=>{
   if(!d||!d.xa||!d.hk)return
   clock=d
  }).catch(()=>{}).finally(()=>{busy=null})
  return busy
 }
 function published(q,key){
  if(key==='xa'||key==='hk')return Number(clock[key]?.[q.issue])||0
  const t=Number(q.time)||Date.parse(q.publishedAt||'')
  return Math.max(t||0,Date.parse(q.visibleFrom||'')||0)
 }
 function split(source,mode,now=Date.now()){
  const key=typeof mode==='number'?keys[mode]:mode
  const rows=source.filter(q=>q&&/^\d{1,10}$/.test(q.issue)&&q.nums?.length===7)
  const ready=[],held=[]
  for(const q of rows){
   const start=published(q,key)
   if(start>0&&now>=start+delay)ready.push(q)
   else held.push(q)
  }
  const last=rows[0],start=last&&published(last,key)
  const waiting=!!last&&(!start||now<start+delay)
  const next=last?(waiting?+last.issue:+last.issue+1):0
  const label=next?String(next).slice(-3).padStart(3,'0')+'期':'下期'
  const until=start?new Date(start+delay+28800000).toISOString():''
  const status=waiting?(until?until.slice(5,10)+' '+until.slice(11,16)+' 公布':'等待核对时间'):'待开'
  return {ready,waiting,next,label,status,when:start?start+delay:0}
 }
 function pending(p,caption){
  const el=document.createElement('div')
  el.className='period-next'
  el.innerHTML='<b>'+p.label+'</b><span>'+caption+'</span><strong>'+p.status+'</strong>'
  return el.outerHTML
 }
 window.Periods={sync,split,pending}
 sync()
})()
