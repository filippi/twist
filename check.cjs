const {chromium}=require('playwright')
;(async()=>{
let b=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
let p=await b.newPage({viewport:{width:process.argv[2]?640:1200,height:process.argv[2]?440:800}})
p.on('pageerror',e=>console.log(e.message,e.stack));p.on('console',m=>console.log(m.text().slice(-600)))
await p.goto('file://'+process.cwd()+'/index.html')
await p.waitForTimeout(900)
await p.screenshot({path:'test.jpg'})
console.log(await p.evaluate(()=>aero.status))
if(process.argv[2]){await p.keyboard.press('f');await p.waitForFunction(()=>aero.status.samples>=2,null,{timeout:100000});console.log(await p.evaluate(()=>aero.status));await p.screenshot({path:'photo.jpg'});await p.keyboard.press('f');return}
let solutions=[[[-.52,.265]],[[.59,.48]],[[-.32,.41]],[[-.64,.32]],[[-.8,.26],[.83,.56]],[[-.56,.5],[.52,.35],[-.4,.57]]]
async function advance(){
 return p.evaluate(()=>{for(let i=0;i<500&&!['done','wait'].includes(aero.status.state);i++)aero.step(1/30);return aero.status})
}
for(let n=0;n<6;n++){
 if(n)await p.evaluate(n=>aero.load(n),n)
 let status=await advance()
 for(let [a,e] of solutions[n]){
 if(status.state!=='wait')throw Error('Missing obstacle')
 let dx=(status.az-a)*800/3,dy=(e-status.el)*800/1.8
 await p.mouse.move(600,400);await p.mouse.down();await p.mouse.move(600+dx,400+dy);await p.mouse.up()
 await p.evaluate(()=>aero.step(.03))
 status=await advance()
 }
 console.log(n,status.state)
 if(status.state!=='done')throw Error('Blocked at '+n)
}
await p.setViewportSize({width:390,height:810});await p.evaluate(()=>aero.load(0));await p.waitForTimeout(500);await p.screenshot({path:'mobile.jpg'})
}finally{await b.close()}
})()
