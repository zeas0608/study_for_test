'use strict'
// Each stage owns a queue. Only misses move to the next pass.
const drillKey='systan:recall:1'
let drill=JSON.parse(localStorage.getItem(drillKey)||'null'), active=false, tick, since, shown, live=false
function persist(){
 try{localStorage.setItem(drillKey,JSON.stringify(drill))}
 catch{state('途中保存できません')}
}
function deckPlan(ids){
 const sets=[],plan=[]
 for(let i=0;i<ids.length;i+=10)sets.push(ids.slice(i,i+10))
 let mid=Math.ceil(sets.length/2)
 sets.forEach((batch,i)=>{
  plan.push({name:'SET '+(i+1),ids:batch,read:true})
  if(i+1===mid)plan.push({name:'前半復習',ids:ids.slice(0,mid*10)})
  if(i+1===sets.length&&i+1>mid)plan.push({name:'後半復習',ids:ids.slice(mid*10)})
 })
 if(sets.length>mid)plan.push({name:'統合復習',ids})
 return plan
}
function beginDrill(review=false){
 let lo=+$('#lo').value,hi=+$('#hi').value
 if(!review&&(!Number.isInteger(lo)||!Number.isInteger(hi)||lo<1||hi>2027||hi<lo))return alert('1〜2027の範囲で開始・終了番号を指定してください')
 const ids=words.filter(w=>review?due(w):!w.id.startsWith('M')&&+w.id>=lo&&+w.id<=hi).map(w=>w.id)
 if(!ids.length)return alert('復習期限の単語はありません')
 if(drill&&!drill.done&&!confirm('途中のコースを入れ替えますか？ 回答履歴は残ります。'))return
 drill={ids,review,plan:[{name:review?'今日の復習':'仕分け',ids}],stage:0,misses:[],trials:0,hits:0,totalMs:0,fast:0,errors:{},seconds:0}
 setupPass(ids,false);resumeDrill()
}
function setupPass(ids,read){
 Object.assign(drill,{queue:read?[...ids]:shuffle([...ids]),read,i:0,reps:0,misses:[],ready:true,result:null})
 persist()
}
function advanceDrill(){
 let d=drill
 d.result=null
 if(++d.i<d.queue.length)return
 if(d.read){setupPass(d.queue,false);return}
 if(d.stage===0){
  d.initial=d.ids.length-d.misses.length
  d.plan.push(...deckPlan(d.misses),{name:'最終確認',ids:d.ids})
 }else if(d.misses.length){
  setupPass(d.misses,true);return
 }
 d.stage++
 let passed=d.plan[d.stage-1]
 d.last=passed.name+' 完了 · '+passed.ids.length+'語'+(passed.read?' / '+Math.floor(d.seconds/60)+'分'+Math.floor(d.seconds%60)+'秒':'')
 let stage=d.plan[d.stage]
 if(!stage){d.done=true;return}
 d.seconds=0
 setupPass(stage.ids,!!stage.read)
}
function recordRecall(ok){
 let d=drill,r=d.result
 if(!r||r.graded)return
 r.graded=true
 let id=d.queue[d.i]
 ok=!!ok&&r.inTime
 if(!ok){d.misses.push(id);d.errors[id]=(d.errors[id]||0)+1}
 else{d.hits++;d.totalMs+=r.ms;if(r.ms<=1000)d.fast++}
 d.trials++
 save({id,d:day(),ok,m:0,time:Math.round((r.ms+d.readMs)/1000),review:d.review,recall:r.ms,phase:d.plan[d.stage].name})
 d.readMs=0
 advanceDrill()
}
function drillHome(){
 let n=days[day()]?.fresh||0,d=drill,dueCount=words.filter(due).length
 let start=d?.done&&!d.review&&+d.ids.at(-1)<2027?+d.ids.at(-1)+1:1
 main.innerHTML=`<div class=hero><div class=row><b>⚡ Lv.${1+Math.floor(xp/500)}　${xp} XP</b><b>🔥 ${streak()}日連続</b></div>
 <h2>完全暗記モード</h2>今日の新規学習　${n} / ${opt.goal} 語 ${bar(n,opt.goal)}
 ${d&&!d.done?'<p>'+esc(d.plan[d.stage].name)+' · '+(d.i+1)+' / '+d.queue.length+'語</p>'+btn('続きから再開 →','resumeDrill()','full'):d?.done?btn('前回の結果を見る','resumeDrill()'):''}</div>
 <section><h3>英語を見て、2秒で意味を答える</h3>
 <p>仕分けで迷った語だけを10語ずつ音読。前半・後半を復習して、最後は全範囲を確認しよう。</p>
 <div class=row><label>開始 <input id=lo type=number min=1 max=2027 value="${start}"></label>〜<label>終了 <input id=hi type=number min=1 max=2027 value="${Math.min(2027,start+99)}"></label></div>
 ${btn('仕分けから始める →','beginDrill()','go full')}</section>
 ${grid(btn('今日の復習 · '+dueCount+'語','beginDrill(true)')+btn('自由学習 →','page(4)'))}
 <p><small>途中のコースはこの端末に自動保存。学習記録は従来の分析に反映されます。</small></p>`
}
function accountTime(){
 if(!since)return
 let now=performance.now(),elapsed=now-since
 drill.seconds+=elapsed/1000
 if(drill.read)drill.readMs=(drill.readMs||0)+elapsed
 since=now
}
function stopClock(){
 clearInterval(tick);accountTime();since=null;live=false
}
function pauseDrill(){
 if(!active)return
 if(live)revealRecall(false)
 stopClock();active=false;persist()
}
function resumeDrill(){
 active=true;q=null
 const available=new Set(words.map(w=>w.id))
 if(drill.ids.some(id=>!available.has(id))){active=false;return alert('先に不足している単語を取り込んでください')}
 renderDrill()
}
function clockText(){
 let s=Math.floor(drill.seconds)
 return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')+(drill.plan[drill.stage].read?' / 5:00':'')
}
function renderDrill(){
 stopClock();persist();window.speechSynthesis?.cancel()
 let d=drill,stage=d.plan[d.stage]
 window.scrollTo(0,0)
 if(d.done){
 main.innerHTML=`<div class="hero pop"><h2>🏆 ${d.ids.length}語クリア！</h2>仕分け正解　${d.initial} / ${d.ids.length} 語<p>正解時の平均　${(d.totalMs/d.hits/1000).toFixed(2)}秒<br>1秒以内の正解　${d.fast} / ${d.hits} 回<br>再学習した語　${Object.keys(d.errors).length}語</p>${btn('ホームへ','page()')}</div>`
 return
 }
 let w=words.find(x=>x.id===d.queue[d.i])
 let head=`<div class=row><b>${stage.name} · ${d.read?'音読':'即答テスト'}</b>${btn('中断','page()')}</div>`
 if(d.ready){
 main.innerHTML=head+`<p>${d.last||''}</p><div class=hero><b>${d.queue.length}語</b><h2>${d.read?'1語ずつ3回音読':'2秒で意味を思い出そう'}</h2>
 <p>${d.read?'英語と訳を声に出したら、1回ずつタップ。':'意味が浮かんだらすぐにタップ。表示された訳と比べて自己採点しよう。時間切れは自動で×。'}</p>
 ${stage.read?'<p>1セットの目安は5分。超えても続けられます。</p>':''}
 ${btn(d.read?'音読を始める':'テスト開始','startPass()','full')}</div>
 <section><h3>学習コース</h3>${d.plan.map((p,i)=>'<article>'+(i<d.stage?'✓ ':i===d.stage?'▶ ':'🔒 ')+p.name+'　'+p.ids.length+'語</article>').join('')}${!d.stage?'<p>仕分け後にセットを作成します。</p>':''}</section>`
 return
 }
 let r=d.result
 main.innerHTML=head+`<section id=drill><div class=row><b>${d.i+1} / ${d.queue.length}語</b><span id=clock>${clockText()}</span></div>${bar(d.i,d.queue.length)}
 <div id=pace></div><div class=word lang=en>${esc(w.en)}</div><div id=controls></div></section>`
 let controls=$('#controls')
 if(d.read){
 controls.innerHTML=`<div class=meaning>${esc(w.ja)}</div><p>${btn('▶ 発音','pronounceDrill()')}　${btn('訳を隠す','toggleMeaning(this)')}</p>
 <p>${'●'.repeat(d.reps)+'○'.repeat(3-d.reps)}</p>${btn('音読した　'+d.reps+' / 3','readOnce()','go full')}
 <p>${d.errors[w.id]>=3?'英語と意味をセットにして、ゆっくり言ってみよう。':'3回で次の単語へ進みます。'}</p>`
 }else if(r){
 controls.innerHTML=`<div class=meaning>${esc(w.ja)}</div><p>${r.inTime?(r.ms/1000).toFixed(2)+'秒 · 意味は合っていた？':r.timeout?'× 時間切れ · 復習に追加':'× 復習に追加'}</p>${r.inTime?grid(btn('← 違った','submitRecall(false)','bad')+btn('合っていた →','submitRecall(true)','good')):btn('次へ →','submitRecall(false)','go full')}`
 return
 }else{
 controls.innerHTML=btn('意味が浮かんだ','revealRecall(true)','go full')+btn('わからない','revealRecall(false)','full')
 $('#pace').innerHTML='<b id=left>2.00 秒</b><div id=strip></div>'
 live=true
 }
 since=shown=performance.now()
 tick=setInterval(()=>{
  accountTime();$('#clock').textContent=clockText()
  if(live){
   let left=2000-(performance.now()-shown)
   if(left<=0)return revealRecall(false,true)
   $('#left').textContent=(left/1000).toFixed(2)+' 秒'
   $('#strip').style.cssText='width:'+left/20+'%;background:'+(left>1000?'#12bb89':left>500?'#e9a91b':'#ed4664')
  }
 },40)
}
function startPass(){drill.last=null;drill.ready=false;drill.readMs??=0;renderDrill()}
function pronounceDrill(){
 if(!window.speechSynthesis)return alert('音声非対応')
 let u=new SpeechSynthesisUtterance(words.find(w=>w.id===drill.queue[drill.i]).en)
 u.lang='en-US';speechSynthesis.cancel();speechSynthesis.speak(u)
}
function toggleMeaning(b){let el=$('.meaning');el.hidden=!el.hidden;b.textContent=el.hidden?'訳を見る':'訳を隠す'}
function readOnce(){
 stopClock()
 if(++drill.reps===3){drill.reps=0;advanceDrill()}
 renderDrill()
}
function revealRecall(yes,timeout=false){
 if(!live)return
 let ms=performance.now()-shown
 stopClock()
 drill.result={ms:Math.min(2000,ms),inTime:yes&&ms<=2000,timeout:timeout||ms>2000}
 renderDrill()
}
function submitRecall(ok){recordRecall(ok);renderDrill()}
document.addEventListener('keydown',e=>{
 if(!active||e.repeat||e.isComposing||drill.done||![' ','Enter','ArrowLeft','ArrowRight'].includes(e.key))return
 e.preventDefault()
 if(drill.ready)return startPass()
 if(drill.read)return readOnce()
 if(live)return revealRecall(e.key!=='ArrowLeft')
 if(!drill.result.inTime||e.key.startsWith('Arrow'))submitRecall(e.key==='ArrowRight')
})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&active)page()})
window.addEventListener('pagehide',()=>{if(active)page()})
