// Mini-jeu « À la louche ». Chaque mini-jeu fournit : infos, demarrer, tic (hôte), cle, vue, maj.
let QUESTIONS=[];
fetch('questions.json').then(r=>r.json()).then(l=>{QUESTIONS=l}).catch(()=>{});
const BLANK=10; // sans réponse : ×10, ou le pire multiple de la question s'il est plus élevé
const ML={
 gauss(){return Math.sqrt(-2*Math.log(1-Math.random()))*Math.cos(2*Math.PI*Math.random())},
 shuffle(a){a=[...a];for(let i=a.length;i>1;){const j=Math.floor(Math.random()*i--);[a[i],a[j]]=[a[j],a[i]]}return a},
 bot(a){const v=Math.max(1,a*Math.exp(1.1*ML.gauss())),p=10**Math.max(0,Math.floor(Math.log10(v))-1);return Math.max(1,Math.round(v/p)*p)},
 pick(pool,n,seen){ // une question par famille, familles tirées au sort, jamais trop du même thème
  const old=new Map(seen.map((id,i)=>[id,i])),fam=new Map;for(const q of pool)fam.set(q.g,[...(fam.get(q.g)||[]),q]);
  const themes=new Set(pool.map(q=>q.t)).size,cap=Math.max(1,Math.ceil(n/Math.min(themes,6))),nb={},out=[];
  const order=[...fam.values()].map(l=>{const f=l.filter(q=>!old.has(q.id));return{l:f.length?f:l,k:(f.length?0:10)+Math.random()**(1/Math.sqrt(l.length))*-1}}).sort((a,b)=>a.k-b.k);
  for(const strict of[1,0])for(const o of order){if(out.length>=n)break;if(o.done)continue;const q=ML.shuffle(o.l)[0];if(strict&&(nb[q.t]||0)>=cap)continue;nb[q.t]=(nb[q.t]||0)+1;o.done=1;out.push(q)}
  if(out.length<n)out.push(...ML.shuffle(pool.filter(q=>!out.includes(q))).sort((a,b)=>old.has(a.id)-old.has(b.id)).slice(0,n-out.length));
  return ML.shuffle(out)},
 mult(v,a){return Math.max(v/a,a/v)},
 score(guesses,a){const m=guesses.map(v=>v==null?null:ML.mult(v,a)),worst=Math.max(BLANK,...m.filter(x=>x!=null));return m.map(x=>x??worst)},
 mean(l){return Math.exp(l.reduce((s,x)=>s+Math.log(x),0)/l.length)}, // moyenne géométrique
 parse(s){ // nombre ou calcul : 67 000 000 × 0,5 × 365
  s=s.replace(/[\s\u00a0\u202f']/g,'').replace(/[x*×]/gi,'*').replace(/[÷:]/g,'/').replace(/−/g,'-');
  const t=s.match(/[\d.,]+|[-+*/()]|./g)||[];let i=0;
  const num=x=>{if(/^\d{1,3}(\.\d{3})+$/.test(x))x=x.replace(/\./g,'');x=x.replace(',','.');return/^\d+(\.\d*)?$/.test(x)?+x:NaN};
  const atom=()=>{if(t[i]==='('){i++;const v=sum();return t[i++]===')'?v:NaN}return i<t.length?num(t[i++]):NaN};
  const prod=()=>{let v=atom();while(t[i]==='*'||t[i]==='/')v=t[i++]==='*'?v*atom():v/atom();return v};
  const sum=()=>{let v=prod();while(t[i]==='+'||t[i]==='-')v=t[i++]==='+'?v+prod():v-prod();return v};
  const v=sum();return i===t.length&&v>0&&v<=1e24?v:null}
};
const LADLE='<svg viewBox="0 0 46 82" aria-hidden="true"><path d="M23 56V9c0-8 13-8 13 2" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path d="M3 50h40c0 18-9 26-20 26S3 68 3 50z" fill="#fff"/><ellipse cx="23" cy="50" rx="20" ry="6" fill="#ffca2b"/></svg>';
JEUX.louche={nom:'À la louche',court:'Estime des chiffres impossibles',dispo:true,min:1,
 regles:"Estime au plus juste. Deux fois trop haut ou deux fois trop bas donnent tous les deux ×2. Le multiple moyen le plus proche de ×1 gagne.",
 reglages:[{k:'questions',nom:'Questions',choix:[5,10,15],def:10},{k:'temps',nom:'Temps par question',choix:[30,60,90],def:60,u:' s'}],
 pret:()=>QUESTIONS.length>0,
 demarrer(et){ // hôte : état initial du mini-jeu
  const vues=mem.get('vues',[]),l=ML.pick(QUESTIONS,et.reglages.questions,vues);
  mem.set('vues',[...vues.filter(i=>!l.some(q=>q.id===i)),...l.map(q=>q.id)].slice(-(QUESTIONS.length-100)));
  const j={ids:l.map(q=>q.id),k:-1,m:{}};for(const p of et.pids)j.m[p]=[];JEUX.louche.suivante(et,j);return j},
 suivante(et,j){j.k++;const q=QUESTIONS.find(x=>x.id===j.ids[j.k])||QUESTIONS[j.k];j.q={id:q.id,q:q.q,u:q.u,t:q.t};j.etape='question';j.g=null},
 cleRep:et=>`${et.partie}-${et.i}-${et.jeu.k}`,
 // hôte, deux fois par seconde. Renvoie true si l'état a changé, 'fin' si le mini-jeu est terminé.
 tic(et,{ecoule,enLigne,rep,forcer}){const j=et.jeu,c=this.cleRep(et);
  if(j.etape==='question'){const a=p=>rep[p]?.cle===c;
   if(!(et.pids.every(p=>a(p)||!enLigne(p))&&et.pids.some(a))&&ecoule<et.reglages.temps*1000+2500)return false;
   const q=QUESTIONS.find(x=>x.id===j.q.id);j.q=q;const g=et.pids.map(p=>{const v=a(p)?rep[p].v:null;return Number.isFinite(v)&&v>0?v:null});
   j.g={};et.pids.forEach((p,i)=>j.g[p]=g[i]);ML.score(g,q.a).forEach((m,i)=>j.m[et.pids[i]].push(m));j.etape='revele';return true}
  if(!forcer&&ecoule<30000)return false;
  if(j.k<j.ids.length-1){this.suivante(et,j);return true}
  return'fin'},
 valeurs(et){const v={};for(const p of et.pids)v[p]=ML.mean(et.jeu.m[p]);return v},
 detail:v=>'multiple moyen '+fois(v),

 cle:(et,moi)=>`${et.jeu.k}-${et.jeu.etape}`,
 vue(et,cx){const j=et.jeu,q=j.q,tete=`<div class="top"><span>À la louche · ${j.k+1} sur ${j.ids.length}</span><span id="compte"></span></div><h2 class="q">${esc(q.q)}</h2>`;
  return j.etape==='question'?this.vueQuestion(et,cx,q,tete):this.vueRevele(et,cx,q,tete)},
 vueQuestion(et,cx,q,tete){const c=this.cleRep(et),joue=et.pids.includes(cx.moi);
  app.innerHTML=`<section class="play">${tete}<div class="bar" id="bar"><i></i></div>${joue?`<form class="enamel" id="f"><label for="g">Ton estimation${q.u?` (${esc(q.u)})`:''}</label><input class="big" type="text" inputmode="decimal" autocomplete="off" id="g"><p class="prev" id="pv" aria-live="polite"></p><div class="keys">${[['×','×'],['÷','÷'],['+','+'],['−','−'],['mille','×1000'],['million','×1000000'],['milliard','×1000000000']].map(([l,v])=>`<button type="button" class="light" data-v="${v}">${l}</button>`).join('')}</div><button class="go wide" id="ok">Valider</button></form>`:'<p class="enamel">Tu entres en jeu au prochain mini-jeu. En attendant, regarde les autres se tromper.</p>'}<div id="qui"></div></section>`;
  let envoye=cx.rep[cx.moi]?.cle===c;
  if(joue){const g=$('g'),pv=$('pv');
   const envoyer=()=>{const v=ML.parse(g.value);if(!v)return;envoye=true;cx.repondre({cle:c,v});g.blur();up()};
   const up=()=>{const v=ML.parse(g.value),ouvert=/[-+*/x×÷:−(]\s*$/i.test(g.value);pv.className='prev'+(g.value&&!v&&!ouvert?' err':'');
    pv.textContent=!g.value?(envoye?'Réponse envoyée.':'Un nombre ou un calcul.'):v?'= '+de(v,q.u)+(envoye?' · envoyé':''):ouvert?'…':'Entre un nombre ou un calcul, sans texte.';$('ok').disabled=!v;$('ok').textContent=envoye?'Changer ma réponse':'Valider'};
   if(envoye)g.value=String(cx.rep[cx.moi].v).replace('.',',');
   g.oninput=()=>{up()};up();if(!envoye&&matchMedia('(hover:hover)').matches)g.focus();
   app.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{const k=b.dataset.v;g.value=(!g.value&&k.length>1)?k.slice(1):g.value+k;up()});
   $('f').onsubmit=e=>{e.preventDefault();envoyer()};
   cx.chrono(et.reglages.temps,()=>{const r=cx.rep[cx.moi];if(r?.cle!==c)envoyer();$('ok').disabled=true})
  }else cx.chrono(et.reglages.temps,()=>{})},
 maj(et,cx){if(et.jeu.etape!=='question'||!$('qui'))return;const c=this.cleRep(et),ok=et.pids.filter(p=>cx.rep[p]?.cle===c);
  $('compte').textContent=`${ok.length} sur ${et.pids.length} ont répondu`;$('qui').innerHTML=`<div class="jetons">${et.pids.map(p=>cx.pastille(p,ok.includes(p)?'fait':cx.enLigne(p)?'':'absent')).join('')}</div>`},
 vueRevele(et,cx,q,tete){const j=et.jeu,vals=[...Object.values(j.g).filter(v=>v!=null),q.a],lo=Math.log(Math.min(...vals)),hi=Math.log(Math.max(...vals)),pos=v=>hi>lo?(Math.log(v)-lo)/(hi-lo)*100:50;
  app.innerHTML=`<section class="play">${tete}<div class="dial"><div class="rail">${et.pids.map(p=>j.g[p]==null?'':`<i style="left:${pos(j.g[p])}%;background:${cx.couleur(p)}"></i>`).join('')}<span id="ld" class="ld">${LADLE}</span></div><p class="num" id="cnt"></p><p id="src"></p></div><div id="res"></div></section>`;
  const cnt=$('cnt'),ld=$('ld');let raf;
  const fin=()=>{cancelAnimationFrame(raf);if(!$('cnt'))return;cnt.textContent=w(q.a)+(q.u&&q.u.length<4?' '+q.u:'');ld.style.left=pos(q.a)+'%';$('src').textContent=(q.n?q.n+' ':'')+'Source : '+q.s+'.';
   const l=et.pids.map(p=>({p,g:j.g[p],m:j.m[p][j.k]})).sort((a,b)=>a.m-b.m),moy=Object.entries(this.valeurs(et)).sort((a,b)=>a[1]-b[1]);
   $('res').innerHTML=`<ul class="ans">${l.map(o=>`<li class="${o.m===l[0].m&&l.length>1?'win':''}"><span>${cx.nom(o.p)}<br><span class="num">${o.g==null?'Pas de réponse':w(o.g)}</span></span><span class="res"><b class="num">${fois(o.m)}</b><span class="tag">${o.g==null?'temps écoulé':o.m<1.005?'pile':o.g>q.a?'trop haut':'trop bas'}</span></span></li>`).join('')}</ul>
   <div class="enamel"><h2 class="h">Multiple moyen</h2><ol class="score">${moy.map(([p,v])=>`<li><span>${cx.nom(p)}</span><div><i style="width:${Math.max(2,100-Math.log10(v)*50)}%"></i></div><b>${fois(v)}</b></li>`).join('')}</ol></div>
   ${cx.hote?`<button class="go wide" id="suite">${j.k<j.ids.length-1?'Question suivante':'Voir les points'}</button>`:`<p class="attente">${cx.nomHote()} passe à la suite.</p>`}<button class="flag" id="flag">Signaler une erreur dans cette question</button>`;
   if($('suite'))$('suite').onclick=cx.suite;$('flag').onclick=e=>cx.signaler(q,e.target)};
  if(calme||cx.deja)return fin();
  const t0=performance.now(),la=Math.log(q.a),pas=t=>{const k=Math.min(1,Math.max(0,(t-t0)/2600)),e=1-(1-k)**3,c=Math.max(lo,Math.min(hi,lo+(la-lo)*e+(1-k)**2*Math.sin(k*9)*(hi-lo)*.35));
   ld.style.left=(hi>lo?(c-lo)/(hi-lo)*100:50)+'%';cnt.textContent=w(Math.round(Math.exp(c)));k<1?raf=requestAnimationFrame(pas):fin()};raf=requestAnimationFrame(pas);setTimeout(()=>{if(!$('src')?.textContent)fin()},3200)}
};
