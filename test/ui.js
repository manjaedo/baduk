const {chromium}=require('playwright');const assert=require('assert');
const OUT=__dirname+'/out/';
(async()=>{const br=await chromium.launch();const errs=[];
const open=async(w,h,st,touch)=>{const c=await br.newContext({viewport:{width:w,height:h},hasTouch:!!touch});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.route(/googleapis/,r=>r.abort());
 if(st)await p.addInitScript(s=>localStorage.setItem('baduk-v1',s),JSON.stringify({phase:'play',...st}));await p.goto('file://'+__dirname+'/../index.html');return p};
const S=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('baduk-v1')));
const at=async(p,n,x,y,tap)=>{const b=await p.locator('#board').boundingBox(),k=b.width/(n+1),X=b.x+(x+1)*k,Y=b.y+(y+1)*k;await(tap?p.touchscreen.tap(X,Y):p.mouse.click(X,Y))};
const C=o=>({size:9,opp:'man',col:1,lv:0,han:0,rule:'kr',...o});
const idle=p=>p.waitForFunction(()=>!document.getElementById('msg').textContent.includes('…'),null,{timeout:20000});
const over=async p=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow');
await Promise.all([
(async()=>{ // 컴퓨터 대국 + 버튼
 const p=await open(1200,800,{cfg:C({opp:'ai'}),moves:[]});await at(p,9,4,4);await p.waitForTimeout(100);await idle(p);assert.equal((await S(p)).moves.length,2);
 await at(p,9,2,6);await p.waitForTimeout(100);await idle(p);await p.click('#hint');await p.waitForTimeout(50);await idle(p);console.log(await p.textContent('#msg'));
 await p.click('#est');await p.waitForTimeout(50);await idle(p);console.log(await p.textContent('#msg'));await p.screenshot({path:OUT+'a.png'});
 await p.click('#undo');assert.equal((await S(p)).moves.length,2);await over(p);
 await p.click('#new');await p.screenshot({path:OUT+'d.png'});await p.selectOption('#o-size','19');await p.selectOption('#o-han','4');await p.selectOption('#o-lv','1');await p.click('#f .main');await p.waitForTimeout(100);await idle(p);assert.equal((await S(p)).moves.length,1);
 await p.click('#resign');await p.click('#resign');console.log(await p.textContent('#res'));})(),
(async()=>{ // 패와 계가: 흑 4열·백 5열 벽
 const p=await open(390,844,{cfg:C(),moves:[]},true);
 const ko=[[1,0],[2,0],[0,1],[3,1],[1,2],[2,2],[2,1],[1,1]];for(const[x,y]of ko)await at(p,9,x,y);
 assert.equal((await S(p)).moves.length,8);await at(p,9,2,1);assert.equal((await S(p)).moves.length,8);assert((await p.textContent('#msg')).includes('패'));
 await p.close();
 const m=[];for(let y=0;y<9;y++)m.push(y*9+4,y*9+5);m.push(18,26); // 흑돌(0,2), 백돌(8,2)
 m.push(-1,-1);const q=await open(390,844,{cfg:C(),moves:m.slice(0,-1)},true);await q.click('#pass');await q.waitForTimeout(50);await idle(q);
 console.log(await q.textContent('#msg')); // 흑 35집, 백 26+6.5
 assert((await q.textContent('#msg')).includes('흑 35집, 백 32집 반'));await over(q);await q.screenshot({path:OUT+'b.png',fullPage:true});
 await q.click('#back');assert.equal((await S(q)).moves.length,20);await q.click('#pass');await q.click('#pass');await q.waitForTimeout(50);await idle(q);await q.click('#ok');console.log(await q.textContent('#res'));await q.click('#pv');})(),
(async()=>{ // 터치 확인 착수
 const p=await open(390,844,{cfg:C({size:19}),moves:[]},true);await at(p,19,3,3,1);await p.waitForTimeout(80);assert.equal((await S(p)).moves.length,0);await at(p,19,3,3,1);await p.waitForTimeout(80);assert.equal((await S(p)).moves.length,1);await over(p)})(),
...[['kr',1],['cn',2]].map(async([rule,col])=>{ // 무작위 착수로 끝까지 진행
 const p=await open(720,900,{cfg:C({opp:'ai',rule,col}),moves:[]});
 for(let i=0;i<70;i++){await p.waitForTimeout(30);await idle(p);if((await S(p)).phase!=='play')break;const s=await S(p);
  if(s.moves.length>75){await p.click('#pass');continue}
  // 빠른 진행: 빈칸 중 무작위 합법 수를 시도
  const n=s.moves.length;for(let k=0;k<40;k++){await at(p,9,Math.random()*9|0,Math.random()*9|0);if((await S(p)).moves.length>n)break}}
 const s=await S(p);console.log(rule,s.phase,s.moves.length,await p.textContent('#res'),await p.textContent('#msg'));assert(s.phase!=='play');await over(p);await p.screenshot({path:OUT+rule+'.png'})})
]);
console.log('errors',errs);await br.close()})().catch(e=>{console.error(e);process.exit(1)});
