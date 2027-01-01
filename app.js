// Socle : accueil, salon, enchaînement des mini-jeux, points et classement.
// Un joueur est « hôte » : son appareil fait avancer la partie. S'il disparaît, le suivant prend le relais.
const app=$('app'),COULEURS=['#d92f27','#ffca2b','#1f9d63','#8a4fd0','#f07d1a','#0f9bb5','#e0569b','#6b7a2a','#7c4a2d','#4a5578'],MAX=10;
const VERSION='16';let debut=0,clePhase='',nbVu=0;
let net,code=null,moi=null,E=null,J={},R={},vu={},cleVue='',off=null,pouls=0,bat,erreur='',chronoT,deja=false,verrou;
const NOM=window.PIF.nom,copie=o=>JSON.parse(JSON.stringify(o));
const actifs=()=>Object.keys(J).filter(p=>J[p]&&!E?.exclus?.[p]).sort((a,b)=>J[a].a-J[b].a||(a<b?-1:1));
// « hors » : le joueur est revenu au salon pendant la partie en cours. Il est connecté, mais ne joue plus.
const hors=p=>!!J[p]?.hors&&E&&J[p].hors===E.partie&&E.phase!=='salon';
const present=p=>enLigne(p)&&!hors(p);
const auSalon=()=>E.phase==='salon'||hors(moi);
const enLigne=p=>p===moi||(J[p]&&!J[p].parti&&Date.now()-(vu[p]||0)<net.pouls*3.2);
const hote=()=>E?.hote===moi;
const couleur=p=>COULEURS[Math.max(0,Object.keys(J).sort((a,b)=>J[a].a-J[b].a||(a<b?-1:1)).indexOf(p))%10];
const brut=p=>J[p]?.nom||'Joueur';
const avatarOk=a=>Array.isArray(a)&&ANIMAUX[a[0]]&&COIFFES[a[1]];
const avatar=(p,c='')=>{let a=J[p]?.av;if(!avatarOk(a)){const n=[...p].reduce((s,x)=>s+x.charCodeAt(0),0);a=[n%10,(n>>3)%10]}return avatarSvg(a,couleur(p),c)};
// Réglages absents ou invalides (salon créé avec une ancienne version) : valeur par défaut, sinon les points deviennent NaN.
function normer(r,libre){if(!libre)for(const j of Object.values(JEUX))for(const x of j.reglages||[])if(!x.choix.includes(r[x.k]))r[x.k]=x.def;if(r.mode!=='mix'&&!JEUX[r.mode]?.dispo)r.mode='mix';if(!DUREES[r.duree])r.duree='moyen';return r}
// Pifathlon : une seule durée à choisir. On répartit ce temps entre les mini-jeux jouables, selon le nombre de joueurs.
// Gribouille passe d'abord (chacun dessine au moins une fois), les autres se partagent le reste.
const DUREES={rapide:{nom:'Rapide',min:10,part:.53,q:3,t:{temps:30,tdessin:45,tphoto:45,becrit:45}},moyen:{nom:'Moyen',min:20,part:.75,q:5,t:{temps:45,tdessin:60,tphoto:60,becrit:60}},long:{nom:'Long',min:30,part:.75,q:7,t:{temps:45,tdessin:80,tphoto:60,becrit:60}}};
// Quand on est nombreux, Gribouille dure longtemps : Rétroquiz et Baratin gardent alors chacun au moins la moitié de son temps, quitte à rallonger la partie.
function doser(k,n,p){const d=DUREES[k],r={...d.t,questions:1,photos:1,bmots:1,tours:1};let reste=d.min*60-20*p.length,dess=0;
 if(p.includes('dessin')){const un=SECONDES.dessin(r,n);if(un*2<=reste*.36)r.tours=2;dess=un*r.tours;reste-=dess}
 const a=p.filter(x=>x!=='dessin'),poids={louche:.7,photo:1.1,baratin:1.2},tot=a.reduce((s,x)=>s+poids[x],0),borne={louche:['questions',d.q,24],photo:['photos',3,18],baratin:['bmots',3,8]};
 for(const x of a){const[c,mi,ma]=borne[x],un=SECONDES[x](r,n);r[c]=Math.max(mi,Math.min(ma,Math.round(Math.max(reste*poids[x]/tot,x==='louche'?0:dess*d.part)/un)))}return r}
const SECONDES={louche:r=>r.questions*(r.temps*.55+12),dessin:(r,n)=>n*r.tours*(r.tdessin*.65+20),photo:r=>r.photos*(r.tphoto*.65+15),baratin:r=>r.bmots*(r.becrit*.8+41)};
const estimer=(r,n,p)=>Math.max(5,Math.ceil(p.reduce((s,k)=>s+20+(SECONDES[k]?.(r,n)||0),0)/300-.2)*5);
const contenu=(r,p)=>p.map(k=>({louche:`${r.questions} questions`,dessin:`${r.tours} dessin${r.tours>1?'s':''} par joueur`,photo:`${r.photos} photos`,baratin:`${r.bmots} mots`})[k]).filter(Boolean).join(', ');
const nom=p=>`<span class="pj">${avatar(p)}${esc(brut(p))}${p===moi?' <small>(toi)</small>':''}</span>`;
const pastille=(p,c='')=>`<span class="jeton ${c}">${avatar(p)}${esc(brut(p))}</span>`;
const ecrire=(k,v)=>net.ecrire(code,k,v).catch(e=>{erreur='La connexion a sauté. Nouvel essai en cours…';bandeau();console.warn(e)});
const bandeau=()=>{$('info').textContent=erreur;$('info').hidden=!erreur};
const adresse=h=>{try{history.replaceState(null,'',h)}catch{}};
const alea=(n,a)=>Array.from(crypto.getRandomValues(new Uint8Array(n)),x=>a[x%a.length]).join('');

// Début de l'étape en cours, pour les chronos : inchangé quand l'état bouge sans changer d'étape.
const phase=e=>[e.phase,e.partie,e.i,e.phase==='jeu'&&e.jeu?JEUX[e.programme[e.i]].cle(e,moi):''].join('|');
function etape(premier){const k=phase(E);if(k===clePhase)return;clePhase=k;const n=Date.now();debut=premier&&E.t0?n-Math.max(0,Math.min(110000,n-E.t0)):n}
function poser(modif){const e=copie(E);if(modif(e)===false)return;if(e.phase==='salon'&&e.perso){e.reglages={...e.perso,mode:e.reglages.mode,duree:e.reglages.duree};delete e.perso}e.seq++;if(phase(e)!==clePhase)e.t0=Date.now();E=e;etape();deja=false;ecrire('etat',e);rendre()}
function battre(parti){if(!code||!J[moi])return;pouls++;J[moi]={...J[moi],h:pouls+Math.random(),parti:!!parti};ecrire('joueurs/'+moi,J[moi])}

async function entrer(c,pseudo,creer,id,av,horsDe){
 net??=await Net.ouvrir();
 if(!creer&&!await net.existe(c))throw new Error("Ce salon n'existe pas. Vérifie le code.");
 quitter();code=c;moi=id||alea(10,'abcdefghijkmnpqrstuvwxyz23456789');J={};R={};vu={};E=null;cleVue='';clePhase='';erreur='';
 if(creer){E={ver:VERSION,seq:1,partie:0,hote:moi,phase:'salon',reglages:{mode:'mix',...Object.fromEntries(Object.values(JEUX).flatMap(j=>(j.reglages||[]).map(x=>[x.k,x.def]))),...mem.get('reglages2',{})},exclus:{}};normer(E.reglages);etape();await net.ecrire(c,'etat',E)}
 const attente=creer?null:new Promise((ok,ko)=>{const t0=Date.now(),t=setInterval(()=>{if(E){clearInterval(t);setTimeout(ok,500)}else if(Date.now()-t0>12000){clearInterval(t);ko(new Error('Le salon ne répond pas. Réessaie.'))}},100)});
 off=net.suivre(c,recevoir,e=>{erreur='Connexion perdue. Recharge la page pour revenir dans la partie.';bandeau();console.warn(e)});
 try{await attente;if(E.exclus[moi])throw new Error("L'hôte t'a retiré de ce salon.");if(!J[moi]&&actifs().filter(enLigne).length>=MAX)throw new Error(`Ce salon est complet : ${MAX} joueurs maximum.`)}catch(e){quitter();throw e}
 J[moi]={nom:pseudo,av,a:J[moi]?.a||Date.now(),h:0,parti:false,...(horsDe?{hors:horsDe}:{})};mem.set('pseudo',pseudo);mem.set('avatar',av);mem.set('id.'+c,moi);retenir();
 if(location.hash!=='#'+c)adresse('#'+c);
 battre();bat=setInterval(()=>battre(),net.pouls);try{verrou=await navigator.wakeLock?.request('screen')}catch{}
 rendre()}
const retenir=()=>mem.set('session',{c:code,moi,n:J[moi].nom,av:J[moi].av,hors:J[moi].hors},sessionStorage);
function quitter(){finVue();if(code&&J[moi]&&off)battre(true);off?.();off=null;clearInterval(bat);clearInterval(chronoT);code=null;E=null;barre();try{verrou?.release()}catch{}}

function recevoir(k,v,id){if(!v)return;
 if(k==='etat'){if(E&&v.seq<=E.seq)return;normer(v.reglages,v.perso);const avant=E;E=v;etape(!avant);deja=!avant;if(+v.ver>+VERSION&&mem.get('maj','',sessionStorage)!==v.ver){mem.set('maj',v.ver,sessionStorage);location.reload();return}
  if(v.ver!==VERSION){erreur='Le jeu a été mis à jour. Rechargez tous la page.';bandeau()}else if(erreur.startsWith('Le jeu a')){erreur='';bandeau()}if(v.exclus[moi]&&J[moi]){quitter();accueil("L'hôte t'a retiré de ce salon.");return}rendre()}
 else if(k==='joueurs'){if(id===moi&&J[moi]&&!v.parti)return;if(!J[id]||J[id].h!==v.h)vu[id]=Date.now();if(id===moi&&J[moi])return battre();const neuf=!J[id]||J[id].nom!==v.nom||J[id].parti!==v.parti||J[id].hors!==v.hors||String(J[id].av)!==String(v.av);J[id]=v;if(neuf&&J[moi])rendre()}
 else if(k==='rep'){R[id]=v;if(J[moi]&&E)majVue()}}

// ---- Déroulé, côté hôte ----
const enJeu=()=>actifs().filter(enLigne).length;
const jouable=(k,n)=>JEUX[k].dispo&&n>=JEUX[k].min&&!(JEUX[k].pair&&n%2);
const nbPresents=()=>actifs().filter(present).length;
function programme(r){const n=enJeu();return(r.mode==='mix'?Object.keys(JEUX):[r.mode]).filter(k=>jouable(k,n))}
function lancer(){poser(e=>{e.ver=VERSION;normer(e.reglages);e.programme=programme(e.reglages);if(!e.programme.length)return false;if(e.reglages.mode==='mix'){e.perso=e.reglages;e.reglages={...e.reglages,...doser(e.reglages.duree,enJeu(),e.programme)}}e.partie++;e.i=-1;e.scores={};e.hist=[];annoncer(e)})}
function annoncer(e){const n=e.i<0?enJeu():nbPresents();do e.i++;while(e.i<e.programme.length&&!jouable(e.programme[e.i],n));
 if(e.i>=e.programme.length){e.i=e.programme.length-1;e.phase='final';return}
 e.phase='intro';e.jeu=null;e.pids=actifs().filter(p=>enLigne(p)&&J[p].hors!==e.partie&&!e.exclus[p]).slice(0,MAX);e.pids.forEach(p=>e.scores[p]??=0)}
function cloturer(e){const v=JEUX[e.programme[e.i]].valeurs(e),pts=pointsParRang(v);e.hist.push({jeu:e.programme[e.i],v,pts});for(const p in pts)e.scores[p]=(e.scores[p]||0)+pts[p];e.phase='points'}
let pretA='';
function avancer(forcer){if(!hote())return;const ecoule=Date.now()-debut;
 if(E.phase==='intro'){if(forcer)pretA=clePhase;if(pretA===clePhase&&JEUX[E.programme[E.i]].pret())poser(e=>{e.phase='jeu';e.jeu=JEUX[e.programme[e.i]].demarrer(e)})}
 else if(E.phase==='jeu')poser(e=>{const r=JEUX[e.programme[e.i]].tic(e,{ecoule,enLigne:present,rep:R,forcer});if(r==='fin')cloturer(e);return!!r})
 else if(E.phase==='points'&&forcer)poser(e=>{if(e.i<e.programme.length-1)annoncer(e);else e.phase='final'})}
setInterval(()=>{if(!E||!J[moi])return;
 if(!enLigne(E.hote)){const l=actifs().filter(enLigne),s=l.find(present)||l[0];if(s===moi)poser(e=>{e.hote=moi})}
 if(hote()&&hors(moi)){const s=actifs().find(present);poser(e=>{if(s)e.hote=s;else e.phase='salon'});return}
 if(hote()&&E.phase==='salon'&&+E.ver<+VERSION){erreur='';bandeau();poser(e=>{e.ver=VERSION})}
 avancer(false);majVue()},500);
addEventListener('pagehide',()=>battre(true));
document.addEventListener('visibilitychange',async()=>{if(document.hidden||!code)return;battre();try{verrou=await navigator.wakeLock?.request('screen')}catch{}});

// ---- Écrans ----
const cx={get moi(){return moi},get rep(){return R},get hote(){return hote()},get deja(){return deja},enLigne:present,couleur,nom,avatar,pastille,nomHote:()=>esc(brut(E.hote)),nomDe:p=>esc(brut(p)),ecoule:()=>Date.now()-debut,get lent(){return net.nom==='claude'},poster(id,v){R[id]=v;ecrire('rep/'+id,v)},
 repondre(v){R[moi]=v;ecrire('rep/'+moi,v);majVue()},suite:()=>avancer(true),
 chrono(s,fini,limite){clearInterval(chronoT);const t0=debut,b=$('bar');const t=()=>{const r=(limite?.()??s*1000)-(Date.now()-t0);if(!b.isConnected)return clearInterval(chronoT);b.firstChild.style.width=Math.max(0,r/s/10)+'%';b.classList.toggle('hot',r<10000);if(r<=0){clearInterval(chronoT);fini()}};chronoT=setInterval(t,200);t()},
 async signaler(q,b){b.disabled=true;b.textContent='Envoi…';try{await net.signaler(q.id,{id:q.id,q:q.q,a:q.a,s:q.s,le:new Date().toISOString().slice(0,10)});b.textContent='Signalée, merci'}catch{b.textContent="Le signalement n'est pas passé"}}};

function rendre(){if(!E||!J[moi])return;const k=[E.phase,E.partie,E.i,hote(),E.phase==='jeu'?JEUX[E.programme[E.i]].cle(E,moi):''].join('|');
 barre();if(auSalon()){if(cleVue&&cleVue!==k)finVue();salon();cleVue='salon';return}
 if(k!==cleVue){const change=cleVue.split('|').filter((_,i)=>i!==3).join()!==k.split('|').filter((_,i)=>i!==3).join();if(!change)deja=true;cleVue=k;finVue();({intro,jeu:()=>JEUX[E.programme[E.i]].vue(E,cx),points,final})[E.phase]();if(change)scrollTo(0,0)}majVue()}
function majVue(){if(!E)return;if(auSalon()){if(enJeu()!==nbVu)return salon();app.querySelectorAll('[data-p]').forEach(l=>l.classList.toggle('absent',!enLigne(l.dataset.p)))}
 else if(E.phase==='jeu')JEUX[E.programme[E.i]].maj?.(E,cx)}

const finVue=()=>{clearInterval(chronoT);for(const j of Object.values(JEUX))j.fin?.()};
const barre=()=>{const v=!!(E&&J[moi]&&!auSalon());$('barre').hidden=!v;if(!v&&$('dlg').open)$('dlg').close()};
// Revenir au salon : seul (les autres continuent) ou, pour l'hôte, en arrêtant la partie de tous.
function sortirPartie(){const autres=actifs().filter(p=>p!==moi&&present(p)).length,h=hote(),d=$('dlg');
 d.innerHTML=`<h2 class="h">Quitter la partie ?</h2><p>${autres?'Les autres continuent sans toi. Tu peux revenir tant que la partie dure.':'Tu es seul dans la partie : elle va s\'arrêter.'}</p>${autres||!h?'<button class="go wide" id="dSeul">Revenir au salon</button>':''}${h?`<button class="${autres?'light':'go'} wide" id="dTous">${autres?'Arrêter la partie pour tout le monde':'Arrêter et revenir au salon'}</button>`:''}<button class="lien" id="dNon">Continuer à jouer</button>`;
 $('dNon').onclick=()=>d.close();if($('dTous'))$('dTous').onclick=()=>{d.close();if(hote())poser(e=>{e.phase='salon'})};
 if($('dSeul'))$('dSeul').onclick=()=>{d.close();if(!E||E.phase==='salon')return;J[moi].hors=E.partie;retenir();battre();const s=actifs().find(present);if(hote())poser(e=>{if(s)e.hote=s;else e.phase='salon'});else rendre()};
 d.showModal()}
$('retour').onclick=sortirPartie;
function accueil(msg=''){cleVue='';const h=location.hash.slice(1).toUpperCase(),c=/^[A-Z]{5}$/.test(h)?h:'',anc=c&&mem.get('id.'+c,null);let av=mem.get('avatar',null);if(!avatarOk(av))av=[Math.floor(Math.random()*10),Math.floor(Math.random()*10)];
 app.innerHTML=`<section class="home"><div>${$('heros').innerHTML}</div><div><h1>${esc(NOM)}</h1><p class="lead">Des mini-jeux entre amis où personne ne sait, mais où tout le monde a un avis. De 2 à ${MAX} joueurs, chacun sur son écran.</p>
 <form class="enamel" id="f"><label for="pseudo">Ton pseudo</label><input type="text" id="pseudo" maxlength="14" autocomplete="nickname" value="${esc(mem.get('pseudo',''))}">
 <div class="choixav"><div id="apercu"></div><div><p class="lab" id="la">Ton animal</p><div class="grille" role="group" aria-labelledby="la">${ANIMAUX.map((a,i)=>`<button type="button" data-a="${i}" aria-label="${a.n}"><svg viewBox="0 0 32 32"><use href="#av-a${i}"/></svg></button>`).join('')}</div></div>
 <div><p class="lab" id="lc">Son accessoire</p><div class="grille" role="group" aria-labelledby="lc">${COIFFES.map((a,i)=>`<button type="button" data-h="${i}" aria-label="${a.n}"><svg viewBox="0 0 32 32"><use href="#av-c${i}"/></svg></button>`).join('')}</div></div></div>
 ${c?`<button class="go wide" id="rej">Rejoindre le salon ${c}</button>${anc?'<button type="button" class="light wide" id="rep">Reprendre ma place</button>':''}<button type="button" class="lien" id="autre">Créer plutôt une partie</button>`
 :`<button class="go wide" id="creer">Créer une partie</button><div class="ou"><label for="code">Ou rejoins avec un code</label><div class="deux"><input type="text" id="code" maxlength="5" autocapitalize="characters" autocomplete="off" placeholder="ABCDE"><button type="button" class="light" id="rejc">Rejoindre</button></div></div>`}
 <p class="err" id="err" role="alert">${esc(msg)}</p></form></div></section>`;
 const montrerAv=()=>{$('apercu').innerHTML=avatarSvg(av,'#1d43c6');app.querySelectorAll('[data-a]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.a===av[0]));app.querySelectorAll('[data-h]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.h===av[1]))};
 app.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{av=[+b.dataset.a,av[1]];montrerAv()});app.querySelectorAll('[data-h]').forEach(b=>b.onclick=()=>{av=[av[0],+b.dataset.h];montrerAv()});montrerAv();
 const go=async(cc,creer,id)=>{const p=$('pseudo').value.trim();if(!p){$('err').textContent='Choisis un pseudo.';$('pseudo').focus();return}
  if(!/^[A-Z]{5}$/.test(cc)){$('err').textContent='Le code comporte 5 lettres.';return}
  const bs=app.querySelectorAll('button');bs.forEach(b=>b.disabled=true);$('err').textContent='Connexion…';
  try{await entrer(cc,p,creer,id,av)}catch(e){console.warn(e);if($('err'))$('err').textContent=e.message||'Connexion impossible.';bs.forEach(b=>b.disabled=false)}};
 const neuf=()=>go(alea(5,'ABCDEFGHJKMNPQRSTUVWXYZ'),true);
 $('f').onsubmit=e=>{e.preventDefault();c?go(c,false):$('code').value.trim()?go($('code').value.trim().toUpperCase(),false):neuf()};
 if(c){if(anc)$('rep').onclick=()=>go(c,false,anc);$('autre').onclick=()=>{adresse('#');accueil()}}else $('rejc').onclick=()=>go($('code').value.trim().toUpperCase(),false)}

const lien=()=>location.origin==='null'||net.nom==='claude'?null:location.href.split('#')[0]+'#'+code;
function salon(){const r=E.reglages,encours=E.phase!=='salon',h=hote()&&!encours,ps=actifs(),n=nbVu=enJeu(),dis=h?'':'disabled',prog=programme(r),L=lien(),manque=j=>!j.dispo?'Bientôt'+(j.note?' · '+j.note:''):n<j.min?`Il faut ${j.min} joueurs`:j.pair&&n%2?'Nombre pair de joueurs':'';
 const carte=(k,t,d,ok,note='')=>`<button class="carte" data-mode="${k}" aria-pressed="${r.mode===k}" ${ok&&h?'':'disabled'}><b>${t}</b><span>${d}</span>${note?`<small>${note}</small>`:''}</button>`;
 app.innerHTML=`<section class="salon"><div class="enamel invite"><p>Code du salon</p><h1 class="code">${code}</h1><div id="qr"></div>${L?'<button class="go wide" id="copier">Copier le lien d\'invitation</button>':'<p class="tag">Version d\'essai : ouvre cette même page sur un autre appareil, puis entre ce code.</p>'}
 <h2 class="h">${n} joueur${n>1?'s':''} sur ${MAX}</h2><ul class="joueurs">${ps.map(p=>`<li data-p="${p}" class="${enLigne(p)?'':'absent'}">${nom(p)}${encours?`<small>${hors(p)?'au salon':'en jeu'}</small>`:p===E.hote?'<small>hôte</small>':''}${h&&p!==moi?`<button class="x" data-x="${p}" aria-label="Retirer ${esc(brut(p))}">×</button>`:''}</li>`).join('')}</ul></div>
 <div><h2 class="titre">Au programme</h2><div class="cartes">${carte('mix','Pifathlon','Tous les mini-jeux à la suite',true,programme({mode:'mix'}).map(k=>JEUX[k].nom).join(' + '))}${Object.entries(JEUX).map(([k,j])=>carte(k,j.nom,j.court,j.dispo,manque(j))).join('')}</div>
 ${r.mode==='mix'?`<div class="durees" role="group" aria-label="Durée de la partie">${Object.entries(DUREES).map(([k,d])=>{const p=prog.length?prog:['louche'],x=doser(k,n,p);return`<button data-duree="${k}" aria-pressed="${r.duree===k}" ${dis}><b>${d.nom}</b><span>environ ${estimer(x,n,p)} min</span></button>`}).join('')}</div><p class="contenu">${contenu(doser(r.duree,n,prog),prog)}</p>`
 :`<div class="row regl">${(JEUX[r.mode].reglages||[]).map(x=>`<label>${x.nom} <select data-r="${x.k}" ${dis}>${x.choix.map(v=>`<option value="${v}" ${v===r[x.k]?'selected':''}>${v}${x.u||''}</option>`).join('')}</select></label>`).join('')}</div>`}
 ${encours?'<p class="attente">La partie continue sans toi.</p><button class="go wide" id="rentrer">Revenir dans la partie</button>':h?`<button class="go wide" id="lancer" ${prog.length?'':'disabled'}>${prog.length?'Lancer la partie':manque(JEUX[r.mode])}</button>`:`<p class="attente">${esc(brut(E.hote))} choisit et lance la partie.</p>`}<button class="lien" id="sortir">Quitter le salon</button></div></section>`;
 if(L){$('copier').onclick=async e=>{const b=e.target;try{if(navigator.share&&matchMedia('(hover:none)').matches)await navigator.share({title:NOM,text:'Rejoins ma partie !',url:L});else{await navigator.clipboard.writeText(L);b.textContent='Lien copié'}}catch(x){if(x.name!=='AbortError')b.textContent=L}};
  if(window.qrcode)try{const q=qrcode(0,'M');q.addData(L);q.make();$('qr').innerHTML=q.createSvgTag({cellSize:4,margin:2,scalable:true})}catch{}}
 const reg=(k,v)=>poser(e=>{e.reglages[k]=v;mem.set('reglages2',e.reglages)});
 app.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>reg('mode',b.dataset.mode));app.querySelectorAll('[data-duree]').forEach(b=>b.onclick=()=>reg('duree',b.dataset.duree));app.querySelectorAll('[data-r]').forEach(b=>b.onchange=()=>reg(b.dataset.r,+b.value));
 app.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>poser(e=>{e.exclus[b.dataset.x]=1}));
 if($('rentrer'))$('rentrer').onclick=()=>{delete J[moi].hors;retenir();battre();cleVue='';rendre()};
 if(h)$('lancer').onclick=lancer;$('sortir').onclick=()=>{quitter();mem.set('session',null,sessionStorage);adresse('#');accueil()}}
function intro(){const j=JEUX[E.programme[E.i]];j.avant?.(E,cx);
 app.innerHTML=`<section class="play intro"><p>${E.programme.length>1?`Épreuve ${E.i+1} sur ${E.programme.length}`:'Prépare-toi'}</p><h1>${j.nom}</h1><p class="lead">${j.regles}</p><div class="jetons">${E.pids.map(p=>pastille(p)).join('')}</div>${hote()?'<button class="go" id="suite">C\'est parti</button>':`<p class="attente">${esc(brut(E.hote))} lance quand tout le monde est prêt.</p>`}</section>`;if($('suite'))$('suite').onclick=cx.suite}
const classement=()=>{const l=Object.entries(E.scores).sort((a,b)=>b[1]-a[1]);let r=0;return l.map(([p,s],i)=>{if(i&&s<l[i-1][1])r=i;return{p,s,r:r+1}})};
function points(){const d=E.hist.at(-1),j=JEUX[d.jeu],l=Object.keys(d.pts).sort((a,b)=>d.v[a]-d.v[b]),mx=Math.max(1,...Object.values(E.scores)),der=E.i>=E.programme.length-1;
 app.innerHTML=`<section class="play"><h1 class="moyen">${avatar(l[0],'grand')} ${esc(brut(l[0]))} gagne ${j.nom}</h1>${j.bilan?j.bilan(E,d,cx):`<ul class="ans">${l.map((p,i)=>`<li class="${d.pts[p]===100?'win':''}"><span>${nom(p)}<br><span class="tag">${j.detail(d.v[p])}</span></span><b class="num">+${d.pts[p]}</b></li>`).join('')}</ul>`}
 ${E.programme.length>1?`<div class="enamel"><h2 class="h">Classement général</h2><ol class="score">${classement().map(o=>`<li><span>${nom(o.p)}</span><div><i style="width:${o.s/mx*100}%"></i></div><b>${o.s}</b></li>`).join('')}</ol></div>`:''}
 ${hote()?`<button class="go wide" id="suite">${der?'Voir le podium':'Épreuve suivante'}</button>`:`<p class="attente">${esc(brut(E.hote))} passe à la suite.</p>`}</section>`;if($('suite'))$('suite').onclick=cx.suite}
function final(){const c=classement(),v=c.filter(o=>o.r===1),pod=[c[1],c[0],c[2]];
 app.innerHTML=`<section class="play"><h1 class="moyen">${v.length>1?'Égalité entre '+v.map(o=>esc(brut(o.p))).join(' et '):esc(brut(v[0].p))+' remporte le '+esc(NOM)}</h1><div class="podium">${pod.map((o,i)=>o?`<div class="m${o.r}"><span>${avatar(o.p,'grand')}${esc(brut(o.p))}</span><i style="background:${couleur(o.p)}">${o.r}</i><b>${o.s} pts</b></div>`:'<div></div>').join('')}</div>
 ${c.length>3?`<div class="enamel"><ol class="score" start="4">${c.slice(3).map(o=>`<li><span class="rg">${o.r}. ${nom(o.p)}</span><div><i style="width:${o.s/Math.max(1,c[0].s)*100}%"></i></div><b>${o.s}</b></li>`).join('')}</ol></div>`:''}
 ${hote()?'<button class="go wide" id="re">Retour au salon</button>':`<p class="attente">${esc(brut(E.hote))} peut relancer une partie.</p>`}</section>`;if($('re'))$('re').onclick=()=>poser(e=>{e.phase='salon'})}

document.title=NOM;const s0=mem.get('session',null,sessionStorage);
addEventListener('hashchange',()=>{const h=location.hash.slice(1).toUpperCase();if(h!==code){if(code)quitter();accueil()}});
if(s0&&(!location.hash||location.hash.slice(1).toUpperCase()===s0.c)&&s0.n){app.innerHTML='<p class="attente">Retour dans la partie…</p>';entrer(s0.c,s0.n,false,s0.moi,s0.av,s0.hors).catch(e=>{mem.set('session',null,sessionStorage);accueil(e.message)})}else accueil();
