const $=i=>document.getElementById(i);
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const loc=(n,d)=>n.toLocaleString('fr-FR',{maximumFractionDigits:d}),f=n=>loc(n,n<10?2:0);
// 23 000 000 -> 23 millions
const w=n=>{if(n<1e6)return f(n);for(const[p,s]of[[1e15,'million de milliards'],[1e9,'milliard'],[1e6,'million']])if(n>=p){const v=n/p;return loc(v,v<1000?2:0)+' '+(v>=2?s.replace(/^(\w+)/,'$1s'):s)}};
const de=(n,u)=>u?w(n)+(/milli(on|ard)s?$/.test(w(n))?(/^[aeiouéh]/i.test(u)?" d'":' de '):' ')+u:w(n);
const fois=m=>'×'+(m<10?m.toLocaleString('fr-FR',{minimumFractionDigits:2,maximumFractionDigits:2}):m<1e6?loc(m,m<100?1:0):w(m));
const mem={get(k,d,s=localStorage){try{return JSON.parse(s.getItem('pifathlon.'+k))??d}catch{return d}},set(k,v,s=localStorage){try{s.setItem('pifathlon.'+k,JSON.stringify(v))}catch{}}};
const calme=matchMedia('(prefers-reduced-motion:reduce)').matches;
const melange=a=>{a=[...a];for(let i=a.length;i>1;){const j=Math.floor(Math.random()*i--);[a[i],a[j]]=[a[j],a[i]]}return a};
// Points d'un mini-jeu : un barème fixe par place, quel que soit le nombre de joueurs ou l'écart de niveau. Ex aequo : mêmes points.
// valeurs : {id: score}, le plus petit gagne.
const BAREME=[100,80,70,60,55,50,45,40,35,30];
function pointsParRang(valeurs){const l=Object.entries(valeurs).sort((a,b)=>a[1]-b[1]),p={};let r=0;
 l.forEach(([id,v],i)=>{if(i&&Math.abs(v-l[i-1][1])>1e-9)r=i;p[id]=BAREME[Math.min(r,BAREME.length-1)]});return p}
