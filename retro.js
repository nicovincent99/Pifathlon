// Mini-jeu « Rétroquiz ». Une photo : on place un point sur la carte et on choisit l'année.
// photos.json : {id: numéro de page Wikimedia Commons, a: année, l: lieu, p: [lat, lng]}. Image, auteur et licence viennent de Commons.
let PHOTOS=[],MONDE=null;
fetch('photos.json').then(r=>r.json()).then(l=>{PHOTOS=l}).catch(()=>{});
const monde=()=>MONDE??=fetch('monde.json').then(r=>r.json()).catch(e=>{MONDE=null;throw e});
// Carte détaillée : MapLibre et les tuiles OpenFreeMap (données OpenStreetMap), noms en français. Si elle ne peut pas s'ouvrir
// (WebGL absent, service injoignable), on retombe sur le fond de carte simplifié monde.json avec Leaflet.
let DETAIL=null;
const detail=()=>DETAIL??=(async()=>{const st=fetch('https://tiles.openfreemap.org/styles/liberty').then(r=>{if(!r.ok)throw new Error('style '+r.status);return r.json()});st.catch(()=>{});
 await new Promise((ok,ko)=>{const c=document.createElement('link');c.rel='stylesheet';c.href='vendor/maplibre/maplibre-gl.css';document.head.prepend(c);const e=document.createElement('script');e.src='vendor/maplibre/maplibre-gl.js';e.onload=ok;e.onerror=()=>ko(new Error('maplibre'));document.head.append(e)});
 const s=await st;for(const l of s.layers){const t=l.layout?.['text-field'];if(t&&JSON.stringify(t).includes('"name'))l.layout['text-field']=['coalesce',['get','name:fr'],['get','name:latin'],['get','name_en'],['get','name']]}
 return s})().catch(e=>{DETAIL=null;throw e});
const delai=(p,ms)=>Promise.race([p,new Promise((_,ko)=>setTimeout(ko,ms,new Error('trop long')))]);
setTimeout(()=>detail().catch(()=>monde().catch(()=>{})),4000);
// Safari sur Mac signale le pincement du trackpad par des « gestures », pas par la molette. Sur écran tactile, la carte gère déjà les doigts.
function pincement(el,zoomer){if(navigator.maxTouchPoints||!('ongesturechange'in window))return;let k=1;el.addEventListener('gesturestart',e=>{e.preventDefault();k=1});el.addEventListener('gesturechange',e=>{e.preventDefault();zoomer(Math.log2(e.scale/k),e);k=e.scale});el.addEventListener('gestureend',e=>e.preventDefault())}
const AN0=1900,AN1=new Date().getFullYear();
const Commons={infos:{},img:{},etat:{},
 async charger(ids){const m=ids.filter(i=>!this.infos[i]);if(!m.length)return;
  const p=(async()=>{for(let k=0;;k++)try{const r=await(await fetch('https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=1280&iiextmetadatafilter=LicenseShortName|LicenseUrl|Artist&pageids='+m.join('|'))).json(),o={};
   const txt=h=>new DOMParser().parseFromString(h||'','text/html').body.textContent.replace(/\s+/g,' ').trim();
   for(const g of r.query.pages){const f=g.imageinfo?.[0];if(f)o[g.pageid]={url:f.thumburl||f.url,page:f.descriptionurl,auteur:txt(f.extmetadata.Artist?.value).slice(0,80),lic:txt(f.extmetadata.LicenseShortName?.value),licUrl:f.extmetadata.LicenseUrl?.value}}return o}catch(e){if(k>1)throw e;await new Promise(r=>setTimeout(r,1200))}})();
  for(const i of m)this.infos[i]=p.then(o=>{if(!o[i])throw new Error('photo absente');return o[i]}).catch(e=>{delete this.infos[i];throw e})},
 image(id){return this.img[id]??=(async()=>{this.charger([id]);const f=await this.infos[id];for(let k=0;;k++){const im=new Image();im.src=f.url;if(await new Promise(o=>{im.onload=()=>o(true);im.onerror=()=>o(false)}))return im;if(k>1)throw new Error('image illisible');await new Promise(r=>setTimeout(r,1000*(k+1)))}})().then(im=>{this.etat[id]='ok';return im},e=>{this.etat[id]='casse';delete this.img[id];throw e})}};
const km=([a,b],[c,d])=>{const r=Math.PI/180,h=Math.sin((c-a)*r/2)**2+Math.cos(a*r)*Math.cos(c*r)*Math.sin((d-b)*r/2)**2;return 12742*Math.asin(Math.sqrt(h))};
// 500 points pour le lieu (entiers jusqu'à 25 km, 300 vers 1 000 km), 500 pour l'année (entiers si exacte, 360 à 5 ans, 225 à 10 ans).
const Pts={lieu:d=>d<=25?500:Math.round(500*Math.exp(-(d-25)/2000)),an:e=>Math.round(500*Math.exp(-((Math.abs(e)/12)**1.3)))};

const Carte={ouvertes:[],
 // Même interface pour les deux cartes : clic(f), pion(point, html, classe) -> {bouger}, ligne(a, b, couleur), cadrer(points)
 async creer(el){let s=null;try{s=await delai(detail(),9000)}catch(e){console.warn(e)}if(!el.isConnected)return null;
  if(s)try{return this.creerDetail(el,s)}catch(e){console.warn(e);el.innerHTML='';el.className='carte-m'}
  const m=await this.creerSimple(el);if(!m)return null;
  return{clic:f=>m.on('click',e=>{const l=e.latlng.wrap();f([l.lat,l.lng])}),pion:(p,h,c)=>{const k=L.marker(p,{icon:this.pion(h,c),zIndexOffset:c?1000:0,interactive:false,keyboard:false}).addTo(m);return{bouger:q=>k.setLatLng(q)}},ligne:(a,b,col)=>L.polyline([a,b],{color:col,weight:3,dashArray:'6 7',interactive:false}).addTo(m),cadrer:l=>m.fitBounds(L.latLngBounds(l).pad(.25),{maxZoom:6,animate:false})}},
 creerDetail(el,style){const ml=maplibregl,m=new ml.Map({container:el,style:structuredClone(style),center:[10,25],zoom:el.clientWidth<480?.2:.6,minZoom:0,maxZoom:19,dragRotate:false,pitchWithRotate:false,touchPitch:false,attributionControl:{compact:true},fadeDuration:150,
   locale:{'NavigationControl.ZoomIn':'Zoomer','NavigationControl.ZoomOut':'Dézoomer','AttributionControl.ToggleAttribution':'Sources de la carte','Map.Title':'Carte'}});this.ouvertes.push(m);
  m.touchZoomRotate.disableRotation();m.keyboard.disableRotation();m.addControl(new ml.NavigationControl({showCompass:false}),'top-left');m.on('error',e=>console.warn(e.error?.message));
  pincement(el,(dz,e)=>{const r=el.getBoundingClientRect();m.jumpTo({zoom:Math.max(0,Math.min(19,m.getZoom()+dz)),around:m.unproject([e.clientX-r.left,e.clientY-r.top])})});
  const ll=([a,b])=>[b,a],pret=new Promise(ok=>m.once('load',ok));let n=0;
  // la ligne passe par le chemin le plus court : on rapproche les longitudes de part et d'autre du Pacifique
  const pres=(a,b)=>[b[0],b[1]+(b[1]-a[1]>180?-360:a[1]-b[1]>180?360:0)];
  return{clic:f=>m.on('click',e=>{const l=e.lngLat.wrap();f([l.lat,l.lng])}),
   pion(p,h,c=''){const d=document.createElement('div');d.className='pion-ml';d.innerHTML=`<div class="pion ${c}">${h}</div>`;if(c)d.style.zIndex=5;const k=new ml.Marker({element:d,anchor:'bottom'}).setLngLat(ll(p)).addTo(m);return{bouger:q=>k.setLngLat(ll(q))}},
   ligne(a,b,col){const id='trait'+n++;pret.then(()=>{if(!el.isConnected)return;m.addSource(id,{type:'geojson',data:{type:'Feature',properties:{},geometry:{type:'LineString',coordinates:[ll(pres(b,a)),ll(b)]}}});m.addLayer({id,type:'line',source:id,paint:{'line-color':col,'line-width':3,'line-dasharray':[2,2]}})})},
   cadrer(l){const b=new ml.LngLatBounds();for(const p of l)b.extend(ll(pres(l[0],p)));m.fitBounds(b,{padding:{top:70,bottom:30,left:45,right:45},maxZoom:l.length>1?15:6,animate:false})}}},
 async creerSimple(el){const M=await monde();if(!el.isConnected)return null;
  const m=L.map(el,{zoomControl:true,attributionControl:false,minZoom:0,maxZoom:10,zoomSnap:.5,maxBounds:[[-75,-220],[86,220]],maxBoundsViscosity:.8,preferCanvas:true,worldCopyJump:false}).setView([25,10],el.clientWidth<480?.5:1);this.ouvertes.push(m);
  const an=r=>{let x=r[0],y=r[1];const o=[[y/50,x/50]];for(let i=2;i<r.length;i+=2)o.push([(y+=r[i+1])/50,(x+=r[i])/50]);return o},c=L.canvas({padding:.4});
  M.formes??={terre:M.pays.map(p=>p[4].map(g=>g.map(an))),lacs:M.lacs.map(g=>g.map(an))};
  for(const g of M.formes.terre)L.polygon(g,{renderer:c,interactive:false,weight:1,color:'#7f93d8',fillColor:'#fff8e6',fillOpacity:1,smoothFactor:.6}).addTo(m);
  L.polygon(M.formes.lacs,{renderer:c,interactive:false,weight:0,fillColor:'#a9c8ff',fillOpacity:1}).addTo(m);
  const noms=L.layerGroup().addTo(m),poser=()=>{noms.clearLayers();const z=m.getZoom(),b=m.getBounds().pad(.05),pris=[],t=m.getSize();
   const mettre=(n,la,lo,cls,h)=>{if(!b.contains([la,lo]))return;const q=m.latLngToContainerPoint([la,lo]),w=n.length*(cls==='pays'?7.6:6.4)+12,r=[q.x-w/2,q.y-h/2,q.x+w/2,q.y+h/2];if(pris.some(p=>r[0]<p[2]&&r[2]>p[0]&&r[1]<p[3]&&r[3]>p[1]))return;pris.push(r);
    L.marker([la,lo],{interactive:false,keyboard:false,icon:L.divIcon({className:'nomc '+cls,html:`<span>${esc(n)}</span>`,iconSize:[0,0]})}).addTo(noms)};
   if(z<7)for(const p of [...M.pays].sort((x,y)=>x[3]-y[3]))if(p[3]<=z*1.15+1)mettre(p[0],p[1],p[2],'pays',18);
   if(z>=3){let n=0;for(const v of M.villes){if(n>90)break;if(v[3]<=(z-2.2)*1.35||(v[4]&&z>=4)){const k=pris.length;mettre(v[0],v[1],v[2],'ville'+(v[4]?' cap':''),18);n+=pris.length-k}}}};
  m.on('moveend',poser);poser();
  const ro=new ResizeObserver(()=>m.invalidateSize({pan:false}));ro.observe(el);m.on('unload',()=>ro.disconnect());return m},
 pion:(html,cls='')=>L.divIcon({className:'pion '+cls,html,iconSize:[40,44],iconAnchor:[20,50]}),
 async photo(el,id){el.innerHTML='<p class="attente">La photo arrive…</p>';try{const im=await Commons.image(id);if(!el.isConnected)return;el.innerHTML='';el.style.setProperty('--r',im.naturalWidth/im.naturalHeight);
   const w=im.naturalWidth,h=im.naturalHeight,b=[[0,0],[h,w]],m=L.map(el,{crs:L.CRS.Simple,zoomControl:true,attributionControl:false,zoomSnap:0,zoomDelta:.7,scrollWheelZoom:false,maxBoundsViscosity:1,minZoom:-6,maxZoom:3});this.ouvertes.push(m);
   L.imageOverlay(im.src,b,{alt:'Photo à situer'}).addTo(m);const caler=()=>{m.invalidateSize({pan:false});m.setMinZoom(-6);const z=m.getBoundsZoom(b);m.setView([h/2,w/2],z,{animate:false});m.setMinZoom(z);m.setMaxBounds(b)},tirer=()=>m.dragging[m.getZoom()>m.getMinZoom()+.02?'enable':'disable']();
   // zoom continu : on vise un niveau et on s'en approche à chaque image, autour du curseur
   let vise=null,ou=null,raf=0;const pas=()=>{raf=0;if(!el.isConnected||vise==null)return;const z=m.getZoom(),d=vise-z,fini=Math.abs(d)<.004;m.setZoomAround(ou,fini?vise:z+d*.35,{animate:false});if(fini)vise=null;else raf=requestAnimationFrame(pas)};
   const zoomer=(dz,e)=>{const r=el.getBoundingClientRect();ou=L.point(e.clientX-r.left,e.clientY-r.top);vise=Math.max(m.getMinZoom(),Math.min(m.getMaxZoom(),(vise??m.getZoom())+dz));raf||=requestAnimationFrame(pas)};
   el.addEventListener('wheel',e=>{e.preventDefault();const y=e.deltaY*(e.deltaMode===1?18:e.deltaMode===2?300:1);zoomer(Math.max(-.8,Math.min(.8,-y*(e.ctrlKey?.012:.0045))),e)},{passive:false});pincement(el,zoomer);
   caler();tirer();m.on('zoomend',tirer);let t=el.clientWidth;const ro=new ResizeObserver(()=>{if(el.clientWidth!==t){t=el.clientWidth;caler();tirer()}});ro.observe(el);m.on('unload',()=>ro.disconnect())
  }catch(e){console.warn(e);if(el.isConnected)el.innerHTML='<p class="attente">La photo ne se charge pas chez toi. Vérifie ta connexion.</p>'}},
 fermer(){for(const m of this.ouvertes.splice(0))try{m.remove()}catch{}}};

JEUX.photo={nom:'Rétroquiz',court:"Devine le lieu et l'année de la photo",dispo:true,min:1,
 regles:"Place un point sur la carte là où la photo a été prise, puis choisis l'année. 500 points pour le lieu, 500 pour l'année : plus tu es proche, plus tu marques.",
 reglages:[{k:'photos',nom:'Photos',choix:[3,5,8],def:5},{k:'tphoto',nom:'Temps par photo',choix:[45,60,90],def:60,u:' s'}],
 pret(){detail().catch(()=>{});return PHOTOS.length>0&&!!window.L},
 // hôte : époques et pays variés, photos non vues d'abord ; trois remplaçantes si une image ne se charge pas
 demarrer(et){const vues=mem.get('photosvues',[]),n=et.reglages.photos,ch=[],pays=l=>(l.match(/\(([^)]*)\)$/)||[,l])[1],lots=[...melange(PHOTOS.filter(p=>!vues.includes(p.id))),...PHOTOS.filter(p=>vues.includes(p.id)).sort((a,b)=>vues.indexOf(a.id)-vues.indexOf(b.id))];
  for(const strict of[2,1,0])for(const p of lots){if(ch.length>=n+3)break;if(ch.includes(p))continue;if(strict&&ch.some(q=>pays(q.l)===pays(p.l)))continue;if(strict>1&&ch.filter(q=>Math.floor(q.a/20)===Math.floor(p.a/20)).length>=2)continue;ch.push(p)}
  const ids=ch.map(p=>p.id),j={ids:ids.slice(0,n),res:ids.slice(n),k:-1,pts:{},d:[]};for(const p of et.pids)j.pts[p]=0;mem.set('photosvues',[...vues.filter(i=>!j.ids.includes(i)),...j.ids].slice(-(PHOTOS.length-20)));this.suivante(j);return j},
 suivante(j){j.k++;j.etape='photo';j.g=null},
 cleRep:et=>`${et.partie}-${et.i}-r${et.jeu.k}-${et.jeu.ids[et.jeu.k]}`,
 q:j=>PHOTOS.find(p=>p.id===j.ids[j.k]),
 tic(et,{ecoule,enLigne,rep,forcer}){const j=et.jeu,c=this.cleRep(et);
  if(j.etape==='photo'){if(Commons.etat[j.ids[j.k]]==='casse'&&j.res.length&&ecoule<20000){j.ids[j.k]=j.res.shift();return true}
   const a=p=>rep[p]?.cle===c;if(!(et.pids.every(p=>a(p)||!enLigne(p))&&et.pids.some(a))&&ecoule<et.reglages.tphoto*1000+2500)return false;
   const q=this.q(j);j.g={};for(const p of et.pids){const r=a(p)?rep[p]:{},lieu=Array.isArray(r.p)&&r.p.length===2&&r.p.every(Number.isFinite)?r.p:null,an=Number.isInteger(r.an)?r.an:null;
    const d=lieu?km(lieu,q.p):null,o={p:lieu,an,d,pl:d==null?0:Pts.lieu(d),pa:an==null?0:Pts.an(an-q.a)};j.g[p]=o;j.pts[p]+=o.pl+o.pa}
   j.etape='revele';return true}
  if(!forcer&&ecoule<30000)return false;if(j.k<j.ids.length-1){this.suivante(j);return true}return'fin'},
 valeurs(et){const v={};for(const p of et.pids)v[p]=-et.jeu.pts[p];return v},
 detail:v=>`${f(-v)} points sur les photos`,

 cle:et=>`${et.jeu.k}-${et.jeu.etape}-${et.jeu.ids[et.jeu.k]}`,
 fin(){Carte.fermer()},
 vue(et,cx){const j=et.jeu,q=this.q(j);Commons.charger([...j.ids.slice(j.k),...(cx.hote?j.res:[])]);for(const i of Object.values(Commons.infos))i.catch(()=>{});
  const tete=`<div class="top"><span>Rétroquiz · ${j.k+1} sur ${j.ids.length}</span><span id="compte"></span></div>`;
  if(!q){app.innerHTML=`<section class="play">${tete}<p class="attente">Recharge la page pour voir cette photo.</p></section>`;return}
  j.etape==='photo'?this.vuePhoto(et,cx,q,tete):this.vueRevele(et,cx,q,tete)},
 vuePhoto(et,cx,q,tete){const c=this.cleRep(et),joue=et.pids.includes(cx.moi),r=cx.rep[cx.moi]?.cle===c?cx.rep[cx.moi]:null;
  if(this.br?.cle!==c)this.br={cle:c,p:r?.p||null,an:r?.an??1960,touche:!!r};const b=this.br;let envoye=!!r;
  app.innerHTML=`<section class="play retro">${tete}<div class="bar" id="bar"><i></i></div><div class="cadre" id="ph"></div><div class="cote">${joue?`<div class="carte-m" id="cm" aria-label="Carte du monde"></div>
   <div class="annee"><button class="light" id="moins" aria-label="Une année de moins">−</button><output class="num" id="an" for="cur">${b.an}</output><button class="light" id="plus" aria-label="Une année de plus">+</button><input type="range" id="cur" min="${AN0}" max="${AN1}" value="${b.an}" aria-label="Année de la photo"><span class="bornes"><i>${AN0}</i><i>${AN1}</i></span></div><button class="go wide" id="ok"></button>`:'<p class="enamel">Tu entres en jeu au prochain mini-jeu.</p>'}</div><div id="qui"></div></section>`;
  Carte.photo($('ph'),q.id);if(!joue){cx.chrono(et.reglages.tphoto,()=>{});return}
  const up=()=>{$('an').textContent=b.an;$('cur').value=b.an;const s=cx.rep[cx.moi],pareil=envoye&&s?.cle===c&&s.an===b.an&&String(s.p)===String(b.p);$('ok').disabled=!b.p||pareil;$('ok').textContent=!b.p?'Place ton point sur la carte':pareil?'Réponse envoyée':envoye?'Changer ma réponse':'Valider'};
  const an=v=>{b.an=Math.max(AN0,Math.min(AN1,v));b.touche=true;up()},envoyer=()=>{envoye=true;cx.repondre({cle:c,p:b.p,an:b.an});up()};
  $('cur').oninput=e=>an(+e.target.value);$('moins').onclick=()=>an(b.an-1);$('plus').onclick=()=>an(b.an+1);$('ok').onclick=envoyer;up();
  Carte.creer($('cm')).then(m=>{if(!m)return;let mk;const mettre=()=>{if(!b.p)return;mk?mk.bouger(b.p):mk=m.pion(b.p,cx.avatar(cx.moi))};mettre();
   m.clic(l=>{if($('ok')?.dataset.fini)return;b.p=l.map(x=>+x.toFixed(5));mettre();up()})}).catch(()=>{if($('cm'))$('cm').innerHTML='<p class="attente">La carte ne se charge pas. Recharge la page.</p>'});
  cx.chrono(et.reglages.tphoto,()=>{if(!envoye&&(b.p||b.touche))envoyer();if($('ok')){$('ok').dataset.fini=1;$('ok').disabled=true;$('cur').disabled=$('moins').disabled=$('plus').disabled=true}})},
 maj(et,cx){if(et.jeu.etape!=='photo'||!$('qui'))return;const c=this.cleRep(et),ok=et.pids.filter(p=>cx.rep[p]?.cle===c);
  $('compte').textContent=`${ok.length} sur ${et.pids.length} ont répondu`;const h=`<div class="jetons">${et.pids.map(p=>cx.pastille(p,ok.includes(p)?'fait':cx.enLigne(p)?'':'absent')).join('')}</div>`;if($('qui')._h!==h){$('qui').innerHTML=h;$('qui')._h=h}},
 vueRevele(et,cx,q,tete){const j=et.jeu,l=et.pids.map(p=>({...j.g[p],pt:j.g[p].p,p})).sort((a,b)=>b.pl+b.pa-a.pl-a.pa),dist=o=>o.d==null?'aucun point sur la carte':o.d<1?'à moins de 1 km':`à ${f(Math.round(o.d))} km`,ecart=o=>o.an==null?"pas d'année":o.an===q.a?`${o.an}, pile`:`${o.an} (${o.an>q.a?'+':'−'}${Math.abs(o.an-q.a)} an${Math.abs(o.an-q.a)>1?'s':''})`;
  app.innerHTML=`<section class="play retro revele">${tete}<h2 class="q">${esc(q.l)}, <b class="soleil">${q.a}</b></h2><div class="cadre" id="ph"></div><div class="cote"><div class="carte-m" id="cm" aria-label="Carte des réponses"></div></div><p class="credit" id="cr"></p>
   <ul class="ans">${l.map(o=>`<li class="${o.pl+o.pa&&o.pl+o.pa===l[0].pl+l[0].pa&&l.length>1?'win':''}"><span>${cx.nom(o.p)}<br><span class="tag">${dist(o)} : ${o.pl} pts<br>${ecart(o)} : ${o.pa} pts</span></span><span class="res"><b class="num">+${o.pl+o.pa}</b><span class="tag">${f(j.pts[o.p])} au total</span></span></li>`).join('')}</ul>
   ${cx.hote?`<button class="go wide" id="suite">${j.k<j.ids.length-1?'Photo suivante':'Voir les points'}</button>`:`<p class="attente">${cx.nomHote()} passe à la suite.</p>`}<button class="flag" id="flag">Signaler une erreur sur cette photo</button></section>`;
  if($('suite'))$('suite').onclick=cx.suite;$('flag').onclick=e=>cx.signaler({id:'p'+q.id,q:'Photo : '+q.l,a:q.a,s:'https://commons.wikimedia.org/?curid='+q.id},e.target);
  Carte.photo($('ph'),q.id);Commons.infos[q.id]?.then(i=>{if(!$('cr'))return;const a=(u,t)=>/^https?:/.test(u||'')?`<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`:esc(t);$('cr').innerHTML=`Photo : ${esc(i.auteur||'auteur inconnu')}, ${a(i.licUrl,i.lic||'licence libre')}, ${a(i.page,'Wikimedia Commons')}.`}).catch(()=>{});
  if(j.ids[j.k+1])Commons.image(j.ids[j.k+1]).catch(()=>{});
  Carte.creer($('cm')).then(m=>{if(!m)return;const pts=[q.p];for(const o of l)if(o.pt){pts.push(o.pt);m.ligne(o.pt,q.p,cx.couleur(o.p));m.pion(o.pt,cx.avatar(o.p))}
   m.pion(q.p,'<svg viewBox="0 0 40 50" width="40" height="50"><path d="M20 49C12 36 4 28 4 18a16 16 0 0 1 32 0c0 10-8 18-16 31z" fill="#d92f27" stroke="#fff" stroke-width="3"/><path d="M20 9l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2-4.5-4.4 6.2-.9z" fill="#ffca2b"/></svg>','vrai');m.cadrer(pts)}).catch(()=>{})}
};
