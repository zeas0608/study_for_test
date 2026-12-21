'use strict'
const $=s=>document.querySelector(s), main=$('main'), key='systan1', day=()=>Math.floor((Date.now()+32400000)/86400000), date=d=>new Date(d*86400000).toISOString().slice(5,10)
const seed=`follow|後を追う|follower|pursue|Please ___ the signs.
consider|よく検討する|consideration|weigh|We should ___ both routes.
increase|増加させる|increasingly|raise|They plan to ___ capacity.
expect|予想する|expectation|anticipate|I ___ rain tonight.
decide|決める|decision|determine|We must ___ by noon.
develop|開発する|development|create|We ___ flight simulators.
provide|提供する|provider|supply|We ___ free maps.
continue|続ける|continuation|carry on|Please ___ your work.
include|含める|inclusion|incorporate|Please ___ your name.
remain|そのままでいる|remaining|stay|Please ___ seated.
reach|到達する|reachable|get to|Can we ___ the gate in time?
allow|許す|allowance|permit|They ___ small bags.
force|強いる|forceful|compel|Do not ___ a decision.
offer|申し出る|offering|propose|May I ___ some help?
realize|気づく|realization|recognize|I now ___ my error.
suggest|提案する|suggestion|recommend|I ___ an earlier flight.`.split('\n').map((line,i)=>{let [en,ja,der,syn,phrase]=line.split('|');return {id:String(i+1),en,ja,der,syn,phrase,pos:'動詞'}})
const modes=['英→日 カード','日→英 カード','英→日 4択','日→英 4択','スペル記述','音声→意味','音声→スペル','フレーズ穴埋め','実力診断'], chapters=['全章','Basic','Essential','Advanced','Final','多義語'],chapter=id=>id.startsWith('M')?5:1+(id>600)+(id>1200)+(id>1700)
let db=JSON.parse(localStorage.getItem(key)||'{}'),words,stats,opt,xp,days,combo,best,flags,events,tab=0,q,timer
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const btn=(name,action,cls='')=>'<button class="'+cls+'" onclick="'+action+'">'+name+'</button>', grid=s=>'<div class=grid>'+s+'</div>',bar=(n,m)=>'<progress value="'+n+'" max="'+(m||1)+'"></progress>',choose=(id,list,v)=>'<select id="'+id+'">'+list.map((x,i)=>'<option value="'+i+'" '+(i==v?'selected':'')+'>'+x+'</option>').join('')+'</select>'
function rebuild(){
 let dict=Object.fromEntries([...coreWords,...seed].map(w=>[w.id,w]))
 stats={};days={};flags={};opt={goal:50};events=[];xp=combo=best=0
 for(let e of Object.values(db).sort((a,b)=>a.t-b.t||a.uid.localeCompare(b.uid))){
 if(e.words){for(let w of e.words)dict[w.id]=w;continue}
 if(e.opt){Object.assign(opt,e.opt);continue}
 if(e.star!=null){flags[e.id]=e.star;continue}
 let {id,d,ok,m}=e,s=stats[id]??={lv:0,n:0,bad:0},a=days[d]??={fresh:0,n:0,ok:0,time:0}
 events.push(e);if(!s.n)a.fresh++
 a.n++;a.ok+=+ok;a.time+=e.time;s.n++;s.bad+=+!ok;s.miss=!ok
 combo=ok?combo+1:0;best=Math.max(best,combo)
 if(!ok){s.lv=Math.max(0,s.lv-1);s.due=d}
 else if(s.last!==d){
 xp+=[5,5,10,10,20,15,15,20][m]
 if(d>=(s.due||0)&&(![2,3,5].includes(m)||s.lv<4))s.lv=Math.min(6,s.lv+1)
 s.last=d;s.due=Math.max(s.due||0,d+[1,1,3,7,14,30,60][s.lv])
 }else if(s.due<=d)s.due=d+1
 if(a.fresh>=opt.goal&&!a.bonus){a.bonus=true;xp+=100}
 if(e.review&&ok&&!a.clear&&!Object.values(stats).some(x=>x.due<=d)){a.clear=true;xp+=50}
 }
 words=Object.values(dict)
 document.body.className=(opt.dark?'dark ':'')+(opt.still?'still':'')
}
function save(e){
 if(e){e.uid=crypto.randomUUID();e.t=Date.now();db[e.uid]=e}
 try{localStorage.setItem(key,JSON.stringify(db))}catch{alert('端末の保存容量不足。バックアップしてください')}
 rebuild();clearTimeout(timer);timer=setTimeout(sync,3000)
}
const due=w=>stats[w.id]?.due<=day(),weak=w=>flags[w.id]||stats[w.id]?.miss,master=w=>stats[w.id]?.lv===6
function streak(){let d=day(),n=0;if(!days[d])d--;while(days[d--])n++;return n}
function page(i=0){
 pauseDrill()
 q=null;tab=i;window.speechSynthesis?.cancel()
 $('nav').innerHTML=['ホーム','単語帳','分析','設定'].map((n,j)=>btn(n,'page('+j+')',i===j?'on':'')).join('')
 ;[drillHome,list,analysis,settings,home][i]();window.scrollTo(0,0)
}
function home(){
 let n=days[day()]?.fresh||0
 main.innerHTML=`<div class=hero><div class=row><b>⚡ Lv.${1+Math.floor(xp/500)}　${xp} XP</b><b>🔥 ${streak()}日連続</b></div><p>今日の新規学習</p><strong>${n}</strong> / ${opt.goal} 語　${n>=opt.goal?'達成！':''}${bar(n,opt.goal)}<div class=row>${btn('新しい単語へ →','start(0,1)')}<b>習得 ${words.filter(master).length} 語</b></div></div>
 ${grid(btn('自動復習　'+words.filter(due).length,'start(0,2)')+btn('苦手克服　'+words.filter(weak).length,'start(0,3)'))}
 <section><div class=row><h3>出題範囲</h3>${btn(words.length+'語登録済み ＋ 取込','page(3)')}</div>
 <label>${choose('ch',chapters,opt.ch||0)} <input id=range size=17 placeholder="1-50, 120, M1-M8" value="${esc(opt.range)}"></label>
 <label>問題数 <input id=count type=number min=1 max=2207 value="${opt.count||10}" style="width:90px"> ${choose('pool',['全単語','未学習','復習期限','苦手'],0)}</label>
 <small>第1〜4章を収録。多義語は取込後に M 番号で指定。穴埋めは例文のある単語のみ。</small></section><h3>トレーニング</h3>${grid(modes.map((n,i)=>btn(n,'start('+i+')',i===0?'go':'')).join(''))}`
}
const shuffle=a=>{for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function start(mode,quick){
 let ch=+$('#ch').value,range=$('#range').value.trim().toUpperCase(),count=+$('#count').value,pool=quick||+$('#pool').value
 if(!Number.isInteger(count)||count<1||count>2207)return alert('問題数は1〜2207')
 let ranges=range?range.split(/[,、 ]+/):[]
 if(!quick&&ranges.some(x=>!/^M?\d+(-M?\d+)?$/.test(x)))return alert('番号例 1-50,120,M1-M8')
 let a=words.filter(w=>(quick||(!ch||chapter(w.id)===ch)&&(!range||ranges.some(x=>{let [l,r=l]=x.replaceAll('M','').split('-');return x.startsWith('M')===w.id.startsWith('M')&&+w.id.replace('M','')>=+l&&+w.id.replace('M','')<=+r})))&&[()=>true,w=>!stats[w.id],due,weak][pool](w)&&(mode!==7||w.phrase?.includes('___')))
 if(!a.length)return alert('対象がありません。範囲・取込データを確認してください。穴埋めには ___ 入りの例文が必要です。')
 if(!quick)save({opt:{ch,range,count}})
 q={mode,pool,bank:a,a:(pool===1&&mode!==8?a:shuffle(a)).slice(0,count),i:0,right:0,retry:new Set(),xp}
 question()
}
function speak(){
 if(!window.speechSynthesis)return alert('音声非対応')
 speechSynthesis.cancel();let u=new SpeechSynthesisUtterance(q.w.en);u.lang='en-US';u.onerror=e=>{if(!['canceled','interrupted'].includes(e.error))alert('英語音声を確認してください')};speechSynthesis.speak(u)
}
function question(){
 let {a,i,mode}=q
 if(i===a.length){main.innerHTML='<div class="hero pop">SESSION COMPLETE<h2>'+q.right+' / '+i+' 正解　+'+(xp-q.xp)+' XP</h2>再挑戦した単語 '+q.retry.size+' 語<p>'+btn('ホームへ','page()')+'</p></div>';return}
 let w=q.w=a[i],m=q.m=mode===8?shuffle([2,3,4])[0]:mode,rev=m===1||m===3,ans=q.ans=rev?w.en:w.ja
 q.done=q.open=false;q.time=Date.now()
 let prompt=m===5||m===6?'▶ 音声を再生':m===7?esc(w.phrase)+'<br>'+esc(w.ja):esc(m===0||m===2?w.en:w.ja)
 if(m===4 && words.some(x=>x.id!==w.id&&x.ja===w.ja)){
 let hint=1
 while(hint<w.en.length-1 && words.some(x=>x.id!==w.id&&x.ja===w.ja&&x.en.length===w.en.length&&x.en.slice(0,hint)===w.en.slice(0,hint)))hint++
 prompt+='<br><small>'+esc(w.en.slice(0,hint))+'＿'.repeat(w.en.length-hint)+'</small>'
 }
 let similar=words.filter(x=>x.pos===w.pos)
 let candidates=q.bank.filter(x=>x.pos===w.pos)
 let usable=arr=>new Set(arr.filter(x=>x.en!==w.en&&x.ja!==w.ja).map(x=>rev?x.en:x.ja)).size>=3
 if(!usable(candidates))candidates=usable(similar)?similar:words
 let choices=shuffle([...new Set(candidates.filter(x=>x.en!==w.en&&x.ja!==w.ja).map(x=>rev?x.en:x.ja))]).slice(0,3)
 q.opts=shuffle([...choices,ans])
 main.innerHTML=`<section class=pop><div class=row>${mode===8?'実力診断 · ':''}${modes[m]}　${i+1}/${a.length}<b>⚡ ${combo} COMBO</b></div>${bar(i,a.length)}
 <button class=face onclick="${m<2?'flip()':m===5||m===6?'speak()':m===2?'speak()':'void 0'}">${prompt}</button>
 <div id=actions>${m<2?btn('答えを見る','flip()','full go'):[2,3,5].includes(m)?grid(q.opts.map((x,j)=>btn(esc(x),'grade(q.opts['+j+']===q.ans)')).join('')):'<form onsubmit="check();return false"><input class=full id=answer autocomplete=off autocapitalize=off spellcheck=false placeholder="英単語を入力"><button class="go full">判定</button></form>'}</div></section>`
 $('#answer')?.focus();if(m===5||m===6)speak()
 let x;$('.face').onpointerdown=e=>x=e.clientX;$('.face').onpointerup=e=>{if(q.open&&Math.abs(e.clientX-x)>60)grade(e.clientX>x)}
 window.scrollTo(0,0)
}
function details(w){return '<h2>'+esc(w.en)+'　'+esc(w.ja)+'</h2>'+[w.pos,w.der&&'派生語 '+w.der,w.syn&&'類義語 '+w.syn].filter(Boolean).map(esc).join(' · ')}
function flip(){if(q.done)return;q.open=true;$('#actions').innerHTML=details(q.w)+btn('▶ 発音','speak()')+grid(btn('← 覚えてない','grade(false)','bad')+btn('覚えた →','grade(true)','good'))}
function check(){grade($('#answer').value.trim().toLowerCase()===q.w.en.toLowerCase())}
function grade(ok){
 if(q.done)return;q.done=true;let w=q.w,old=xp
 save({id:w.id,d:day(),ok,m:q.m,time:Math.min(120,Math.round((Date.now()-q.time)/1000)),review:q.pool===2})
 if(ok)q.right++;else if(q.mode!==8&&!q.retry.has(w.id)){q.retry.add(w.id);q.a.splice(q.i+4,0,w)}
 if(opt.sound&&window.AudioContext){let c=new AudioContext(),o=c.createOscillator(),g=c.createGain();g.gain.value=.04;o.frequency.value=ok?740:230;o.connect(g).connect(c.destination);o.start();o.stop(c.currentTime+.09);o.onended=()=>c.close()}
 $('#actions').innerHTML='<h3 class="pop '+(ok?'good':'bad')+'">'+(ok?'正解　+'+(xp-old)+' XP':'不正解')+'　Lv.'+stats[w.id].lv+'</h3>'+details(w)+btn('▶ 発音','speak()')+btn('次へ →','next()','go full')
}
function next(){q.i++;question()}
document.onkeydown=e=>{if(!q||e.repeat||e.isComposing||e.target.tagName==='INPUT')return
 if(e.key==='Enter'||e.key===' '){e.preventDefault();if(q.done)next();else if(q.m<2)flip()}
 else if(q.open&&['ArrowLeft','ArrowRight'].includes(e.key))grade(e.key==='ArrowRight')}

function list(){
 main.innerHTML='<input id=find placeholder="単語・意味・番号" oninput="rows()"> '+choose('filter',['すべて','苦手','復習期限','未学習','習得済み'],0)+'<div id=rows></div>'
 $('#filter').onchange=rows;rows()
}
function star(id){save({id,star:!flags[id]});rows()}
function rows(){
 let term=$('#find').value.toLowerCase()
 $('#rows').innerHTML=words.filter(w=>(w.id+w.en+w.ja).toLowerCase().includes(term)&&[()=>true,weak,due,w=>!stats[w.id],master][$('#filter').value](w)).map(w=>`<article><div class=row><b>#${w.id}　${esc(w.en)}</b>${btn(flags[w.id]?'★ 苦手解除':'☆ 苦手登録',"star('"+w.id+"')")}</div><details><summary>${esc(w.ja)} · Lv.${stats[w.id]?.lv||0}</summary>${details(w)}<p>${esc(w.phrase)}　次回 ${stats[w.id]?date(stats[w.id].due):'未定'}</p></details></article>`).join('')||'該当なし'
}
function analysis(){
 let attempts=events.filter(e=>Number.isFinite(e.recall)),correct=attempts.filter(e=>e.ok)
 let rate=a=>a.length?Math.round(100*a.filter(e=>e.ok).length/a.length)+'%':'—',n=words.filter(master).length
 main.innerHTML=`<div class=hero>総合正答率　${rate(events)}　最高 ${best} コンボ<h2>${n} 語習得 · ${xp} XP</h2>${[['初学習',events.length],['7日連続',streak()>=7],['20連続正解',best>=20],['Basic Master',words.filter(w=>chapter(w.id)===1&&master(w)).length>=600],['記憶の達人',n>=1000],['全章制覇',n>=2207]].map(([a,b])=>(b?'🏆':'🔒')+a).join('　')}</div>
 <section><h3>2秒即答</h3>仕分け正答率 ${rate(attempts.filter(e=>e.phase==="仕分け"))}　正解時の平均 ${correct.length?(correct.reduce((n,e)=>n+e.recall,0)/correct.length/1000).toFixed(2)+"秒":"—"}　1秒以内の正解 ${attempts.length?Math.round(100*correct.filter(e=>e.recall<=1000).length/attempts.length)+"%":"—"}</section><section><h3>章別習得数 / 登録数</h3>${chapters.slice(1).map((c,i)=>{let a=words.filter(w=>chapter(w.id)===i+1),b=a.filter(master).length;return c+'　'+b+' / '+a.length+bar(b,a.length)}).join('')}</section>
 <section><h3>直近7日間</h3>${Array.from({length:7},(_,i)=>{let d=day()-6+i,a=days[d];return date(d)+'　新規 '+(a?.fresh||0)+'語　'+(a?.ok||0)+'/'+(a?.n||0)+'問　'+Math.round((a?.time||0)/60)+'分'+bar(a?.fresh||0,opt.goal)}).join('')}<h3>復習予定</h3>期限到来 ${words.filter(due).length}語　明日 ${words.filter(w=>stats[w.id]?.due===day()+1).length}語</section>
 <section><h3>形式別正答率</h3>${modes.slice(0,8).map((m,i)=>'<div class=row>'+m+'<b>'+rate(events.filter(e=>e.m===i))+'</b></div>').join('')}<h3>ミスが多い単語</h3>${words.filter(w=>stats[w.id]?.bad).sort((a,b)=>stats[b.id].bad-stats[a.id].bad).slice(0,10).map(w=>esc(w.en)+' '+stats[w.id].bad+'回').join('　')||'なし'}</section>`
}
function settings(){
 main.innerHTML=`<section>新規目標 <input id=goal type=number min=1 max=2207 value="${opt.goal}" style="width:100px"> 語 / 日
 ${[['dark','ダークモード'],['sound','効果音'],['still','演出をオフ']].map(([k,n])=>'<label><input type=checkbox id="'+k+'" '+(opt[k]?'checked':'')+'>'+n+'</label>').join('')}${btn('保存','prefs()','go')}</section>
 <section><h3>単語の取り込み</h3>第1〜4章の2,027語を収録。訳は学習用の独自訳です。多義語や例文の追加はここから。自分で利用できる表を貼り付けるか、UTF-8のタブ区切りファイルを選択。<p>番号・英語・意味・品詞・派生語・類義語・例文の順。最初の3列が必須。番号は1〜2027、多義語はM1〜M180。例文の空欄は ___ 。</p><a href="https://ukaru-eigo.com/systan-word-list/" target="_blank" rel=noopener>参考の単語表を見る</a><textarea id=data rows=5 placeholder="17　英単語　意味"></textarea><input type=file onchange="readFile(this,false)">${btn('確認して取り込む','ingest()','go')}</section>
 <section><h3>バックアップ</h3>${btn('JSON保存','backup()')}<label>復元・統合<input type=file accept=".json" onchange="readFile(this,true)"></label></section>
 <section><h3>端末間同期</h3>GitHub の同じアカウントで Gists 読み書き権限だけのトークンを各端末で入力。初回はIDを空にして作成。ほかの端末では表示されたIDを入力。<p>単語・履歴・設定を Secret Gist に保存します。URLを知る人は閲覧可能です。トークンはこのタブのセッション中のみ保持。共有端末では利用しないでください。</p>
 <input id=token type=password placeholder="GitHub token" autocomplete=off><input id=gid placeholder="Gist ID" value="${esc(localStorage.smGid)}">${btn('接続・同期','connect()','go')}${btn('切断','disconnect()')}<p id=msg></p></section>`
}
function prefs(){let goal=+$('#goal').value;if(!Number.isInteger(goal)||goal<1||goal>2207)return alert('1〜2207語');save({opt:{goal,dark:$('#dark').checked,sound:$('#sound').checked,still:$('#still').checked}});page()}
const valid=id=>typeof id==='string'&&/^(M)?[1-9]\d*$/.test(id)&&(id.startsWith('M')?+id.slice(1)<=180:+id<=2027)
function ingest(){
 let map={},bad=0
 for(let line of $('#data').value.trim().split(/\r?\n/)){
 if(!line.trim()||line.includes('番号')&&line.includes('意味'))continue
 let [id,en,ja,pos,der,syn,phrase]=line.trim().replace(/^新\s*/,'').split(line.includes('\t')?'\t':/\s+/).map(x=>x.trim())
 id=id.toUpperCase().replace(/^M?0+/,x=>x.startsWith('M')?'M':'')
 if(!valid(id)||!en||!ja||map[id]){bad++;continue}
 let old=words.find(w=>w.id===id&&w.en===en)
 map[id]={id,en,ja,pos:pos||old?.pos,der:der||old?.der,syn:syn||old?.syn,phrase:phrase||old?.phrase}
 }
 let a=Object.values(map)
 if(!a.length)return alert('有効な行がありません')
 if(confirm(a.length+'語を登録、重複・無効 '+bad+'行を除外。同じ番号は上書きし、履歴を維持します。')){save({words:a});page()}
}
function backup(){let a=document.createElement('a');a.download='systan.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(db)]));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
function parse(s){
 let data=JSON.parse(s)
 if(!data||Array.isArray(data)||typeof data!=='object'||!Object.entries(data).every(([k,e])=>/^[a-f0-9-]{36}$/.test(k)&&e.uid===k&&Number.isFinite(e.t)&&(e.words?e.words.every(w=>valid(w.id)&&typeof w.en==='string'&&typeof w.ja==='string'&&(!w.phrase||typeof w.phrase==='string')):e.opt?Object.entries(e.opt).every(([k,v])=>['goal','ch','count'].includes(k)?Number.isInteger(v):k==='range'?typeof v==='string':['dark','still','sound'].includes(k)&&typeof v==='boolean'):valid(e.id)&&(typeof e.star==='boolean'||typeof e.ok==='boolean'&&Number.isInteger(e.d)&&Number.isInteger(e.m)&&e.m>=0&&e.m<8&&Number.isFinite(e.time)))))throw Error('形式エラー')
 return data
}
async function readFile(el,restore){try{let s=await el.files[0].text();if(!restore)$('#data').value=s;else{let data=parse(s);if(confirm('履歴を統合しますか？')){Object.assign(db,data);save();page()}}}catch{alert('ファイルを確認してください')}}
function state(s){$('#status').textContent=s;if($('#msg'))$('#msg').textContent=s}
function disconnect(){delete sessionStorage.smToken;delete localStorage.smGid;state('端末保存');settings()}
function connect(){
 let id=$('#gid').value.trim(),t=$('#token').value.trim()
 if(!t||id&&!/^[a-f0-9]{20,64}$/.test(id))return alert('トークン・IDを確認してください')
 localStorage.smGid=id;sessionStorage.smToken=t;$('#token').value='';sync(true)
}
let busy=false
async function sync(create=false){
 let token=sessionStorage.smToken,id=localStorage.smGid
 if(!token||busy||(!id&&!create))return
 busy=true;state('同期中')
 try{
 let api=async(method,body)=>{let r=await fetch('https://api.github.com/gists'+(id?'/'+id:''),{method,cache:'no-store',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:body&&JSON.stringify(body)});if(!r.ok)throw Error('GitHub '+r.status);return r.json()}
 let file='systan-'+(localStorage.smDevice||=crypto.randomUUID())+'.json',files={}
 if(id){
 let g=await api('GET')
 if(g.public!==false||g.description!=='SYSTAN MASTER v1'||g.truncated)throw Error('専用Gistを指定してください')
 files=g.files;let incoming={}
 for(let [name,f] of Object.entries(files))if(name.startsWith('systan-')){if(f.truncated)throw Error('同期容量超過');Object.assign(incoming,parse(f.content))}
 Object.assign(db,incoming);localStorage.setItem(key,JSON.stringify(db));rebuild()
 if(!q&&!active&&tab===2)page(tab)
 }
 let content=JSON.stringify(db)
 if(new Blob([content]).size>990000)throw Error('同期容量超過')
 if(files[file]?.content!==content){
 let g=await api(id?'PATCH':'POST',{...(!id?{public:false,description:'SYSTAN MASTER v1'}:{}),files:{[file]:{content}}})
 localStorage.smGid=g.id;if($('#gid'))$('#gid').value=g.id
 }
 state('同期済み')
 }catch(e){state('未同期 '+e.message)}finally{busy=false}
}
window.addEventListener('online',()=>sync());setInterval(()=>{if(!document.hidden)sync()},60000)
rebuild();page();state('端末保存');sync()
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js')
