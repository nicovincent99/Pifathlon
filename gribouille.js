// Mini-jeu « Gribouille ». Un joueur dessine, les autres écrivent leurs propositions.
// Le dessin circule par morceaux dans rep/d000000000, rep/d000000001… : chaque morceau porte la clé du tour,
// donc les morceaux d'un tour précédent sont ignorés puis réutilisés.
const COEF=[1,1.2,1.5],NIV=['Facile','Moyen','Difficile'];
const cacher=o=>btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))),montrer=s=>JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s),c=>c.charCodeAt(0))));
const nu=s=>s.toLowerCase().replace(/œ/g,'oe').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim().replace(/^(le|la|les|l|un|une|des|du|de la)\s/,'').replace(/ /g,'');
function ecart(a,b){let p=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){const c=[i];for(let j=1;j<=b.length;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]!==b[j-1]));p=c}return p[b.length]}
// 2 : trouvé · 3 : le mot est noyé dans une phrase (caché aux autres, ne compte pas) · 1 : presque · 0 : non
const juge=(t,mot)=>{const a=nu(t),b=nu(mot),m=s=>' '+s.toLowerCase().replace(/œ/g,'oe').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim()+' ',x=m(t);
 if(a===b)return 2;if(x.includes(m(mot)))return x.trim().split(' ').length<=m(mot).trim().split(' ').length+2?2:3;
 return b.length>3&&a.length>2&&ecart(a,b)<=(b.length>8?2:1)?1:0};

const Toile={L:960,H:720,couleurs:['#101c4d','#ffffff','#8a93b5','#d92f27','#f07d1a','#ffca2b','#1f9d63','#8bd450','#1d43c6','#5cc8f2','#8a4fd0','#f29ac4','#7c4a2d','#f2c79b'],
 cle:null,liste:[],lu:0,cv:null,
 id:n=>'d'+String(n).padStart(9,'0'),
 init(cle,cv){if(this.cle!==cle){this.cle=cle;this.liste=[];this.lu=0}this.cv=cv;cv.width=this.L;cv.height=this.H;this.x=cv.getContext('2d',{willReadFrequently:true});this.x.lineCap=this.x.lineJoin='round';this.tout()},
 tout(){const x=this.x;x.fillStyle='#fff';x.fillRect(0,0,this.L,this.H);let d=0;this.liste.forEach((o,i)=>{if(o.e)d=i+1});for(let i=d;i<this.liste.length;i++){const o=this.liste[i];o.f?this.remplir(o.f):this.ligne(o,0)}},
 // un trait par segment : le rendu ne dépend pas du découpage des envois
 ligne(o,de){const x=this.x,p=o.p;x.strokeStyle=x.fillStyle=this.couleurs[o.c];x.lineWidth=o.w;if(!de){x.beginPath();x.arc(p[0],p[1],o.w/2,0,7);x.fill()}
  for(let k=Math.max(2,de);k<p.length;k+=2){x.beginPath();x.moveTo(p[k-2],p[k-1]);x.lineTo(p[k],p[k+1]);x.stroke()}},
 remplir([x0,y0,c]){const{L,H}=this,im=this.x.getImageData(0,0,L,H),d=new Uint32Array(im.data.buffer),k=y0*L+x0,s=im.data.slice(k*4,k*4+3),h=this.couleurs[c],n=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
  if(s.every((v,i)=>Math.abs(v-n[i])<3))return;const col=(255<<24|n[2]<<16|n[1]<<8|n[0])>>>0,vu=new Uint8Array(L*H),b=im.data,ok=i=>{if(vu[i])return false;const j=i*4;return Math.abs(b[j]-s[0])+Math.abs(b[j+1]-s[1])+Math.abs(b[j+2]-s[2])<90};
  const pile=[k];while(pile.length){let i=pile.pop();if(!ok(i))continue;const y=Math.floor(i/L);let g=i,r=i;while(g>y*L&&ok(g-1))g--;while(r<y*L+L-1&&ok(r+1))r++;
   for(let q=g;q<=r;q++){vu[q]=1;if(y>0&&ok(q-L)&&(q===g||!ok(q-L-1)))pile.push(q-L);if(y<H-1&&ok(q+L)&&(q===g||!ok(q+L-1)))pile.push(q+L)}}
  for(let i=0;i<vu.length;i++)if(vu[i]){d[i]=col;const y=i%L;if(y<L-1&&!vu[i+1])d[i+1]=col;if(y>0&&!vu[i-1])d[i-1]=col}
  this.x.putImageData(im,0,0)},
 // opérations : ['t',id,couleur,épaisseur,points] ['f',x,y,couleur] ['e'] tout effacer ['r'] annuler
 op(o){const l=this.liste;if(o[0]==='t'){let s=l.at(-1);if(s?.i!==o[1]){s={i:o[1],c:o[2],w:o[3],p:[]};l.push(s)}const de=s.p.length;s.p.push(...o[4]);this.ligne(s,de)}
  else if(o[0]==='f'){l.push({f:o.slice(1)});this.remplir(o.slice(1))}else if(o[0]==='e'){l.push({e:1});this.tout()}else if(o[0]==='r'){l.pop();this.tout()}},
 recevoir(rep){for(let m;(m=rep[this.id(this.lu)])?.cle===this.cle;this.lu++)for(const o of m.o)try{this.op(o)}catch(e){console.warn(e)}}
};

JEUX.dessin={nom:'Gribouille',court:"L'un dessine, les autres devinent.",dispo:true,min:3,note:'3 joueurs et plus',
 regles:"Chacun dessine à son tour. Les autres écrivent ce qu'ils voient : plus tu trouves vite, plus tu marques. Le dessinateur marque quand on trouve son mot. Lettres et chiffres interdits sur le dessin.",
 reglages:[{k:'tours',nom:'Dessins par joueur',choix:[1,2,3],def:1},{k:'tdessin',nom:'Temps de dessin',choix:[60,80,100],def:80,u:' s'}],
 pret:()=>true,
 cleRep:et=>`${et.partie}-${et.i}-g${et.jeu.k}`,
 demarrer(et){const j={ordre:[],k:-1,pts:{}},o=melange(et.pids);for(let t=0;t<et.reglages.tours;t++)j.ordre.push(...o);for(const p of et.pids)j.pts[p]=0;this.suivant(j,()=>true);return j},
 suivant(j,enLigne){do j.k++;while(j.k<j.ordre.length&&!enLigne(j.ordre[j.k]));if(j.k>=j.ordre.length)return false;
  const vus=mem.get('mots',[]);j.choix=cacher(MOTS.map((l,n)=>[melange(l.filter(m=>!vus.includes(m)))[0]||l[0],n]));j.dess=j.ordre[j.k];j.etape='choix';j.mot=null;j.fin=null;j.gagne={};return true},
 tic(et,{ecoule,enLigne,rep,forcer}){const j=et.jeu,c=this.cleRep(et),r=rep[j.dess];
  if(j.etape==='choix'){const n=r?.cle===c+'c'&&[0,1,2].includes(r.n)?r.n:null;
   if(!enLigne(j.dess)&&ecoule>3000)return this.suivant(j,enLigne)?true:'fin';
   if(n===null&&ecoule<20000)return false;const[m,niv]=montrer(j.choix)[n??0];mem.set('mots',[...mem.get('mots',[]),m].slice(-300));j.mot=cacher(m);j.niv=niv;j.etape='dessin';return true}
  if(j.etape==='dessin'){const T=et.reglages.tdessin*1000,m=montrer(j.mot),dev=et.pids.filter(p=>p!==j.dess);let neuf=false;
   for(const p of dev)if(!(p in j.gagne)&&rep[p]?.cle===c&&rep[p].l?.some(([t,su])=>!su&&juge(String(t),m)===2)){j.gagne[p]=Math.round((30+70*Math.max(0,1-ecoule/T))*COEF[j.niv]);neuf=true}
   // Plus qu'un seul joueur à chercher après une bonne réponse : il lui reste 10 secondes au maximum.
   if(neuf&&j.fin==null&&ecoule+10000<T&&dev.filter(p=>!(p in j.gagne)&&enLigne(p)).length===1)j.fin=ecoule+10000;
   if(ecoule>(j.fin??T)+1500||dev.every(p=>p in j.gagne||!enLigne(p))||(!enLigne(j.dess)&&ecoule>4000)){
    const s=Object.values(j.gagne).reduce((a,b)=>a+b,0);if(s)j.gagne[j.dess]=Math.round(s/dev.length);for(const p in j.gagne)j.pts[p]+=j.gagne[p];j.etape='mot';return true}
   return neuf}
  if(!forcer&&ecoule<12000)return false;return this.suivant(j,enLigne)?true:'fin'},
 valeurs(et){const v={};for(const p of et.pids)v[p]=-et.jeu.pts[p];return v},
 detail:v=>`${-v} point${-v>1?'s':''} au dessin`,

 cle:et=>`${et.jeu.k}-${et.jeu.etape}`,
 vue(et,cx){const j=et.jeu,c=this.cleRep(et),suisDess=j.dess===cx.moi,joue=et.pids.includes(cx.moi),tete=`<div class="top"><span>Gribouille · dessin ${j.k+1} sur ${j.ordre.length}</span><span id="compte"></span></div>`;
  this.fin?.();this.fin=null;
  if(j.etape==='choix'){app.innerHTML=`<section class="play">${tete}<div class="bar" id="bar"><i></i></div>${suisDess?`<h2 class="q">À toi de dessiner. Choisis ton mot.</h2><div class="mots">${montrer(j.choix).map(([m,n],i)=>`<button class="go" data-n="${i}">${esc(m)}<small>${NIV[n]} · points ×${COEF[n].toLocaleString('fr-FR')}</small></button>`).join('')}</div>`:`<h2 class="q">${cx.nomDe(j.dess)} choisit un mot…</h2>`}</section>`;
   app.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>{app.querySelectorAll('[data-n]').forEach(x=>x.disabled=true);cx.repondre({cle:c+'c',n:+b.dataset.n})});cx.chrono(20,()=>{});return}
  const mot=montrer(j.mot);
  if(j.etape==='mot'){const l=et.pids.map(p=>({p,g:j.gagne[p]||0})).sort((a,b)=>b.g-a.g);
   app.innerHTML=`<section class="play">${tete}<h2 class="q">C'était « ${esc(mot)} »</h2><canvas class="toile" id="cv"></canvas><ul class="ans">${l.map(o=>`<li class="${o.g&&o.g===l[0].g?'win':''}"><span>${cx.nom(o.p)}<br><span class="tag">${o.p===j.dess?'au crayon':o.g?'a trouvé':"n'a pas trouvé"} · ${j.pts[o.p]} au total</span></span><b class="num">+${o.g}</b></li>`).join('')}</ul>${cx.hote?`<button class="go wide" id="suite">${j.k<j.ordre.length-1?'Dessin suivant':'Voir les points'}</button>`:'<p class="attente">La suite arrive dans quelques secondes.</p>'}</section>`;
   Toile.init(c,$('cv'));Toile.recevoir(cx.rep);if($('suite'))$('suite').onclick=cx.suite;return}
  app.innerHTML=`<section class="play dessin">${tete}<p class="masque" id="masque"></p><div class="bar" id="bar"><i></i></div><p class="indice" id="ind" role="status"></p><ul class="bande" id="bande"></ul>${suisDess||!joue?'':'<form class="deux" id="f"><input type="text" id="g" maxlength="60" autocomplete="off" autocorrect="off" enterkeyhint="send" placeholder="Qu\'est-ce que c\'est ?" aria-label="Ta proposition"><button class="go">OK</button></form>'}<div class="zone"><canvas class="toile${suisDess?' actif':''}" id="cv" aria-label="Dessin en cours"></canvas>${suisDess?`<div class="outils"><div class="cols">${Toile.couleurs.map((h,i)=>`<button data-c="${i}" style="background:${h}" aria-label="Couleur ${i+1}" aria-pressed="${!i}"></button>`).join('')}</div><div class="acts">${[[5,'Fin'],[14,'Moyen'],[34,'Gros']].map(([s,t],i)=>`<button class="light" data-w="${s}" aria-pressed="${i===1}">${t}</button>`).join('')}<button class="light" id="pot" aria-pressed="false">Remplir</button><button class="light" id="ann">Annuler</button><button class="light" id="eff">Tout effacer</button></div></div>`:''}</div><ul class="fil${suisDess||!joue?' seul':''}" id="fil" aria-label="Discussion"></ul></section>`;
  Toile.init(c,$('cv'));this.fil=[`<li class="info">${cx.nomDe(j.dess)} dessine.</li>`];this.nb={};this.trouve={};this.su=this.presse=false;$('fil').innerHTML=this.fil[0];
  const lettres=[...mot].map((x,i)=>[x,i]).filter(([x])=>/\p{L}|\d/u.test(x)).map(([,i])=>i);let gr=[...c+mot].reduce((a,x)=>(a*31+x.charCodeAt(0))>>>0,7);const ordre=[...lettres].sort((a,b)=>((a+1)*gr%997)-((b+1)*gr%997)),max=Math.min(4,Math.floor(lettres.length/3));
  const T=et.reglages.tdessin;this.masquer=()=>{const e=cx.ecoule()/1000/T,n=suisDess||cx.moi in E.jeu.gagne?-1:Math.min(max,Math.max(0,Math.floor((e-.4)/(.5/Math.max(1,max)))+(e>=.4?1:0))),vis=ordre.slice(0,Math.max(0,n));
   if($('masque'))$('masque').innerHTML=n<0?`<b>${esc(mot)}</b>`:mot.split(' ').reduce((h,m)=>{const d=h.d;return{h:h.h+`<span>${[...m].map((x,i)=>!lettres.includes(d+i)?esc(x):`<i>${vis.includes(d+i)?esc(x):''}</i>`).join('')}</span>`,d:d+[...m].length+1}},{h:'',d:0}).h};
  if(suisDess)this.crayon(c,cx);
  else if(joue){let mes=cx.rep[cx.moi]?.cle===c?cx.rep[cx.moi].l:[],n=cx.rep[cx.moi]?.cle===c?cx.rep[cx.moi].n:0;
   $('f').onsubmit=ev=>{ev.preventDefault();const t=$('g').value.trim();if(!t)return;$('g').value='';const su=this.su||cx.moi in E.jeu.gagne,v=su?0:juge(t,mot);if(!su)$('ind').textContent=v===2?'Trouvé !':v===3?'Écris seulement le mot.':v===1?`« ${t} » : tu y es presque.`:'';if(v===2)this.su=true;mes=[...mes,[t,su?1:0]].slice(-12);cx.repondre({cle:c,l:mes,n:++n})};
   if(matchMedia('(hover:hover)').matches)$('g').focus()}
  cx.chrono(T,()=>{this.fin?.();if($('g'))$('g').disabled=true},()=>E?.jeu?.fin)},
 maj(et,cx){const j=et.jeu;if(j.etape!=='dessin'||!$('fil'))return;const c=this.cleRep(et),mot=montrer(j.mot),dev=et.pids.filter(p=>p!==j.dess);
  Toile.recevoir(cx.rep);this.masquer();$('compte').textContent=`${dev.filter(p=>p in j.gagne).length} sur ${dev.length} ont trouvé`;
  const initie=cx.moi===j.dess||cx.moi in j.gagne;let neuf=false;
  // Avant d'avoir trouvé, on lit les propositions des autres. Après, seuls le dessinateur et ceux qui ont trouvé se lisent.
  for(const p of dev){const r=cx.rep[p];if(p in j.gagne&&!this.trouve[p]){this.trouve[p]=1;this.fil.push(`<li class="ok">${cx.avatar(p)}<span><b>${cx.nomDe(p)}</b> a trouvé ! +${j.gagne[p]}</span></li>`);neuf=true;if(p===cx.moi&&$('g')){$('ind').textContent=`Trouvé ! +${j.gagne[p]}`;$('g').placeholder='Discute…'}}
   if(r?.cle===c&&Array.isArray(r.l)){const nb=Math.min(r.l.length,r.n-(this.nb[p]||0));if(nb>0){for(const m of r.l.slice(-nb)){if(!Array.isArray(m))continue;const t=String(m[0]).slice(0,60),v=juge(t,mot),li=k=>{this.fil.push(`<li${k}>${cx.avatar(p)}<span><b>${cx.nomDe(p)}</b> ${esc(t)}</span></li>`);neuf=true};
     if(m[1]){if(initie)li(' class="secret"')}else if(v!==2&&(v!==3||p===cx.moi||initie))li('')}this.nb[p]=r.n}}}
  if(j.fin!=null&&!this.presse){this.presse=true;this.fil.push('<li class="info">Plus que 10 secondes !</li>');neuf=true;if(!initie&&$('ind'))$('ind').textContent='Plus que 10 secondes !'}
  if(neuf){const f=$('fil');this.fil=this.fil.slice(-60);f.innerHTML=this.fil.join('');f.scrollTop=f.scrollHeight}
  const b=[...et.pids].sort((x,y)=>j.pts[y]-j.pts[x]).map(p=>`<li class="${p in j.gagne&&p!==j.dess?'ok':''} ${cx.enLigne(p)?'':'absent'}">${cx.avatar(p)}<span><b>${cx.nomDe(p)}</b><small>${p===j.dess?'dessine':j.pts[p]+' pts'}</small></span></li>`).join('');if(b!==$('bande')._h){$('bande').innerHTML=b;$('bande')._h=b}},
 crayon(c,cx){const cv=$('cv');Toile.recevoir(cx.rep);let col=0,w=14,pot=false,trait=null,ids=Toile.liste.length+Date.now()%1e6*1000,file=[],tampon=[];
  const env=()=>{if(tampon.length){file.push(['t',trait.i,trait.c,trait.w,tampon]);tampon=[]}while(file.length){const o=[];let t=0;while(file.length){const x=file[0];if(x[0]==='t'&&x[4].length>400){if(o.length)break;o.push([...x.slice(0,4),x[4].slice(0,400)]);x[4]=x[4].slice(400);break}const s=JSON.stringify(x).length;if(o.length&&t+s>3000)break;t+=s;o.push(file.shift())}cx.poster(Toile.id(Toile.lu++),{cle:c,o})}};
  const minut=setInterval(env,cx.lent?700:180),pt=e=>{const r=cv.getBoundingClientRect();return[Math.max(0,Math.min(Toile.L-1,Math.round((e.clientX-r.left)/r.width*Toile.L))),Math.max(0,Math.min(Toile.H-1,Math.round((e.clientY-r.top)/r.height*Toile.H)))]};
  const faire=o=>{if(trait)lever();env();file.push(o);Toile.op(o);env()},lever=()=>{if(!trait)return;env();trait=null};
  cv.onpointerdown=e=>{if(!e.isPrimary||e.button>0||!this.fin)return;e.preventDefault();const[x,y]=pt(e);if(pot)return faire(['f',x,y,col]);try{cv.setPointerCapture(e.pointerId)}catch{}lever();trait={i:++ids,c:col,w,x,y};tampon.push(x,y);Toile.op(['t',trait.i,col,w,[x,y]])};
  cv.onpointermove=e=>{if(!trait||!e.isPrimary)return;const p=[];for(const v of e.getCoalescedEvents?.().length?e.getCoalescedEvents():[e]){const[x,y]=pt(v);if(Math.hypot(x-trait.x,y-trait.y)<3)continue;trait.x=x;trait.y=y;p.push(x,y)}if(p.length){tampon.push(...p);Toile.op(['t',trait.i,trait.c,trait.w,p])}};
  cv.onpointerup=cv.onpointercancel=lever;
  const choisir=(s,b)=>app.querySelectorAll(s).forEach(x=>x.setAttribute('aria-pressed',x===b));
  app.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{col=+b.dataset.c;choisir('[data-c]',b)});
  app.querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>{w=+b.dataset.w;pot=false;choisir('[data-w],#pot',b)});
  $('pot').onclick=e=>{pot=true;choisir('[data-w],#pot',e.currentTarget)};$('ann').onclick=()=>Toile.liste.length&&faire(['r']);$('eff').onclick=()=>faire(['e']);
  this.fin=()=>{lever();env();clearInterval(minut);this.fin=null}}
};
