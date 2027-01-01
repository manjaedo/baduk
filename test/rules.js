const fs=require('fs');const Engine=eval('('+fs.readFileSync(__dirname+'/../src/engine.js','utf8').replace(/^\/\/.*\n/gm,'')+')');const E=Engine();
// 규칙 검증: 무작위 대국을 단순 구현(채우기)과 비교
function nb(n,i){const x=i%n,y=i/n|0,r=[];if(x)r.push(i-1);if(x<n-1)r.push(i+1);if(y)r.push(i-n);if(y<n-1)r.push(i+n);return r}
function grp(b,n,i){const s=new Set([i]),l=new Set(),q=[i];while(q.length)for(const j of nb(n,q.pop()))if(!b[j])l.add(j);else if(b[j]===b[i]&&!s.has(j)){s.add(j);q.push(j)}return{s,l}}
let bad=0,chk=0;
for(let g=0;g<150;g++){const n=[5,9,13][g%3];let b=new Array(n*n).fill(0),c=1,ko=-1;const B=E.load({n,b,ko:-1});
 for(let t=0;t<n*n*3;t++){const leg=[];
  for(let i=0;i<n*n;i++){let ok=false;if(!b[i]&&i!==ko){const d=b.slice();d[i]=c;for(const j of nb(n,i))if(d[j]===3-c&&!grp(d,n,j).l.size)ok=true;if(grp(d,n,i).l.size)ok=true}
   chk++;if(ok!==B.legal(E.inn(i),c))bad++;
   if(b[i]){const L=grp(b,n,i).l.size;if((L===1)!==B.atari(B.head[E.inn(i)]))bad++}
   if(ok)leg.push(i)}
  if(!leg.length)break;const i=leg[Math.random()*leg.length|0];b[i]=c;let cap=[];for(const j of nb(n,i))if(b[j]===3-c){const G=grp(b,n,j);if(!G.l.size){cap.push(...G.s);for(const s of G.s)b[s]=0}}
  const G=grp(b,n,i);ko=cap.length===1&&G.s.size===1&&G.l.size===1?cap[0]:-1;B.play(E.inn(i),c);
  for(let k=0;k<n*n;k++)if(b[k]!==B.c[E.inn(k)])bad++;c=3-c}}
console.log('rule checks',chk,'bad',bad);
process.exit(bad?1:0);
