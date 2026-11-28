'use strict';
const VERSION='1.3', KEY='theprofessor:data';
// Un commentaire par note, de 0 à 10
const COMMENTS=["Tout reste à découvrir. On reprend le cours ?","C'est un début. Ne lâche rien !","Les premières notions arrivent.","Encore fragile : une relecture t'aidera.","Tu progresses, continue !","La moyenne est là. Vise plus haut !","Pas mal du tout !","Bon travail !","Très bien, le cours rentre !","Excellent, presque parfait !","Parfait ! Le professeur s'incline."];
const $app=document.getElementById('app');
let data=load(), choice={subject:'',course:''}, quiz=null;

function load(){try{const d=JSON.parse(localStorage.getItem(KEY));if(d&&d.courses&&d.done)return d}catch(e){}return{courses:{},done:{}}}
function save(){try{localStorage.setItem(KEY,JSON.stringify(data))}catch(e){alert("Impossible d'enregistrer sur ce téléphone.")}}
function el(tag,props={},...kids){const n=Object.assign(document.createElement(tag),props);n.append(...kids.filter(Boolean));return n}
function btn(text,fn,cls=''){return el('button',{type:'button',textContent:text,onclick:fn,className:cls})}
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a}
function screen(top,...kids){$app.replaceChildren(el('header',{},...top),el('main',{},...kids),el('footer',{textContent:'v'+VERSION}));scrollTo(0,0)}
function picture(file){const i=el('img',{className:'hero',alt:'Le professeur',src:file});i.onerror=()=>{i.onerror=null;i.src='placeholder.svg'};return i}
const backHome=()=>btn('‹ Accueil',home,'link');

let view=null, installEvent=null, installed=false;
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const ios=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
async function install(){
 if(!installEvent)return alert("Dans Safari : touche Partager, puis « Sur l'écran d'accueil ».");
 const e=installEvent;installEvent=null;e.prompt();await e.userChoice;if(view===home)home();
}
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;installed=false;if(view===home)home()});
addEventListener('appinstalled',()=>{installed=true;installEvent=null;if(view===home)home()});
function home(){quiz=null;view=home;screen([],el('h1',{textContent:'The Professor'}),picture('accueil.png'),btn('Commencer',choose,'primary'),btn('Mes stats',stats),
 !standalone()&&!installed&&(installEvent||ios)?btn("Installer l'application",install):null)}

const list=()=>Object.values(data.courses);
const remaining=c=>c.questions.filter(q=>!(data.done[c.id]||{})[q.id]);

function choose(){
 quiz=null;view=choose;
 if(!list().length)return screen([backHome()],el('p',{textContent:"Aucun cours pour l'instant."}),el('p',{className:'muted',textContent:'Connecte-toi à internet pour les recevoir.'}),btn('Réessayer',()=>sync(true),'primary'));
 const sel=(label,opts,value,fn)=>{const s=el('select',{ariaLabel:label},new Option(label,''),...opts.map(o=>new Option(o[1],o[0])));s.value=value;s.onchange=()=>fn(s.value);return s};
 const subjects=[...new Set(list().map(c=>c.matiere))].sort();
 if(!subjects.includes(choice.subject))choice={subject:'',course:''};
 const courses=list().filter(c=>c.matiere===choice.subject);
 const c=courses.find(x=>x.id===choice.course);
 const kids=[el('h2',{textContent:'Choisis ton QCM'}),sel('Matière',subjects.map(s=>[s,s]),choice.subject,v=>{choice={subject:v,course:''};choose()})];
 if(choice.subject)kids.push(sel('Cours',courses.map(x=>[x.id,x.cours]),choice.course,v=>{choice.course=v;choose()}));
 if(c){const left=remaining(c).length;
  kids.push(btn(`Aléatoire · ${c.questions.length} questions`,()=>start(c,c.questions),'primary'));
  const b=btn(left?`Non réussies · ${left} restante${left>1?'s':''}`:'Cours maîtrisé ✓',()=>start(c,remaining(c)));b.disabled=!left;kids.push(b)}
 screen([backHome()],...kids);
}

function start(course,pool){view=null;quiz={course,items:shuffle(pool).slice(0,10),i:0,good:0};question()}
function question(){
 const q=quiz.items[quiz.i];let picked=null;
 const verdict=el('p',{ariaLive:'polite'});
 const answers=shuffle(q.reponses).map(r=>{const b=btn(r.texte,()=>{picked=r;answers.forEach(a=>a.b.classList.toggle('sel',a.b===b));ok.disabled=false},'answer');return{r,b}});
 const ok=btn('Valider',()=>{
  answers.forEach(a=>{a.b.disabled=true;a.b.classList.remove('sel');if(a.r.correcte){a.b.classList.add('good');a.b.textContent='✓ '+a.r.texte}else if(a.r===picked){a.b.classList.add('bad');a.b.textContent='✗ '+a.r.texte}});
  if(picked.correcte){quiz.good++;(data.done[quiz.course.id]||(data.done[quiz.course.id]={}))[q.id]=true;save()}
  verdict.textContent=picked.correcte?'Bonne réponse !':'Mauvaise réponse';
  const svg=q.schema&&quiz.course.schemas&&quiz.course.schemas[q.schema];
  if(str(q.explication)||str(svg)){
   // le schéma est affiché comme une image : aucun script ne peut s'y exécuter
   const img=str(svg)?el('img',{className:'schema',alt:'Schéma explicatif',src:'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)}):null;
   if(img)img.onerror=()=>img.remove();
   verdict.after(el('div',{className:'card'},str(q.explication)?el('p',{textContent:q.explication}):null,img));
  }
  const next=btn(quiz.i+1<quiz.items.length?'Suivant':'Voir ma note',()=>{quiz.i++;quiz.i<quiz.items.length?question():result()},'primary');
  ok.replaceWith(next);
  verdict.scrollIntoView({behavior:'smooth',block:'nearest'});
 },'primary');
 ok.disabled=true;
 screen([btn('✕ Quitter',()=>{if(confirm('Quitter ce QCM ? Les points déjà gagnés sont conservés.'))choose()},'link'),el('span',{textContent:`${quiz.i+1} / ${quiz.items.length}`})],
  el('p',{className:'q',textContent:q.question}),...answers.map(a=>a.b),verdict,ok);
}
function result(){
 view=null;
 const n=quiz.items.length,note=Math.round(quiz.good*10/n);
 screen([],el('p',{className:'score',textContent:note+' / 10'}),n<10?el('p',{className:'muted',textContent:`${quiz.good} bonne(s) réponse(s) sur ${n}`}):null,
  picture(`note-${note}.png`),el('h2',{textContent:COMMENTS[note]}),btn('Nouveau QCM',choose,'primary'),btn('Accueil',home));
}

const points=c=>c.questions.length-remaining(c).length;
function progress(label,p,t){const i=el('i');i.style.width=(t?100*p/t:0)+'%';return el('div',{},el('div',{className:'row'},el('span',{textContent:label}),el('span',{textContent:`${p} / ${t}`})),el('div',{className:'bar'},i))}
function stats(){
 view=stats;
 const cards=[...new Set(list().map(c=>c.matiere))].sort().map(m=>{
  const cs=list().filter(c=>c.matiere===m),sum=f=>cs.reduce((a,c)=>a+f(c),0);
  return el('section',{className:'card'},el('h2',{textContent:m}),progress('Total',sum(points),sum(c=>c.questions.length)),...cs.map(c=>progress(c.cours,points(c),c.questions.length)))});
 screen([backHome()],el('h2',{textContent:'Ma progression'}),...(cards.length?cards:[el('p',{className:'muted',textContent:"Aucun cours pour l'instant."})]),
  btn('Sauvegarder mes données',backup),btn('Restaurer une sauvegarde',()=>pick(restore),'link'));
}
function pick(fn){const i=el('input',{type:'file',accept:'.json,application/json'});i.onchange=async()=>{try{fn(JSON.parse((await i.files[0].text()).replace(/^\uFEFF/,'')))}catch(e){alert('Fichier non valide : '+e.message)}};i.click()}
const str=s=>typeof s==='string'&&s.trim()!=='';
function check(c){
 if(!c||!str(c.id)||!str(c.matiere)||!str(c.cours)||!Array.isArray(c.questions)||!c.questions.length)throw Error('cours incomplet');
 if(['__proto__','constructor','prototype'].includes(c.id))throw Error('identifiant interdit');
 const ids=new Set();
 c.questions.forEach((q,k)=>{if(!q||!str(q.id)||ids.has(q.id)||!str(q.question)||!Array.isArray(q.reponses)||q.reponses.length!==3||!q.reponses.every(r=>r&&str(r.texte)&&typeof r.correcte==='boolean')||q.reponses.filter(r=>r.correcte).length!==1)throw Error('question '+(k+1)+' incorrecte');ids.add(q.id)});
 return{id:c.id,matiere:c.matiere.trim(),cours:c.cours.trim(),questions:c.questions,schemas:c.schemas};
}
function backup(){const a=el('a',{href:URL.createObjectURL(new Blob([JSON.stringify({app:'theprofessor',data})],{type:'application/json'})),download:'theprofessor-sauvegarde.json'});a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
function restore(f){
 if(!f||f.app!=='theprofessor'||!f.data||!f.data.courses||!f.data.done)throw Error("ce n'est pas une sauvegarde");
 Object.values(f.data.courses).forEach(check);
 if(!confirm('Remplacer les cours et la progression actuels ?'))return;data=f.data;save();stats();
}
// Cours : détectés automatiquement dans le dossier « cours » du dépôt GitHub
function repoApi(){
 if(!location.hostname.endsWith('.github.io'))return null;
 const owner=location.hostname.split('.')[0],first=location.pathname.split('/')[1];
 const repo=first&&!first.includes('.')?first:location.hostname;
 return `https://api.github.com/repos/${owner}/${repo}/contents/cours`;
}
let syncing=false,lastSync=0;
async function sync(force){
 if(syncing||(!force&&Date.now()-lastSync<300000))return;
 syncing=true;lastSync=Date.now();
 try{
  const names=new Set(data.files||[]);
  try{const r=await fetch(repoApi(),{cache:'no-cache'});if(r.ok)(await r.json()).filter(f=>f.type==='file'&&/\.json$/i.test(f.name)).forEach(f=>names.add(f.name))}catch(e){}
  let changed=false;
  for(const name of names){
   try{
    const r=await fetch('cours/'+encodeURIComponent(name),{cache:'no-cache'});if(!r.ok)continue;
    const c=check(JSON.parse((await r.text()).replace(/^\uFEFF/,'')));
    if(JSON.stringify(data.courses[c.id])!==JSON.stringify(c)){data.courses[c.id]=c;changed=true}
    if(!(data.files||[]).includes(name)){(data.files||(data.files=[])).push(name);changed=true}
   }catch(e){console.warn('Cours ignoré :',name,e.message)}
  }
  if(changed){save();if(view===choose||view===stats)view()}
 }finally{syncing=false}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});
addEventListener('online',()=>sync(true));
home();
sync(true);
if('serviceWorker' in navigator){const had=!!navigator.serviceWorker.controller;let reloaded=false;
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had&&!reloaded&&!quiz){reloaded=true;location.reload()}});
 navigator.serviceWorker.register('sw.js').then(r=>r.update()).catch(()=>{})}
