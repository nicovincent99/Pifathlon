// Synchronisation d'un salon. Trois supports, même interface :
//   firebase (en ligne), claude (page d'essai dans Claude), local (onglets d'un même navigateur).
// Clés d'un salon : 'etat' (écrit par l'hôte), 'joueurs/<id>' et 'rep/<id>' (écrits par chaque joueur).
// Les valeurs circulent en texte JSON : aucune surprise avec les listes vides ou les null.
const Net={
 async ouvrir(){
  if(window.PIF.firebase)return Net.firebase();
  if(window.claude?.use){const db=await Promise.race([window.claude.use('db'),new Promise(r=>setTimeout(r,9000,null))]);if(db)return Net.claude(db);throw new Error('Connecte-toi à Claude pour essayer cette version.')}
  return Net.local()},
 lire(s){try{return typeof s==='string'?JSON.parse(s):null}catch{return null}},

 async firebase(){
  const sc=u=>new Promise((ok,ko)=>{const e=document.createElement('script');e.src=u;e.onload=ok;e.onerror=()=>ko(new Error('Chargement impossible'));document.head.append(e)});
  await sc('vendor/firebase-app-compat.js');await sc('vendor/firebase-database-compat.js');
  const db=firebase.initializeApp({databaseURL:window.PIF.firebase}).database();
  return{nom:'firebase',pouls:4000,
   existe:async c=>(await db.ref(`salons/${c}/etat`).once('value')).exists(),
   ecrire:(c,k,v)=>db.ref(`salons/${c}/${k}`).set(JSON.stringify(v)),
   suivre(c,f,err){const base=db.ref('salons/'+c),off=[];
    const e=base.child('etat'),h=e.on('value',s=>f('etat',Net.lire(s.val())),err);off.push(()=>e.off('value',h));
    for(const k of['joueurs','rep']){const r=base.child(k);for(const ev of['child_added','child_changed']){const g=r.on(ev,s=>f(k,Net.lire(s.val()),s.key),err);off.push(()=>r.off(ev,g))}}
    return()=>off.forEach(x=>x())},
   signaler:(id,v)=>db.ref('salons/SIGNA/rep/'+(id+'0000000000').slice(0,10)).set(JSON.stringify(v))}},

 claude(db){const d=(c,k)=>db.doc('salons/'+c+(k==='etat'?'':'/'+k));
  return{nom:'claude',pouls:9000,
   existe:async c=>(await d(c,'etat').get()).exists,
   ecrire:(c,k,v)=>d(c,k).set({j:JSON.stringify(v)}),
   suivre(c,f,err){const off=[d(c,'etat').onSnapshot(s=>s.exists&&f('etat',Net.lire(s.data().j)),err)];
    for(const k of['joueurs','rep'])off.push(db.collection(`salons/${c}/${k}`).onSnapshot(s=>s.docChanges().forEach(x=>x.type!=='removed'&&f(k,Net.lire(x.doc.data().j),x.doc.id)),err));
    return()=>off.forEach(x=>x())},
   signaler:(id,v)=>db.doc('signalements/'+id).set({...v,statut:'a_verifier'})}},

 local(){const cle=(c,k)=>`pif/${c}/${k}`;
  return{nom:'local',pouls:2000,
   existe:async c=>localStorage.getItem(cle(c,'etat'))!==null,
   ecrire:async(c,k,v)=>{const s=JSON.stringify(v);localStorage.setItem(cle(c,k),s);const b=new BroadcastChannel('pif');b.postMessage([c,k,s]);b.close()},
   suivre(c,f){const passe=(k,s)=>{const[a,id]=k.split('/');f(a,Net.lire(s),id)},b=new BroadcastChannel('pif');
    b.onmessage=e=>e.data[0]===c&&passe(e.data[1],e.data[2]);
    for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i),p=cle(c,'');if(k.startsWith(p))setTimeout(passe,0,k.slice(p.length),localStorage.getItem(k))}
    return()=>b.close()},
   signaler:async()=>{}}}
};
