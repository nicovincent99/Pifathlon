// Mini-jeu « Baratin ». Un mot rare apparaît, chacun invente une définition, puis tout le monde cherche la vraie.
// baratin.json : {m: mot, n: nature, d: définition, i: dessin, k: petite phrase}. On AJOUTE toujours à la fin :
// chaque joueur retient les mots déjà vus par leur position dans la liste.
let BANQUE=[],DESSINS={};
fetch('baratin.json').then(r=>r.json()).then(l=>{BANQUE=l}).catch(()=>{});
fetch('dessins.json').then(r=>r.json()).then(l=>{DESSINS=l}).catch(()=>{});
const MASCOTTE=`<svg viewBox="0 0 460 470" class="ba-masc" aria-hidden="true"><circle cx="270" cy="250" r="190" fill="#2f59e4"></circle><path d="M196 396c-6 40-10 52-30 60h74l6-56zM300 398l10 58h66c-22-10-32-24-38-60z" fill="#101c4d"></path><ellipse cx="270" cy="262" rx="112" ry="142" fill="#d92f27"></ellipse><path d="M322 136c76 52 78 200 8 252 82-6 104-226-8-252z" fill="#a81f1a"></path><path d="M372 300c44 6 62-22 54-66" fill="none" stroke="#d92f27" stroke-width="30" stroke-linecap="round"></path><path d="M172 118h196" stroke="#ffca2b" stroke-width="24" stroke-linecap="round" transform="rotate(6 270 118)"></path><path d="M364 128l44-20M366 132l42 18" stroke="#ffca2b" stroke-width="13" stroke-linecap="round"></path><circle cx="206" cy="194" r="30" fill="#fff"></circle><circle cx="284" cy="194" r="30" fill="#fff"></circle><circle cx="222" cy="188" r="12" fill="#101c4d"></circle><circle cx="300" cy="188" r="12" fill="#101c4d"></circle><path d="M176 148l44-10M268 140l44 14" stroke="#101c4d" stroke-width="8" stroke-linecap="round"></path><path d="M200 330q44 30 88-10" fill="none" stroke="#101c4d" stroke-width="9" stroke-linecap="round"></path><g id="arbre"><path d="M268 228L34 240V280L268 296c14-8 20-20 20-34s-6-26-20-34z" fill="#dfa765" stroke="#7a4a20" stroke-width="5" stroke-linejoin="round"></path><path d="M280 278c-3 6-7 11-12 15L36 277V268L268 277z" fill="#bd7f42"></path><path d="M66 250q34 7 70 0M160 246q36 8 78 0M92 262h56M176 262h34M220 262h30" fill="none" stroke="#a96c33" stroke-width="4" stroke-linecap="round"></path><ellipse cx="196" cy="256" rx="13" ry="7" fill="#bd7f42" stroke="#7a4a20" stroke-width="3.5"></ellipse><ellipse cx="34" cy="260" rx="11" ry="20" fill="#f6dcae" stroke="#7a4a20" stroke-width="5"></ellipse><ellipse cx="34" cy="260" rx="4.5" ry="9" fill="none" stroke="#a96c33" stroke-width="3"></ellipse><path d="M92 238l-12-34" stroke="#7a4a20" stroke-width="9" stroke-linecap="round"></path><path d="M81 206c-4-24-22-36-46-34 0 24 18 38 46 34z" fill="#43b05c" stroke="#1d6b35" stroke-width="4"></path><path d="M84 210c20 6 34-2 40-22-20-6-36 2-40 22z" fill="#43b05c" stroke="#1d6b35" stroke-width="4"></path></g></svg>`;
const BA={
 max:120,teintes:['#a8380f','#0b6152','#8c1c4a','#0e1538','#5b2a86','#7a4a12','#14606e','#7d1f1f'],
 vide:new Set('avec dans sans pour dont celui celle ceux chez entre plus tres quel quelqu quelque chose quand fait faire parlant langage langue ancien ancienne autre petit petite grand grande comme aussi elle sont sert argot familierement familier plaisanterie populaire'.split(' ')),
 plat:s=>s.toLowerCase().replace(/œ/g,'oe').normalize('NFD').replace(/[\u0300-\u036f]/g,''),
 racines:s=>new Set((BA.plat(s).match(/[a-z]{4,}/g)||[]).filter(m=>!BA.vide.has(m)).map(m=>m.slice(0,5))),
 // la proposition dit-elle déjà la vraie définition ?
 proche(t,vraie){if(BA.nu(t)===BA.nu(vraie))return true;const b=BA.racines(vraie),a=BA.racines(t),k=[...b].filter(r=>a.has(r)).length;return b.size>0&&k>=Math.min(2,b.size)&&k/b.size>=.6},
 nu:s=>BA.plat(s).replace(/[^a-z0-9]+/g,' ').trim(),
 // majuscule au début, point à la fin, espaces : toujours fait ici, sans réseau
 finir(t){t=t.replace(/\s+/g,' ').trim().replace(/^[«"“\s]+|[»"”\s]+$/g,'').replace(/’/g,"'").replace(/\s+([,.])/g,'$1').replace(/[\s.!?…,;:]+$/,'');return t?t[0].toLocaleUpperCase('fr')+t.slice(1)+'.':''},
 // orthographe et accords : LanguageTool (service public). En panne ou trop lent : on garde le texte tel quel.
 async corriger(t){t=BA.finir(t);const fin=AbortSignal.timeout(4000);try{
  for(let tour=0;tour<2;tour++){const r=await fetch('https://api.languagetool.org/v2/check',{method:'POST',body:new URLSearchParams({language:'fr',text:t}),signal:fin});if(!r.ok)break;
   const c=BA.appliquer(t,(await r.json()).matches);if(c.t===t&&!c.reste)break;t=BA.finir(c.t)}}catch{}return t},
 appliquer(t,fautes){let s='',de=0,finPrec=-9,reste=false;for(const f of [...fautes].sort((a,b)=>a.offset-b.offset)){
   if(/STYLE|REDUNDANCY|REPETITION|TYPOGRAPHY/i.test(f.rule?.category?.id||''))continue;
   const a=t.slice(f.offset,f.offset+f.length),e=v=>ecart(a,v)-(BA.plat(a)===BA.plat(v)?1:0);
   // la plus proche ; à égalité la plus longue, car on oublie une lettre plus souvent qu'on n'en ajoute
   const l=(f.replacements||[]).slice(0,8).map((x,i)=>({v:x.value,e:e(x.value),i})).sort((x,y)=>x.e-y.e||y.v.length-x.v.length||x.i-y.i);
   if(!l.length||f.offset<de)continue;
   // un mot inconnu trop loin de toute correction est sans doute inventé exprès
   if(f.rule?.issueType==='misspelling'&&(l[0].e>Math.max(1.5,a.length/3)||(f.offset&&/^\p{Lu}/u.test(a))))continue;
   // deux fautes collées : la première peut rendre la seconde suspecte à tort, on fait relire après
   if(f.offset<=finPrec+1){reste=true;continue}
   s+=t.slice(de,f.offset)+l[0].v;de=finPrec=f.offset+f.length}return{t:s+t.slice(de),reste}},
 // surligne ce qui a changé
 diff(o,n){const a=o.trim().split(/\s+/),b=n.split(' '),L=Array.from({length:a.length+1},()=>new Array(b.length+1).fill(0));
  for(let i=a.length;i--;)for(let j=b.length;j--;)L[i][j]=a[i]===b[j]?1+L[i+1][j+1]:Math.max(L[i+1][j],L[i][j+1]);
  let i=0,j=0;const out=[];while(j<b.length){if(i<a.length&&a[i]===b[j]){out.push(esc(b[j]));i++;j++}else if(i<a.length&&L[i+1][j]>L[i][j+1])i++;else{const x=a[i]||'',y=b[j];
    if(y===x+'.')out.push(esc(x)+'<mark>.</mark>');else if(x&&y.slice(1)===x.slice(1))out.push(`<mark>${esc(y[0])}</mark>${esc(y.slice(1))}`);else out.push(`<mark>${esc(y)}</mark>`);
    if(i<a.length&&L[i+1][j+1]>=L[i][j+1])i++;j++}}return out.join(' ')},
 // nez en bois, de plus en plus long
 nez(w,h=26){const k=h/26,W=Math.round(w/k),G='#7a4a20';let g=`<path d="M0 3L${W-7} 6V20L0 23z" fill="#dfa765" stroke="${G}" stroke-width="2" stroke-linejoin="round"/><path d="M0 17L${W-7} 16V19L0 22z" fill="#bd7f42"/>`;
  for(let x=22;x<W-30;x+=62){const l=Math.min(46,W-24-x);g+=`<path d="M${x} 9q${l/2} 3 ${l} 0M${x+14} 13.5h${Math.max(6,l-22)}" fill="none" stroke="#a96c33" stroke-width="1.5" stroke-linecap="round"/>`}
  if(W>=140)g+=`<ellipse cx="${Math.round(W*.62)}" cy="13" rx="6" ry="3.4" fill="#bd7f42" stroke="${G}" stroke-width="1.4"/>`;
  g+=`<ellipse cx="${W-7}" cy="13" rx="4.5" ry="7.4" fill="#f6dcae" stroke="${G}" stroke-width="2"/><ellipse cx="${W-7}" cy="13" rx="1.6" ry="3" fill="none" stroke="#a96c33" stroke-width="1.3"/>`;
  if(W>=80){const t=W-32;g+=`<path d="M${t} 6l5-11" stroke="${G}" stroke-width="3.4" stroke-linecap="round"/><path d="M${t+4}-4c0-9 8-13 17-12 0 9-7 14-17 12z" fill="#43b05c" stroke="#1d6b35" stroke-width="1.6"/><path d="M${t+3}-2c-8 1-13-3-14-10 8-1 13 3 14 10z" fill="#43b05c" stroke="#1d6b35" stroke-width="1.6"/>`}
  return`<svg class="ba-nez" viewBox="0 0 ${W} 26" width="${w}" height="${h}" aria-hidden="true">${g}</svg>`},
 dessin(i,t=132){const d=DESSINS[i];if(!d)return'';const u='d'+i+'-';return`<svg viewBox="0 0 ${d[0]} ${d[0]}" width="${t}" height="${t}" aria-hidden="true">${d[1].replace(/id="/g,'id="'+u).replace(/url\(#/g,'url(#'+u).replace(/href="#/g,'href="#'+u)}</svg>`},
 image(q){if(q.m==='zinzolin')return'';if(q.m==='nycthémère')return`<div class="ba-jn"><span>${BA.dessin('sun',92)}</span><span>${BA.dessin('crescent-moon',88)}</span></div>`;return`<div class="ba-des">${BA.dessin(q.i)}</div>`},
 teinte(q){return q.m==='zinzolin'?'#6c0277':q.m==='nycthémère'?'#0e1538':BA.teintes[[...q.m].reduce((s,c)=>s+c.charCodeAt(0),0)%BA.teintes.length]},
 // mots déjà vus, une case par mot, pour tenir en quelques centaines de caractères
 coder(l){const o=new Uint8Array(Math.ceil((Math.max(-1,...l)+1)/8));for(const i of l)o[i>>3]|=1<<(i&7);return btoa(String.fromCharCode(...o))},
 decoder(s){try{const o=Uint8Array.from(atob(s),c=>c.charCodeAt(0)),l=[];o.forEach((b,i)=>{for(let k=0;k<8;k++)if(b>>k&1)l.push(i*8+k)});return l}catch{return[]}},
 // mélange identique sur tous les appareils : si l'hôte change au même moment, chacun garde les mêmes lettres
 ordre(l,cle,f){const h=t=>{let x=2166136261;for(const c of cle+t){x^=c.charCodeAt(0);x=Math.imul(x,16777619)}x^=x>>>15;x=Math.imul(x,2246822519);return(x^x>>>13)>>>0};return l.map(x=>[h(f(x)),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1])},
 maj1:m=>m[0].toLocaleUpperCase('fr')+m.slice(1),
 tempsVote:j=>j.defs.length>7?45:30
};

JEUX.baratin={nom:'Baratin',court:'Invente une définition que tout le monde va croire',dispo:true,min:3,note:'3 joueurs et plus',
 regles:"Un mot rare mais bien réel apparaît. Invente-lui une fausse définition, puis retrouve la vraie parmi celles des autres. 200 points si tu la trouves, 100 points par joueur que tu pièges.",
 reglages:[{k:'bmots',nom:'Mots',choix:[3,5,8],def:5},{k:'becrit',nom:"Temps d'écriture",choix:[45,60,90],def:60,u:' s'}],
 pret:()=>BANQUE.length>0,
 cleRep:et=>`${et.partie}-${et.i}-b${et.jeu.k}`,
 // pendant l'annonce, chacun envoie la liste des mots qu'il a déjà vus
 avant(et,cx){if(BANQUE.length&&et.pids.includes(cx.moi))cx.repondre({cle:`vus-${et.partie}-${et.i}`,v:BA.coder(mem.get('bvus',[]))})},
 demarrer(et){const n=new Map;for(const p of et.pids){const r=R[p];if(r?.cle===`vus-${et.partie}-${et.i}`&&typeof r.v==='string')for(const i of BA.decoder(r.v))n.set(i,(n.get(i)||0)+1)}
  const l=BANQUE.map((q,i)=>[(n.get(i)||0)+Math.random()*.9,i]).sort((a,b)=>a[0]-b[0]).slice(0,et.reglages.bmots).map(x=>x[1]);
  const j={l,k:-1,pts:{},pi:{},bo:{},best:null};for(const p of et.pids)j.pts[p]=j.pi[p]=j.bo[p]=0;this.suivant(j);return j},
 suivant(j){j.k++;if(j.k>=j.l.length)return false;const q=BANQUE[j.l[j.k]];j.q={m:q.m,n:q.n};j.etape='ecrit';j.defs=j.s=j.rev=j.votes=null;return true},
 // tous ont fini : deux secondes et demie de battement, pour lire sa correction ou changer d'avis
 battement(cle,tous){if(!tous){this.g=null;return false}if(this.g!==cle){this.g=cle;this.gt=Date.now()}return Date.now()-this.gt>2500},
 tic(et,{ecoule,enLigne,rep,forcer}){const j=et.jeu,c=this.cleRep(et);
  if(j.etape==='ecrit'){const a=p=>rep[p]?.cle===c&&typeof rep[p].v==='string'&&rep[p].v;
   if(!this.battement(c,et.pids.every(p=>a(p)||!enLigne(p))&&et.pids.some(a))&&ecoule<et.reglages.becrit*1000+2500)return false;
   const q=BANQUE[j.l[j.k]],m=new Map;for(const p of et.pids)if(a(p)){const t=rep[p].v.slice(0,160),k=BA.nu(t);if(!k||k===BA.nu(q.d))continue;m.has(k)?m.get(k).a.push(p):m.set(k,{t,a:[p]})}
   const l=[...m.values(),{t:q.d,a:null}];
   for(const x of BA.ordre(BANQUE.filter(x=>x.n===q.n&&x!==q),c+q.m,x=>x.m)){if(l.length>=4)break;l.push({t:x.d,a:[]})} // trop peu de propositions : le jeu complète
   const d=BA.ordre(l,c+q.m,x=>x.t);j.defs=d.map(x=>x.t);j.s=cacher(d.map(x=>x.a));j.etape='vote';return true}
  if(j.etape==='vote'){const cv=c+'v',A=montrer(j.s),a=p=>rep[p]?.cle===cv&&Number.isInteger(rep[p].v)&&rep[p].v in A&&!A[rep[p].v]?.includes(p);
   if(!this.battement(cv,et.pids.every(p=>a(p)||!enLigne(p))&&et.pids.some(a))&&ecoule<BA.tempsVote(j)*1000+2500)return false;
   const q=BANQUE[j.l[j.k]];j.q={m:q.m,n:q.n,d:q.d,i:q.i,...(q.k?{k:q.k}:{})};j.rev=A;j.votes={};
   for(const p of et.pids)if(a(p)){const i=rep[p].v;j.votes[p]=i;if(A[i]===null){j.pts[p]+=200;j.bo[p]++}else for(const o of A[i]){j.pts[o]+=100;j.pi[o]++}}
   A.forEach((o,i)=>{if(!o?.length)return;const v=et.pids.filter(p=>j.votes[p]===i);if(v.length>(j.best?.v.length||0))j.best={m:q.m,t:j.defs[i],p:o[0],v}});
   j.etape='revele';return true}
  if(!forcer)return false;return this.suivant(j)?true:'fin'},
 valeurs(et){const v={};for(const p of et.pids)v[p]=-et.jeu.pts[p];return v},
 detail:v=>`${-v} point${-v>1?'s':''} au baratin`,

 cle:et=>`${et.jeu.k}-${et.jeu.etape}`,
 vue(et,cx){const j=et.jeu,tete=`<div class="top"><span>Baratin · mot ${j.k+1} sur ${j.l.length}</span><span id="compte">${j.etape==='revele'?'Révélation':''}</span></div>`;
  if(j.etape==='ecrit'){const i=j.l[j.k],l=mem.get('bvus',[]);if(et.pids.includes(cx.moi)&&!l.includes(i))mem.set('bvus',[...l,i].slice(-Math.max(200,Math.floor((BANQUE.length||9999)*.85))))}
  this[j.etape](et,cx,j,tete)},
 ecrit(et,cx,j,tete){const c=this.cleRep(et),vraie=()=>BANQUE[j.l[j.k]]?.d||'',joue=et.pids.includes(cx.moi);if(this.br?.c!==c)this.br={c,t:'',n:0};const br=this.br;
  app.innerHTML=`<section class="play ba ba-ecrit">${tete}<div class="bar" id="bar"><i></i></div><div class="ba-duo"><div class="enamel ba-fiche"><p class="tag">Ce mot existe vraiment</p><h1>${esc(BA.maj1(j.q.m))}</h1><p class="ba-nat">${esc(j.q.n)}</p><div id="ba">${joue?'':'<p>Tu entres en jeu au prochain mini-jeu. En attendant, savoure les baratins des autres.</p>'}</div></div>${MASCOTTE}</div><div id="qui"></div><p class="ba-credit">Ta définition est envoyée à <a href="https://languagetool.org" target="_blank" rel="noopener">LanguageTool</a> pour corriger les fautes, sans ton pseudo.</p></section>`;
  if(!joue){cx.chrono(et.reglages.becrit,()=>{});return}
  const ici=()=>$('ba')&&this.br===br;
  const envoye=()=>{const r=cx.rep[cx.moi];if(!ici())return;$('ba').innerHTML=`<h2 class="h" tabindex="-1" id="ok">Baratin envoyé\u00a0!</h2><p class="ba-corr">${r.o&&r.o.trim()!==r.v?BA.diff(r.o,r.v):esc(r.v)}</p>${r.o&&r.o.trim()!==r.v?`<p class="tag">Corrigé automatiquement. Tu avais écrit : ${esc(r.o)}</p>`:''}<button class="light wide" id="mod">Modifier ma définition</button>`;
   $('mod').onclick=()=>{br.t=r.v;br.n++;cx.repondre({cle:c,v:null});formulaire(true)}};
  const formulaire=focus=>{$('ba').innerHTML=`<form id="f"><label for="g">Invente une définition que les autres vont croire</label><textarea id="g" rows="3" maxlength="${BA.max}" autocomplete="off" enterkeyhint="send"></textarea><p class="ba-aide"><span id="pv" aria-live="polite">Écris comme un dictionnaire, court et sérieux.</span><span id="nb"></span></p><button class="go wide" id="ok">Envoyer mon baratin</button></form>`;
   const g=$('g'),dire=(t,e)=>{$('pv').textContent=t;$('pv').className=e?'err':''},up=()=>{br.t=g.value;$('nb').textContent=`${g.value.length} sur ${BA.max}`;$('ok').disabled=BA.nu(g.value).length<3};
   g.value=br.t;g.oninput=()=>{dire('Écris comme un dictionnaire, court et sérieux.');up()};up();if(focus||matchMedia('(hover:hover)').matches)g.focus();
   g.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();if(!$('ok').disabled)$('f').requestSubmit()}};
   $('f').onsubmit=async e=>{e.preventDefault();const o=g.value;if(BA.nu(o).length<3)return;if(BA.proche(o,vraie()))return dire('Trop proche de la vraie définition\u00a0! Invente autre chose.',true);
    $('ok').disabled=g.disabled=true;$('ok').textContent='Je corrige les fautes…';const v=br.n?BA.finir(o):await BA.corriger(o);if(!ici()||br.fini)return;cx.repondre({cle:c,v,o});envoye()}};
  const r=cx.rep[cx.moi];r?.cle===c&&r.v?envoye():formulaire(false);
  br.env=()=>{const r=cx.rep[cx.moi];if(r?.cle===c&&r.v&&$('g')&&!$('g').value)envoye()}; // page rechargée : la réponse arrive après l'affichage
  cx.chrono(et.reglages.becrit,()=>{br.fini=true;const r=cx.rep[cx.moi];if(!(r?.cle===c&&r.v)&&BA.nu(br.t).length>=3&&!BA.proche(br.t,vraie())){cx.repondre({cle:c,v:BA.finir(br.t),o:br.t});envoye()}else if($('g')&&!(r?.cle===c&&r.v)){$('g').disabled=$('ok').disabled=true}else if($('mod'))$('mod').disabled=true})},
 vote(et,cx,j,tete){const c=this.cleRep(et)+'v',mien=montrer(j.s).findIndex(a=>a?.includes(cx.moi)),joue=et.pids.includes(cx.moi),L='ABCDEFGHIJKLMN';let choix=cx.rep[cx.moi]?.cle===c?cx.rep[cx.moi].v:null;
  app.innerHTML=`<section class="play ba ba-vote">${tete}<div class="bar" id="bar"><i></i></div><div class="ba-tv"><div><h1>${esc(BA.maj1(j.q.m))}</h1><p class="ba-nat">${esc(j.q.n)}</p></div><h2>Une seule définition est vraie. Laquelle\u00a0?</h2></div><div class="ba-defs">${j.defs.map((d,i)=>`<button data-i="${i}" aria-pressed="false" ${!joue||i===mien?'disabled':''} class="${i===mien?'mien':''}"><b>${L[i]}</b><span>${esc(d)}</span>${i===mien?'<small>La tienne</small>':''}</button>`).join('')}</div>${joue?'<button class="go wide" id="ok" disabled>Choisis une définition</button>':''}<div id="qui"></div></section>`;
  if(joue){const parti=()=>cx.rep[cx.moi]?.cle===c?cx.rep[cx.moi].v:null;
   const up=()=>{app.querySelectorAll('[data-i]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.i===choix));if(choix==null)return;const p=parti();$('ok').disabled=p===choix;$('ok').textContent=p===choix?`Vote envoyé pour la ${L[choix]}`:p==null?`Voter pour la ${L[choix]}`:`Changer pour la ${L[choix]}`};
   app.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{choix=+b.dataset.i;up()});this.upv=()=>{if(choix==null&&parti()!=null){choix=parti();up()}};$('ok').onclick=()=>{if(choix!=null){cx.repondre({cle:c,v:choix});up()}};up();
   cx.chrono(BA.tempsVote(j),()=>{if(choix!=null&&parti()==null)cx.repondre({cle:c,v:choix});app.querySelectorAll('.ba-defs button,#ok').forEach(b=>b.disabled=true)})
  }else cx.chrono(BA.tempsVote(j),()=>{})},
 maj(et,cx){const j=et.jeu;if(j.etape==='revele'||!$('qui'))return;if(et.pids.includes(cx.moi))j.etape==='vote'?this.upv?.():this.br?.env?.();const c=this.cleRep(et)+(j.etape==='vote'?'v':''),ok=et.pids.filter(p=>cx.rep[p]?.cle===c&&cx.rep[p].v!=null);
  $('compte').textContent=`${ok.length} sur ${et.pids.length} ont ${j.etape==='vote'?'voté':'fini'}`;$('qui').innerHTML=`<div class="jetons">${et.pids.map(p=>cx.pastille(p,ok.includes(p)?'fait':cx.enLigne(p)?'':'absent')).join('')}</div>`},
 // un nez et ses victimes
 ligne(cx,victimes,w){const n=victimes.length;if(!n)return`<div class="ba-n0">${BA.nez(40)}<span>Personne n'y a cru</span></div>`;const t=w<260?30:36,m=n>1?Math.min(14,Math.floor((w-64-n*t)/(n-1))):0;
  return`<div class="ba-n"><div class="ba-pousse">${BA.nez(w)}</div><div class="ba-vic" style="left:${w<260?14:34}px;--t:${t}px">${victimes.map((p,i)=>`<i style="${i?`margin-left:${m}px`:''}" title="${cx.nomDe(p)}">${cx.avatar(p)}</i>`).join('')}</div></div>`},
 revele(et,cx,j,tete){const q=j.q,A=j.rev,vrai=A.indexOf(null),v=i=>et.pids.filter(p=>j.votes[p]===i),ok=v(vrai),l=A.map((a,i)=>({a,i,v:v(i)})).filter(o=>o.a).sort((a,b)=>b.v.length-a.v.length||b.a.length-a.a.length);
  app.innerHTML=`<section class="play ba ba-rev">${tete}<div class="ba-duo"><div class="ba-cote"><div class="ba-vraie" style="background:${BA.teinte(q)}"><p class="ba-pt">La vraie définition</p><h1 class="${q.m.length>11?'long':''}">${esc(BA.maj1(q.m))}</h1><p class="ba-nat">${esc(q.n)}</p><p class="ba-def">${esc(q.d)}</p>${q.k?`<p>${esc(q.k)}</p>`:''}${BA.image(q)}<div class="ba-flair"><span>${ok.length>1?'Ils ont eu du flair':ok.length?'A eu du flair':"Personne ne l'a trouvée"}</span>${ok.length?`<b>+200${ok.length>1?' chacun':''}</b>`:''}</div>${ok.length?`<div class="ba-ok">${ok.map(p=>cx.nom(p)).join('')}</div>`:''}</div>
   ${cx.hote?`<button class="go wide" id="suite">${j.k<j.l.length-1?'Mot suivant':'Voir le bilan'}</button>`:`<p class="attente">${cx.nomHote()} passe à la suite.</p>`}</div>
   <div><h2 class="ba-t2">Plus le baratin a marché, plus le nez s'allonge</h2><ul class="ba-l" id="nl"></ul><button class="flag" id="flag">Signaler une erreur dans la vraie définition</button></div></div></section>`;
  const large=Math.max(150,$('nl').clientWidth-(innerWidth<600?140:190)),mx=Math.max(2,...l.map(o=>o.v.length));
  $('nl').innerHTML=l.map(o=>`<li><span class="ba-aut">${o.a.length?o.a.map(p=>cx.avatar(p)).join(''):'<i class="ba-jeu" aria-hidden="true">?</i>'}</span><div><p><b>${o.a.length?o.a.map(p=>cx.nomDe(p)).join(' et '):'Le jeu'}</b> ${esc(j.defs[o.i])}</p>${this.ligne(cx,o.v,Math.round(large*(.4+.6*o.v.length/mx)))}</div><b class="num ${o.v.length?'':'zero'}">${o.a.length?'+'+o.v.length*100:''}</b></li>`).join('');
  if(calme||cx.deja)app.querySelector('.ba').classList.add('fige');
  if($('suite'))$('suite').onclick=cx.suite;$('flag').onclick=e=>cx.signaler({id:'b'+j.l[j.k],q:q.m,a:q.d,s:'Baratin'},e.target)},
 // remplace la liste de l'écran des points
 bilan(et,d,cx){const j=et.jeu,l=Object.keys(d.pts).sort((a,b)=>d.v[a]-d.v[b]),mx=Math.max(1,...l.map(p=>-d.v[p])),pl=(n,s)=>`${n} ${n>1?s.split(' ').map(m=>m+'s').join(' '):s}`,b=j.best;
  return`<ul class="ans ba-bil">${l.map(p=>`<li class="${d.pts[p]===100?'win':''}"><span>${cx.nom(p)}<br><span class="tag">${pl(j.pi[p],'piégé')}, ${pl(j.bo[p],'bonne réponse')}</span></span><span class="ba-bn">${BA.nez(Math.round(30+110*-d.v[p]/mx))}<b>${loc(-d.v[p],0)}</b></span><b class="num">+${d.pts[p]}</b></li>`).join('')}</ul>
   ${b?`<div class="enamel ba-best"><h2 class="h">Le plus beau mensonge</h2><p><b>${esc(BA.maj1(b.m))}</b></p><p class="ba-def">« ${esc(b.t)} »</p><div class="ba-bl">${cx.avatar(b.p,'grand')}${this.ligne(cx,b.v,Math.min(250,innerWidth-190))}</div><p class="tag">${cx.nomDe(b.p)} a piégé ${b.v.length} joueur${b.v.length>1?"s d'un coup":''}</p></div>`:''}`}
};
