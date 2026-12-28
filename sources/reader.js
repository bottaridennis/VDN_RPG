'use strict';
const data=window.BOOK_DATA;
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const load=()=>{try{return JSON.parse(localStorage.getItem('valli.reader.v1'))||{}}catch{return{}}}
const state=Object.assign({chapter:1,scroll:{},pct:{},read:[],marks:[],notes:{},theme:'night',size:20,leading:1.82,width:740,dice:false},load());
state.scroll=state.scroll||{};state.pct=state.pct||{};state.read=state.read||[];state.marks=state.marks||[];state.notes=state.notes||{};
let current=null,view='home',lastSaved=0,toastTimer,lastY=0;
const DEFAULTS={theme:'night',size:20,leading:1.82,width:740};
function save(){try{localStorage.setItem('valli.reader.v1',JSON.stringify(state))}catch{}}
function settings(){document.documentElement.dataset.theme=state.theme==='paper'?'paper':'night';document.documentElement.style.setProperty('--font-size',String(Math.max(16,Math.min(28,state.size)))+'px');document.documentElement.style.setProperty('--leading',String(Math.max(1.45,Math.min(2.2,state.leading))));document.documentElement.style.setProperty('--reading',String(Math.max(570,Math.min(900,state.width)))+'px')}
settings();
function toast(t){$('toast').textContent=t;$('toast').style.display='block';clearTimeout(toastTimer);toastTimer=setTimeout(()=>{$('toast').style.display='none'},2700)}
const chs=data.chapters;
const findChapter=id=>chs.find(c=>c.id===Number(id));
function format(n){return new Intl.NumberFormat('it-IT',{useGrouping:'always'}).format(Number(n))}
function minutes(w){return Math.max(1,Math.ceil(w/195))}
function listenMinutes(w){return Math.max(1,Math.round(w/145))}
function duration(m){return m<60?m+' min':Math.floor(m/60)+' h '+(m%60?m%60+' min':'')}
const icon=(n,cls='')=>'<svg class="ic'+(cls?' '+cls:'')+'" aria-hidden="true"><use href="#i-'+n+'"/></svg>';
/* aggiorna l'etichetta senza cancellare l'icona; per i bottoni-icona aggiorna anche il suggerimento */
const label=(el,t)=>{const l=el.querySelector('.lbl');if(l)l.textContent=t;else if(!el.hasAttribute('data-tip'))el.textContent=t;if(el.hasAttribute('data-tip')){el.dataset.tip=t;el.setAttribute('aria-label',t)}};
function image(name,alt,attrs=''){return name?'<img src="assets/'+esc(name)+'" alt="'+esc(alt)+'" '+attrs+'>':''}
const cleanCaption=t=>String(t||'').replace(/\s*·\s*illustrazione originale\s*$/i,'');
const hasText=s=>!!s.image||/\S/.test(String(s.html||'').replace(/<[^>]+>/g,''));
const started=c=>(state.pct[c.id]||0)>2||(state.scroll[c.id]||0)>150;
const characters=()=>data.codex.filter(c=>c.kind==='Personaggio').slice(0,4);

/* ---------- copertina ---------- */
function renderHome(){
  const last=findChapter(state.chapter);
  label($('resume'),last&&(started(last)||state.read.length)?'Riprendi dal capitolo '+last.roman:'Inizia a leggere');
  $('editionLabel').textContent=data.version+' · '+format(chs.length)+' capitoli disponibili';
  $('bookInfo').innerHTML=[['Capitoli',chs.length],['Parole',format(data.words)],['Illustrazioni',data.images],['Lettura',duration(minutes(data.words))]].map(([l,v])=>'<div><strong>'+esc(v)+'</strong><span>'+l+'</span></div>').join('');
  $('cast').innerHTML=characters().map(c=>'<a class="cast-item" href="#codex:'+esc(c.name)+'">'+(c.asset?image(c.asset,c.name,'class="cast-portrait" loading="lazy"'):'')+'<span class="cast-name">'+esc(c.name)+'</span><span class="cast-role">'+esc(c.summary)+'</span><span class="cast-more">Scheda'+icon('chev-r')+'</span></a>').join('');
}
$('resume').onclick=()=>go('#cap-'+(findChapter(state.chapter)?.id||chs[0].id));

/* ---------- indice ---------- */
function statusOf(c){
  if(state.read.includes(c.id))return '<span class="status is-read">'+icon('check')+'Letto</span>';
  const p=Math.round(state.pct[c.id]||0);
  const mark=state.marks.includes(c.id)?'<span class="status">'+icon('bookmark')+'Segnalibro</span>':'';
  const prog=p>2?'<span class="status is-progress">In lettura · '+p+'%</span><span class="card-progress" aria-hidden="true"><span style="width:'+p+'%"></span></span>':'';
  return mark+prog;
}
function renderIndex(){
  const feat=findChapter(state.chapter)||chs[0];
  const going=started(feat)&&!state.read.includes(feat.id);
  const next=state.read.includes(feat.id)?chs[chs.indexOf(feat)+1]||feat:feat;
  const f=going?feat:next;
  const lead=going?'Riprendi la lettura':(state.read.length?'Il prossimo capitolo':'Inizia da qui');
  $('chapterFeature').innerHTML='<a class="chapter-feature" href="#cap-'+f.id+'">'+(f.image?image(f.image,f.title,'loading="lazy"'):'')+'<div class="feature-info"><p class="eyebrow">'+lead+'</p><p class="feature-num">Capitolo '+esc(f.roman)+'</p><h2>'+esc(f.title)+'</h2><p class="feature-meta">'+minutes(f.words)+' minuti di lettura · '+listenMinutes(f.words)+' di ascolto</p>'+(going?'<span class="card-progress" aria-hidden="true"><span style="width:'+Math.round(state.pct[f.id]||0)+'%"></span></span>':'')+'<span class="primary feature-cta">'+icon('book')+(going?'Continua a leggere':'Leggi il capitolo')+'</span></div></a>';
  $('chapterGrid').innerHTML=chs.map(c=>'<a class="chapter-card" href="#cap-'+c.id+'">'+(c.image?image(c.image,c.title,'loading="lazy"'):'<span class="card-placeholder"></span>')+'<div class="chapter-info"><p class="eyebrow">Capitolo '+esc(c.roman)+'</p><h2>'+esc(c.title)+'</h2><small>'+minutes(c.words)+' min di lettura</small><div class="status-row">'+statusOf(c)+'</div></div></a>').join('');
}

/* ---------- lettore ---------- */
function updateBookmark(){const marked=current&&state.marks.includes(current.id);for(let id of ['bookmark','bookmarkAside']){label($(id),marked?'Segnalibro salvato':'Salva segnalibro');$(id).setAttribute('aria-pressed',String(!!marked));}}
function bookmark(){if(!current)return;const id=current.id;if(state.marks.includes(id)){state.marks=state.marks.filter(x=>x!==id);toast('Segnalibro rimosso')}else{state.marks.push(id);toast('Segnalibro salvato')}save();updateBookmark();}
$('bookmark').onclick=bookmark;$('bookmarkAside').onclick=bookmark;
function renderChapter(c,restore){
 current=c;state.chapter=c.id;save();
 const scenes=c.scenes.filter(hasText);
 $('chapterTitle').textContent=c.title;$('chapterBadge').textContent='Capitolo '+c.roman;
 $('chapterMeta').textContent=format(c.words)+' parole · circa '+minutes(c.words)+' minuti';
 $('listenLen').textContent='circa '+listenMinutes(c.words)+' min';
 $('heroImage').innerHTML=image(c.image||'00-cover.webp',c.title);
 $('chapterNav').innerHTML=chs.map(x=>'<a class="chapter-link" href="#cap-'+x.id+'" '+(x.id===c.id?'aria-current="page"':'')+'><span>'+esc(x.roman)+'</span><div>'+esc(x.title)+(state.read.includes(x.id)?' '+icon('check','ic-read'):'')+'</div></a>').join('');
 $('chapterPosition').textContent='Capitolo '+(chs.indexOf(c)+1)+' di '+chs.length;
 updateBookmark();
 $('artBtn').disabled=!c.image;
 $('sceneMenu').innerHTML=scenes.map(s=>'<button data-scene="'+esc(s.id)+'">'+esc(s.title)+'</button>').join('');
 $('sceneMenu').classList.add('hidden');$('sceneBtn').setAttribute('aria-expanded','false');
 $('sceneBtn').disabled=scenes.length<2;
 $('chapterContent').innerHTML=scenes.map((s,i)=>'<section id="'+esc(s.id)+'" data-scene-title="'+esc(s.title)+'">'+(i>0?'<hr class="scene-break">':'')+(s.image?'<figure class="scene-img"><img data-zoom src="assets/'+esc(s.image)+'" alt="'+esc(cleanCaption(s.caption)||s.title)+'" loading="lazy"><figcaption>'+esc(cleanCaption(s.caption)||s.title)+'</figcaption></figure>':'')+String(s.html).replace(/(\s*<hr[^>]*>\s*)+$/,'')+'</section>').join('');
 /* Illustrazioni intercalate nel testo, dopo il passaggio a cui si riferiscono.
    I blocchi narrativi restano intatti: la segmentazione e i tempi audio non cambiano. */
 scenes.forEach(s=>{
  const section=$(s.id);if(!section||!s.inlineArt?.length)return;
  const blocks=Array.from(section.children).filter(b=>b.matches('p,blockquote,h2'));
  s.inlineArt.forEach(a=>{
   const anchor=blocks[a.afterBlock];if(!anchor||!a.image)return;
   const figure=document.createElement('figure');figure.className='scene-img inline-art';figure.dataset.illustration=a.image;
   const img=document.createElement('img');img.src='assets/'+a.image;img.alt=a.caption||s.title;img.loading='lazy';img.setAttribute('data-zoom','');
   const caption=document.createElement('figcaption');caption.textContent=a.caption||s.title;
   figure.append(img,caption);anchor.after(figure);
  });
 });
 /* una sola voce per i dialoghi: le battute citate tornano testo normale, le iscrizioni restano in evidenza */
 $('chapterContent').querySelectorAll('blockquote').forEach(b=>b.classList.add(/^\s*«/.test(b.textContent)?'dialogue':'inscription'));
 let idx=chs.indexOf(c);$('prevChapter').disabled=idx===0;$('prevChapter').onclick=()=>go('#cap-'+chs[idx-1].id);
 label($('nextChapter'),idx===chs.length-1?'Torna all’indice':'Prossimo capitolo');
 $('nextChapter').onclick=()=>{markRead();go(idx<chs.length-1?'#cap-'+chs[idx+1].id:'#indice')};
 $('chapterFinish').textContent=idx===chs.length-1?((data.finished||data.textComplete)?'Fine del romanzo':(data.arcComplete?'Fine della prima stesura':'Ultimo capitolo pubblicato · la storia continua')):'';
 label($('notesBtn'),state.notes[c.id]?'Appunti salvati':'Appunti');
 $('notesBtn').setAttribute('aria-pressed',String(!!state.notes[c.id]));
 $('chapterContent').querySelectorAll('[data-zoom]').forEach(x=>{x.tabIndex=0;x.setAttribute('role','button');x.setAttribute('aria-label','Ingrandisci illustrazione: '+x.alt);x.addEventListener('click',()=>zoom(x));x.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();zoom(x)}})});
 $('chapterContent').querySelectorAll('a[data-wiki]').forEach(x=>x.addEventListener('click',e=>{e.preventDefault();openCodex(x.dataset.wiki)}));
 requestAnimationFrame(()=>{if(restore&&state.scroll[c.id])window.scrollTo(0,state.scroll[c.id]);else window.scrollTo(0,0);updateProgress()});
}
$('sceneBtn').onclick=()=>{const open=$('sceneMenu').classList.toggle('hidden');$('sceneBtn').setAttribute('aria-expanded',String(!open))};
$('sceneMenu').onclick=e=>{let b=e.target.closest('button[data-scene]');if(b){$(b.dataset.scene)?.scrollIntoView({block:'start'});$('sceneMenu').classList.add('hidden');$('sceneBtn').setAttribute('aria-expanded','false')}};
$('diceBtn').onclick=()=>showDiceChapter(current?.id);
$('artBtn').onclick=()=>{if(current?.image)showModal(current.title,image(current.image,current.title))};
function markRead(){if(current&&!state.read.includes(current.id)){state.read.push(current.id);save()}}
function updateProgress(){
 const bar=document.querySelector('#progressBar div');
 if(view!=='reader'){bar.style.width='0';document.body.classList.remove('bar-hidden');return}
 const max=document.documentElement.scrollHeight-window.innerHeight;const p=max>0?Math.min(100,Math.max(0,scrollY/max*100)):100;bar.style.width=p+'%';
 if(current&&Date.now()-lastSaved>300){state.scroll[current.id]=Math.max(0,scrollY);state.pct[current.id]=Math.max(state.pct[current.id]||0,p);lastSaved=Date.now();save()}
 if(p>98)markRead();
 /* su mobile la barra superiore si ritira mentre si legge e torna scorrendo verso l'alto */
 if(window.innerWidth<=760){const y=scrollY;if(y>lastY+8&&y>240)document.body.classList.add('bar-hidden');else if(y<lastY-8||y<120)document.body.classList.remove('bar-hidden');lastY=y}
 else document.body.classList.remove('bar-hidden');
}
window.addEventListener('scroll',updateProgress,{passive:true});
window.addEventListener('pagehide',()=>{if(current&&view==='reader'){state.scroll[current.id]=Math.max(0,scrollY);save()}});
function showModal(title,content){$('modalTitle').textContent=title;$('modalContent').innerHTML=content;if(!$('modal').open)$('modal').showModal();$('closeModal').focus()}
$('closeModal').onclick=()=> $('modal').close();
$('modal').addEventListener('click',e=>{if(e.target===$('modal'))$('modal').close()});
function zoom(img){showModal(img.alt,'<img src="'+esc(img.src)+'" alt="'+esc(img.alt)+'">')}
$('notesBtn').onclick=()=>{if(!current)return;const id=current.id;showModal('Appunti · Capitolo '+current.roman,'<p>I tuoi appunti restano salvati in questo browser.</p><label for="notesArea" class="sr-only">Appunti personali</label><textarea id="notesArea" placeholder="Ricordi, teorie, dettagli da rivedere…">'+esc(state.notes[id]||'')+'</textarea><div class="setting-actions"><button class="primary" id="saveNotes">Salva appunti</button></div>');$('saveNotes').onclick=()=>{state.notes[id]=$('notesArea').value.trim();save();$('modal').close();label($('notesBtn'),state.notes[id]?'Appunti salvati':'Appunti');$('notesBtn').setAttribute('aria-pressed',String(!!state.notes[id]));toast('Appunti salvati')}}

/* ---------- impostazioni ---------- */
const sizeText=v=>v+' px',leadText=v=>String(Number(v).toFixed(2)).replace('.',','),widthText=v=>v<=630?'Stretta':v>=840?'Ampia':'Media';
$('settings').onclick=()=>{
 const tile=(v,name)=>'<label class="theme-tile"><input type="radio" name="theme" value="'+v+'"'+(state.theme===v?' checked':'')+'><span class="swatch swatch-'+v+'" aria-hidden="true"><span>Aa</span></span><span class="tile-name">'+name+'</span></label>';
 const range=(id,lbl,min,max,step,val,txt)=>'<div class="settings-row"><div class="range-head"><label for="'+id+'">'+lbl+'</label><output id="'+id+'Val" for="'+id+'">'+txt(val)+'</output></div><input id="'+id+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+esc(val)+'"></div>';
 showModal('Impostazioni di lettura','<fieldset class="settings-row theme-pick"><legend>Tema</legend><div class="theme-tiles">'+tile('night','Notte')+tile('paper','Carta')+'</div></fieldset>'+range('fontsize','Dimensione del testo',16,28,1,state.size,sizeText)+range('leading','Interlinea',1.45,2.2,0.05,state.leading,leadText)+range('width','Larghezza della pagina',570,900,30,state.width,widthText)+(window.ValliMusic?'<div class="settings-row music-row"><div class="range-head"><label for="musicVol">Colonna sonora</label><output id="musicVolVal" for="musicVol">'+(window.ValliMusic.enabled?Math.round(window.ValliMusic.volume*100)+'%':'Disattivata')+'</output></div><div class="music-ctl"><button type="button" class="tool" id="musicToggle" aria-pressed="'+window.ValliMusic.enabled+'" aria-label="Musica attiva"><svg class="ic" aria-hidden="true"><use href="#'+(window.ValliMusic.enabled?'i-music':'i-music-off')+'"/></svg></button><input id="musicVol" type="range" min="0" max="1" step="0.05" value="'+window.ValliMusic.volume+'"></div></div>':'')+'<p class="settings-sample">La pietra ricorda. Il silenzio custodisce ciò che nessuno avrebbe dovuto dimenticare.</p><div class="setting-actions"><button class="ghost" id="resetStyle">Ripristina predefiniti</button><button class="secondary" id="saveStyle">Fatto</button></div>');
 const sync=()=>{state.theme=document.querySelector('input[name=theme]:checked')?.value||'night';state.size=+$('fontsize').value;state.leading=+$('leading').value;state.width=+$('width').value;$('fontsizeVal').textContent=sizeText(state.size);$('leadingVal').textContent=leadText(state.leading);$('widthVal').textContent=widthText(state.width);settings();save()};
 ['fontsize','leading','width'].forEach(id=>$(id).oninput=sync);document.querySelectorAll('input[name=theme]').forEach(r=>r.onchange=sync);
 $('resetStyle').onclick=()=>{document.querySelector('input[name=theme][value='+DEFAULTS.theme+']').checked=true;$('fontsize').value=DEFAULTS.size;$('leading').value=DEFAULTS.leading;$('width').value=DEFAULTS.width;sync()};$('saveStyle').onclick=()=>$('modal').close();
 if(window.ValliMusic&&$('musicVol')){const M=window.ValliMusic,mv=()=>{$('musicVolVal').textContent=M.enabled?Math.round(M.volume*100)+'%':'Disattivata';$('musicToggle').setAttribute('aria-pressed',String(M.enabled));$('musicToggle').querySelector('use').setAttribute('href',M.enabled?'#i-music':'#i-music-off')};$('musicVol').oninput=e=>{M.setVolume(e.target.value);if(!M.enabled&&+e.target.value>0)M.setEnabled(true);mv()};$('musicToggle').onclick=()=>{M.setEnabled(!M.enabled);mv()}}
};

/* ---------- codex: glossario ---------- */
const KINDS=[['Personaggio','Personaggi'],['Luogo','Luoghi'],['Reliquia','Reliquie'],['Voce del romanzo','Voci del romanzo']];
function renderCodex(query=''){
 const q=query.trim().toLowerCase();
 const match=data.codex.filter(c=>[c.name,c.kind,c.summary,c.details].join(' ').toLowerCase().includes(q));
 const kinds=[...KINDS,...[...new Set(data.codex.map(c=>c.kind))].filter(k=>!KINDS.some(([x])=>x===k)).map(k=>[k,k])];
 const html=kinds.map(([k,plural])=>{const list=match.filter(c=>c.kind===k).sort((a,b)=>a.name.localeCompare(b.name,'it'));return list.length?'<section class="gloss-group"><h2>'+esc(plural)+'<span class="gloss-count">'+list.length+'</span></h2><div class="gloss-list">'+list.map(c=>'<button type="button" class="gloss-entry" data-name="'+esc(c.name)+'"><span class="gloss-name">'+esc(c.name)+'</span><span class="gloss-sum">'+esc(c.summary)+'</span>'+icon('chev-r','gloss-go')+'</button>').join('')+'</div></section>':''}).join('');
 $('codexGrid').innerHTML=html||'<p class="gloss-empty">Nessuna voce corrisponde a «'+esc(query)+'». Prova con un nome, un luogo o un oggetto.</p>';
}
$('codexSearch').oninput=e=>renderCodex(e.target.value);
$('codexGrid').onclick=e=>{const b=e.target.closest('[data-name]');if(b)openCodex(b.dataset.name)};
function openCodex(name){const norm=x=>String(x).toLowerCase().replace(/['’]/g,'').trim();const c=data.codex.find(x=>norm(x.name)===norm(name));if(!c){showModal(name,'<p>Nome citato nel romanzo. La scheda dedicata non è ancora disponibile.</p>');return;}
 showModal(c.name,'<p class="eyebrow">'+esc(c.kind)+'</p>'+image(c.asset,c.name)+'<p class="codex-details">'+esc(c.details)+'</p>'+(c.refs?.length?'<p class="refs"><span>Compare nei capitoli</span> '+c.refs.map(r=>'<a href="#cap-'+r.chapter+'" data-ref="'+r.chapter+'">'+esc(r.roman)+'</a>').join('<span class="refs-sep" aria-hidden="true">·</span>')+'</p>':'')+(c.stats?'<h3>Scheda iniziale · D&amp;D 5e (2014)</h3><div class="attribute-row">'+c.stats.map(s=>'<span>'+esc(s)+'</span>').join('')+'</div><p>'+esc(c.skills)+'</p><p class="codex-note">Le schede rappresentano la situazione iniziale, non anticipano gli esiti del viaggio.</p>':''));
 $('modalContent').querySelectorAll('[data-ref]').forEach(b=>b.onclick=e=>{e.preventDefault();$('modal').close();go('#cap-'+b.dataset.ref)})}

/* ---------- registro dei dadi ---------- */
function diceRows(list){if(!list.length)return '<p class="dice-empty">Nessun tiro registrato in questo capitolo.</p>';return '<div class="dice-table">'+list.map((r,i)=>{let dice=Array.isArray(r.dice)?r.dice.join(', '):r.dice||'·';const next=list[i+1];const bless=next&&next.actor===r.actor&&r.target!=null&&next.mechanic?.toLowerCase().includes('bless bonus')?Number(next.total||0):0;const actual=r.total==null?dice:Number(r.total)+bless;let success=bless&&r.target!=null?(r.dice?.[0]===1?false:r.dice?.[0]===20?true:actual>=r.target):r.success;let lbl=success===true?'Successo':success===false?'Fallimento':'Esito registrato';
 const nat=(Number(r.sides||20)===20&&Array.isArray(r.dice)&&r.dice.length===1)?Number(r.dice[0]):null;
 const cls=(success===true?' ok':success===false?' ko':'')+(nat===20?' nat20':nat===1?' nat1':'');
 const tag=nat===20?'<span class="dice-tag crit">20 naturale</span>':nat===1?'<span class="dice-tag fumble">1 naturale</span>':'';
 let extra=(r.target==null?'':' · obiettivo '+r.target)+(r.bonus==null?'':' · bonus '+(r.bonus>=0?'+':'')+r.bonus)+(bless?' · Benedizione +'+bless:'');
 return '<div class="dice-entry"><div class="die'+cls+'" title="'+esc(lbl)+'">'+esc(actual)+'</div><div><p class="dice-head"><strong>'+esc(r.actor||'')+'</strong> · '+esc(r.mechanic||'Tiro')+tag+'</p><p class="dice-meta"><span class="dice-result'+cls+'">'+lbl+'</span> · '+esc('d'+(r.sides||20)+': '+dice+extra)+(r.source==='storico'?' · tiri storici':'')+'</p><p>'+esc(r.reason||r.outcome||'')+'</p></div></div>'}).join('')+'</div>'}
function progressRows(id){const rows=data.progress?.[id]||[];return rows.length?'<div class="resource-notes"><h3>Conseguenze e stato del gruppo</h3>'+rows.map(r=>'<p>'+esc(r)+'</p>').join('')+'</div>':''}
function showDiceChapter(id){const c=findChapter(id);if(!c)return;showModal('Registro · Capitolo '+c.roman,'<p>Il registro rivela eventi del capitolo. I tiri sono quelli effettuati durante la stesura.</p><details><summary>Mostra gli esiti</summary>'+diceRows(data.rolls.filter(r=>Number(r.chapter)===id))+progressRows(id)+'</details>')}
$('revealDice').onchange=e=>{state.dice=e.target.checked;save();renderDice()};
function renderDice(){$('revealDice').checked=!!state.dice;$('diceList').innerHTML='<p class="dice-intro">'+esc(data.mechanics)+'</p>'+chs.map(c=>{let list=data.rolls.filter(r=>Number(r.chapter)===c.id);return '<section class="dice-group"><h2>Capitolo '+esc(c.roman)+' · '+esc(c.title)+'</h2>'+(state.dice||state.read.includes(c.id)?diceRows(list)+progressRows(c.id):'<p class="dice-empty">'+(list.length?list.length+' tiri registrati. Leggi il capitolo o mostra gli esiti.':'Nessun tiro registrato in questo capitolo.')+'</p>')+'</section>'}).join('')}

/* ---------- navigazione ---------- */
function go(hash){if(location.hash===hash)route();else location.hash=hash}
function route(){
  let hash=decodeURIComponent(location.hash||'#home');
  if(view==='reader'&&current){state.scroll[current.id]=Math.max(0,scrollY);save()}
  let chapter=hash.match(/^#cap-(\d+)$/);let c=chapter&&findChapter(Number(chapter[1]));
  let newView=c?'reader':hash==='#indice'?'index':hash.startsWith('#codex')?'codex':hash==='#registro'?'dice':'home';
  view=newView;current=null;document.body.classList.remove('bar-hidden');lastY=0;
  const views={home:'homeView',index:'indexView',reader:'readerView',codex:'codexView',dice:'diceView'};
  Object.entries(views).forEach(([name,id])=>$(id).classList.toggle('hidden',name!==view));
  document.querySelectorAll('[data-nav]').forEach(x=>{let active=(x.dataset.nav==='indice'&&(view==='index'||view==='reader'))||(x.dataset.nav==='codex'&&view==='codex')||(x.dataset.nav==='registro'&&view==='dice');if(active)x.setAttribute('aria-current','page');else x.removeAttribute('aria-current')});
  if(view==='reader')renderChapter(c,true);else{
    window.scrollTo(0,0);if(view==='home')renderHome();if(view==='index')renderIndex();if(view==='codex'){renderCodex($('codexSearch').value);if(hash.startsWith('#codex:'))openCodex(hash.slice(7))}if(view==='dice')renderDice();
    updateProgress();
  }
  document.title=(c?c.title+' · ':'')+'Le Valli di Nebbia';
}
document.querySelector('.skip').addEventListener('click',e=>{e.preventDefault();$('main').focus();$('main').scrollIntoView({block:'start'})});
window.addEventListener('hashchange',route);
document.addEventListener('keydown',e=>{if(e.altKey||e.ctrlKey||e.metaKey||$('modal').open||view!=='reader'||e.target.matches('input,textarea,select,button,a'))return;if(e.key==='ArrowRight'){e.preventDefault();$('nextChapter').click()}if(e.key==='ArrowLeft'&&!$('prevChapter').disabled){e.preventDefault();$('prevChapter').click()}});
route();
