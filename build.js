// src/page.html 안의 /*ENGINE*/ 자리에 src/engine.js를 넣어 index.html을 만든다.
const fs=require('fs'),p=f=>__dirname+'/'+f;
fs.writeFileSync(p('index.html'),fs.readFileSync(p('src/page.html'),'utf8').replace('/*ENGINE*/',()=>fs.readFileSync(p('src/engine.js'),'utf8')));
