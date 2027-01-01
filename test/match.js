const fs=require('fs');const Engine=eval('('+fs.readFileSync(__dirname+'/../src/engine.js','utf8').replace(/^\/\/.*\n/gm,'')+')');const E=Engine();
// 강한 쪽 vs 약한 쪽
let w=0,G=8;for(let g=0;g<G;g++){const n=9,strong=g%2+1;const B=E.load({n,b:new Array(81).fill(0),ko:-1});let c=1,last=-1,ps=0,t=0;
 while(ps<2&&t<200){const b=[];for(let i=0;i<81;i++)b.push(B.c[E.inn(i)]);const r=E.think({n,b,ko:B.ko?E.out(B.ko):-1,turn:c,komi:6.5,ms:9999,sims:c===strong?2000:120,last,passed:ps>0,forbid:[]});
  const m=r.settled&&t>30?-1:r.move;if(m<0)ps++;else{ps=0;B.play(E.inn(m),c)}last=m;c=3-c;t++}
 const b=[];for(let i=0;i<81;i++)b.push(B.c[E.inn(i)]);const s=E.estimate({n,b,ko:-1,turn:1,sims:300}).own.reduce((a,v)=>a+(Math.abs(v)>.4?Math.sign(v):0),0)-6.5;const win=(s>0?1:2)===strong;w+=win;console.log('game',g,'moves',t,'score',s,win)}
console.log('strong wins',w+'/'+G);
process.exit(w>G/2?0:1);
