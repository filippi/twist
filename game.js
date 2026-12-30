import * as T from 'three'
import {WebGLPathTracer,GradientEquirectTexture} from 'three-gpu-pathtracer'
import {build} from './ink.js'
import {dir,offset,error,height} from './geometry.js'
import {hero,V,Y} from './art.js'
import {paint,motes} from './sky.js'
const $=q=>document.querySelector(q),dialog=$('dialog'),canvas=$('#world')
const icons={
 rotate:'M3 11a9 9 0 1 1 2 7M3 4v7h7',
 stages:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 bulb:'M9 18h6M10 21h4M9 15c0-3-4-3-4-8a7 7 0 0 1 14 0c0 5-4 5-4 8z',
 lens:'M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 move:'M2 12h20m-4-4 4 4-4 4M6 8l-4 4 4 4M12 2v20M9 5l3-3 3 3M9 19l3 3 3-3',
 play:'M6 3l14 9-14 9z',close:'M5 5l14 14M5 19 19 5',next:'M4 12h16m-7-7 7 7-7 7',
 info:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5m0-9v.4',
 expand:'M3 9V3h6M15 3h6v6M3 15v6h6M15 21h6v-6',save:'M12 3v13m-5-5 5 5 5-5M4 17v4h16v-4'}
const icon=i=>'<svg viewBox="0 0 24 24"><path d="'+icons[i]+'"/></svg>'
function button(parent,i,label,fn,style=''){
 let b=document.createElement('button');b.title=label;b.setAttribute('aria-label',label);b.className=style;b.innerHTML=icon(i)+(style?label:'');b.onclick=fn;parent.append(b);return b
}
let timer
function note(msg,time=2400){clearTimeout(timer);notice.textContent=msg;notice.hidden=!msg;timer=setTimeout(()=>notice.hidden=true,time)}
const levels=[
 ['Le viaduc des brumes',.39,.56,[-4,0,2.4],[[3.3,0],[-.52,.265,-3.8,0],[2.65,0],[0,-3,2.25],[-3.9,0]]],
 ['Les jardins suspendus',-.46,.36,[-4,1,-1.5],[[1.6,0],[0,2.4,1.2],[.59,.48,3,-2.9],[0,-2.1],[2,0]]],
 ['La tour des silences',.67,.42,[-4,0,0],[[3,0],[-.32,.41,1.45,0,'mask'],[2,0],[0,-2,1.35],[2,0]]],
 ['Le grand ressort',.48,.57,[-3.5,-1,1.7],[[0,-2.3],[2.5,0],[-.64,.32,-3,3.2],[1.8,0],[0,2.6,-1.65],[1.45,0]]],
 ['Les écluses du soir',-.12,.41,[-4,0,2],[[2.6,0],[-.8,.26,-2.6,0],[0,-2.4,1.8],[.83,.56,2,0],[2.2,0]]],
 ['La dernière lumière',.66,.35,[-4,1,1],[[1.9,0],[-.56,.5,-2,-1.65],[1.3,0],[0,-2.35,1.2],[.52,.35,2.4,1.9],[2.4,0],[-.4,.57,-2,0],[0,2]]]
]
const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true})
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.06
const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,100),sun=new T.DirectionalLight(0xffdf9a,4.6)
sun.position.set(7,8,-4);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
Object.assign(sun.shadow.camera,{left:-10,right:10,top:10,bottom:-10,near:.1,far:36});sun.shadow.normalBias=.016;sun.shadow.bias=-.0002
const hemi=new T.HemisphereLight(0xc0e2ff,0xd38762,.62)
const env=new GradientEquirectTexture(256);env.topColor.set(0xa6dbff);env.bottomColor.set(0xfaa965);env.update();scene.environment=env;scene.environmentIntensity=.42
scene.add(hemi,sun)
let stage=0,paths,links,arch,pio=hero(),az,el,focus,span,index,part,state,time=0,elapsed,from,to,drag=null,pt=null,photoMode=false,score=new Set(),hints=0,clock=0
scene.add(pio)
try{score=new Set(JSON.parse(localStorage.aerovia||'[]'))}catch{}
const fx=$('#dust').getContext('2d')
function load(n){
 stage=n;index=part=elapsed=clock=hints=0;drag=null;note('')
 let [title,a,b,xyz,steps]=levels[n];az=a;el=b
 let p=V(...xyz);paths=[[p]];links=[]
 for(let s of steps){
 if(s.length<=3){p=p.clone().add(V(s[0],s[2]||0,s[1]));paths.at(-1).push(p)}
 else{let [a,b,l,h,m]=s,v=dir(a,b)
 links.push({a,b,h,mask:m?p.clone().addScaledVector(v,4.2):null})
 p=p.clone().add(offset(a,b,l,h));paths.push([p])}
 }
 if(arch){scene.remove(arch);arch.children.forEach(o=>{o.geometry.dispose();o.material.dispose()})}
 arch=build(paths,links);scene.add(arch);pio.position.copy(paths[0][0])
 let box=new T.Box3().setFromPoints(paths.flat())
 focus=box.getCenter(V());focus.y-=.22
 span=2*Math.max(...paths.flat().map(p=>Math.hypot(p.x-focus.x,p.z-focus.z)))+3.45
 sun.intensity=n==3?2.1:4.6
 paint(n);resize(false);state='walk'
 $('#chapter').textContent='Chapitre 0'+(n+1)+'   /   06'
 $('h1').textContent=title;track.innerHTML=levels.map((_,i)=>'<i class="'+(i<=n?'on':'')+'"></i>').join('')
 updateUI()
}
function resize(redraw=true){
 let w=innerWidth,h=innerHeight,r=w/h
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.8,2100/w));renderer.setSize(w,h,false)
 let s=Math.max(9.2,span/r,span*.85)/2
 Object.assign(cam,{left:-s*r,right:s*r,top:s,bottom:-s});cam.updateProjectionMatrix()
 if(redraw)paint(stage)
}
function aim(){
 cam.position.copy(focus).addScaledVector(dir(az,el),25);cam.lookAt(focus);cam.updateMatrixWorld()
}
function screen(p){let a=p.clone().project(cam);return V((1+a.x)*dust.width/2,(1-a.y)*dust.height/2,0)}
const gap=()=>error(paths[index].at(-1),paths[index+1][0],links[index],az,el)
function graphics(){
 motes(time)
 if(state!='wait')return
 let p=paths[index].at(-1),q=paths[index+1][0],l=links[index],k=screen(p),j=screen(q)
 let r=dust.width/(cam.right-cam.left)
 fx.save();fx.lineWidth=2;fx.strokeStyle='#ffec9e';fx.shadowColor='#ff8400';fx.shadowBlur=9
 for(let a of [k,j]){
 fx.beginPath();fx.arc(a.x,a.y,r*(.31+.035*Math.sin(time*4)),0,7);fx.stroke()
 }
 if(l.h){
 let target=screen(q.clone().addScaledVector(Y,-l.h))
 fx.beginPath();fx.arc(target.x,target.y,r*.19,0,7);fx.stroke()
 fx.setLineDash([4,8]);fx.beginPath();fx.moveTo(j.x,j.y);fx.lineTo(target.x,target.y);fx.stroke()
 j=target
 }
 if(hints){
 let x=(az-l.a)*200,y=(l.b-el)*320
 fx.save();fx.translate(k.x,k.y);fx.rotate(Math.atan2(y,x));fx.lineWidth=5
 fx.beginPath();fx.moveTo(0,0);fx.lineTo(85,0);fx.lineTo(69,-14);fx.moveTo(85,0);fx.lineTo(69,14);fx.stroke();fx.restore()
 }
 if(hints||l.h){
 fx.setLineDash([6,10]);fx.beginPath();fx.moveTo(k.x,k.y);fx.lineTo(j.x,j.y);fx.stroke()
 }
 fx.restore()
}
const act=$('#actions')
function updateUI(){
 act.replaceChildren()
 let l=links[index],msg="Fais glisser le décor pour superposer les anneaux.",symbol='move'
 if(state=='walk'&&index===links.length)msg='En route vers la porte dorée…'
 if(state=='wait'){
 msg=l.mask?'Cache les deux anneaux derrière la tour.':l.h<0?'Vise le petit cercle pour descendre.':l.h>0?'Vise le petit cercle pour sauter.':'Fais glisser le décor pour superposer les anneaux.'
 button(act,'bulb','Indice',hint,'pill')
 }
 if(state=='cross'){msg='Passage trouvé !';symbol='next'}
 if(state=='done'){
 msg=stage===5?'Pio est enfin chez lui.':'La porte est ouverte.';symbol='next'
 button(act,'rotate','Rejouer',()=>load(stage),'pill')
 button(act,'next',stage==5?'Chapitres':'Suite',()=>stage===5?menu():load(stage+1),'pill gold')
 }
 $('#task').innerHTML=icon(symbol)+msg
}
function hint(){
 let l=links[index]
 
 hints=1
 note((l.a>az?'Glisse vers la gauche':'Glisse vers la droite')+' • '+(l.b>el?'puis vers le bas':'puis vers le haut'))
 updateUI()
}

function change(a,b){
 if(state==='cross'||photoMode)return
 az=T.MathUtils.clamp(a,-1.48,1.48);el=T.MathUtils.clamp(b,.12,1.15)
}
function tick(dt){
 time+=dt;clock+=dt;elapsed+=dt
 aim()
 let p=paths[index],l=links[index],bounce=0
 if(state==='walk'){
 let target=p[part+1],step=dt*1.95
 if(pio.position.distanceTo(target)<=step){
 pio.position.copy(target);part++
 if(part===p.length-1){
 elapsed=0;state=l?'wait':'done'
 if(!l){score.add(stage);try{localStorage.aerovia=JSON.stringify([...score])}catch{}}
 updateUI()}
 }else{pio.position.addScaledVector(target.clone().sub(pio.position).normalize(),step);bounce=Math.abs(Math.sin(time*10))*.073}
 }
 if(state==='wait'){
 if(gap()<.19){
 state='cross';elapsed=0;from=pio.position.clone();to=paths[index+1][0];drag=null;updateUI()
 }
 }else if(state==='cross'){
 let u=T.MathUtils.smoothstep(elapsed,.38,1.24),s=T.MathUtils.smoothstep(elapsed,0,.38)
 az+=(l.a-az)*s;el+=(l.b-el)*s
 pio.position.lerpVectors(from,to,u)
 bounce=Math.sin(u*Math.PI)*(l.h>0?1.15:l.h<0?.12:.23)
 if(u>=1){index++;part=hints=elapsed=0;state='walk';updateUI()}
 }
 pio.rotation.y=az+(state==='walk'?.52:Math.sin(time*1.7)*.21)
 pio.scale.y=1+.022*Math.sin(time*3)+bounce*.09
 pio.userData.eyes.forEach(e=>e.scale.y=time%2.24<.11?.01:.115)
 pio.userData.legs.forEach((e,i)=>e.position.z=state==='walk'?Math.sin(time*10+i*Math.PI)*.14:0)
 return bounce
}
function menu(){
 dialog.innerHTML='<div class="tag">Aérovia</div><h2>Les six chapitres</h2>'
 levels.forEach(([name],i)=>button(dialog,i===stage?'play':'next','0'+(i+1)+'　'+name+(score.has(i)?'　✓':''),()=>{dialog.close();load(i)},'list'))
 button(dialog,'close','Retour',()=>dialog.close(),'list')
 dialog.showModal()
}
function info(){
 dialog.innerHTML='<div class="tag">Guide de vol</div><h2>Le chemin de Pio</h2><p>Pio avance seul. Fais pivoter le monde avec la souris, le doigt ou les flèches. Quand les deux anneaux se rejoignent à l’écran, Pio traverse.</p><p>Pour les sauts et les chutes, place un anneau à la verticale de l’autre et ajuste aussi la hauteur de vue. La tour peut cacher une coupure.</p><p><b>I</b> Indice directionnel · <b>R</b> Recommencer · <b>F</b> Photo avec path tracing · <b>H</b> Masquer les commandes</p>'
 button(dialog,'close','Continuer',()=>dialog.close(),'list gold');dialog.showModal()
}
function photo(){
 if(photoMode){photoMode=false;pt?.reset();note('');navUI();updateUI();return}
 if(!renderer.extensions.has('EXT_color_buffer_float'))return note('Le mode photo nécessite les textures flottantes.')
 try{
 photoMode=true;pt??=new WebGLPathTracer(renderer);pt.pausePathTracing=false;pt.bounces=4;pt.tiles.set(3,3);pt.fadeDuration=0;pt.minSamples=1;pt.renderDelay=0
 arch.getObjectByName('graphite').visible=false;try{pt.setScene(scene,cam)}finally{arch.getObjectByName('graphite').visible=true};motes(time);act.replaceChildren();button(act,'save','Enregistrer',save,'pill gold')
 $('#task').textContent='Path tracing · préparation…';navUI()
 }catch(e){console.error(e);photoMode=true;photo();note('Mode photo indisponible sur ce GPU')}
}
function save(){
 let out=document.createElement('canvas');out.width=canvas.width;out.height=canvas.height
 for(let layer of [sky,canvas,dust])out.getContext('2d').drawImage(layer,0,0,out.width,out.height)
 let a=document.createElement('a');a.download='Aerovia-0'+(stage+1)+'.png';a.href=out.toDataURL();a.click()
}
function navUI(){
 nav.replaceChildren()
 if(photoMode){button(nav,'close','Retour au jeu',photo);return}
 button(nav,'rotate','Recommencer',()=>load(stage));button(nav,'stages','Chapitres',menu)
 button(nav,'lens','Photo en path tracing',photo);button(nav,'info','Comment jouer',info)
 if(document.fullscreenEnabled)button(nav,'expand','Plein écran',()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())
}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,az,el]}
canvas.onpointermove=e=>{if(drag){let [x,y,a,b]=drag,k=3/Math.min(innerWidth,innerHeight);change(a-(e.clientX-x)*k,b+(e.clientY-y)*k*.6)}}
canvas.onlostpointercapture=canvas.onpointerup=()=>drag=null
onkeydown=e=>{
 if(dialog.open)return
 let k=e.key.toLowerCase()
 if(k==='h')for(let x of document.querySelectorAll('header,footer,#track,.layer'))x.hidden=!x.hidden
 if(k==='f'||photoMode&&k==='escape')return photo()
 if(photoMode)return
 if(k==='i'&&state==='wait')hint()
 if(k==='r')load(stage)
 if(k.startsWith('arrow')){e.preventDefault();change(az+.045*((k==='arrowleft')-(k==='arrowright')),el+.033*((k==='arrowdown')-(k==='arrowup')))}
}
onresize=()=>{if(photoMode)photo();resize()}
let last=0
function frame(t){
 let dt=Math.min(.09,(t-last)/1000);last=t
 if(photoMode){
 if(pt.samples>=128)return
 pt.renderSample();$('#task').textContent='Path tracing · '+Math.floor(pt.samples)+' échantillons · 4 rebonds'
 if(pt.samples>=128)pt.pausePathTracing=true
 }else if(!dialog.open){
 let h=tick(dt)
 if(state==='walk'){
 let a=paths[index][part],b=paths[index][part+1]
 if(a.y!==b.y)h+=height(a,b,pio.position.distanceTo(a)/a.distanceTo(b))-pio.position.y
 }
 pio.position.y+=h;renderer.render(scene,cam);pio.position.y-=h;graphics()
 }
}
load(0);navUI();renderer.setAnimationLoop(frame)
window.aero={get status(){return {stage,state,index,az,el,samples:photoMode?pt?.samples:null}},load,step:tick}