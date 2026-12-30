// Painted aerial perspective. All scenery is generated locally.
export function random(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
const c=sky.getContext('2d'),d=dust.getContext('2d')
let w,h,R,night
function oval(x,y,a,b,color,ctx=c){ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,a,b,0,0,7);ctx.fill()}
function box(x,y,a,b,col){c.fillStyle=col;c.fillRect(x,y,a,b)}
function line(x,y,X,Y,col,s=1){c.strokeStyle=col;c.lineWidth=s;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()}
function mist(x,y,r,col,ctx=c){let g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'transparent');oval(x,y,r,r,g,ctx)}
function cloud(x,y,r){
 c.save();c.translate(x,y);c.scale(r,r)
 for(let i=0;i<36;i++){let a=R()*2-1,b=R()*.38*(1-Math.abs(a)),s=.09+R()*.19
 let g=c.createLinearGradient(0,-b-s,0,-b+s)
 g.addColorStop(0,'#fffae9dd');g.addColorStop(.26,'#ffe2bdbb');g.addColorStop(1,'#93b7c311')
 oval(a,-b,s*1.6,s,g)}
 c.restore()
}
function city(k){
 const col=['#9caaa8','#6b939b','#396275','#193c50'][k]
 let last
 for(let x=-90;x<w+140;){
 let a=(14+R()*45)*(k*.6+.7), edge=Math.pow(Math.abs(x/w-.53)*2,2)
 let y=h*(.62+k*.105-R()*.23-edge*(.15+R()*.35))
 if(last&&R()<.8){for(let j=0;j<3;j++){c.beginPath();c.moveTo(...last);c.quadraticCurveTo(x-a,y+R()*h*.22,x,y);c.strokeStyle=col;c.lineWidth=1+k*.4;c.stroke()}}
 last=[x,y]
 box(x-a/2,y,a,h,col)
 oval(x,y,a/2,a*.26,col)
 for(let i=0;i<6;i++)box(x-a*.62,y+i*a*.39,a*1.24,a*.045,col)
 for(let i=0;i<12;i++){
 let X=x+(R()-.5)*a,Y=y-R()*a*1.6,b=a*(R()*.13+.02)
 box(X,Y,b,y-Y,col);box(X-b*.3,Y,b*1.6,b*.4,col)
 if(i%4==0)for(let l=0;l<6;l++)mist(X,Y-l*b*1.6,b*(2+l*.65),'#fff2dc77')
 }
 for(let i=0;i<40;i++)box(x-a*.48+Math.floor(R()*9)*a*.11,y+Math.floor(R()*10)*a*.15,a*.035,a*.073,R()<.35?'#ffd18e':'#f6dcc229')
 x+=a*(.7+R()*2.9)
 }
}
function airship(x,y,a){
 c.save();c.translate(x,y);c.rotate(-.08);c.scale(a,a)
 let g=c.createLinearGradient(0,-24,0,25);['#ffefbf','#eda65c','#ae6450','#374855'].forEach((v,i)=>g.addColorStop(i/3,v))
 for(let i of [-1,1]){c.fillStyle='#9f5243';c.beginPath();c.moveTo(-44,0);c.lineTo(-69,i*23);c.lineTo(-38,i*14);c.fill()}
 oval(0,0,60,21,g)
 for(let i=-2;i<3;i++){c.beginPath();c.ellipse(i*16,0,7,21*Math.sqrt(1-i*i*.08),0,-1.57,1.57);c.strokeStyle='#52382780';c.stroke()}
 line(-57,2,58,2,'#633f3a');for(let i=-2;i<=2;i++)line(i*15,14,i*8,28,'#50393c',.75)
 box(-17,25,36,6,'#3b4146');box(-12,26,22,1,'#ffe3a2');c.restore()
}
import plateURL from './vallee.png'
let chapter=0
const plate=new Image()
plate.onload=()=>paint(chapter)
plate.src=plateURL
export function paint(n){
 chapter=n
 R=random(357+n);night=n==3
 w=sky.width=dust.width=1800;h=sky.height=dust.height=Math.min(3600,w*innerHeight/innerWidth)
 if(plate.naturalWidth&&n!==2&&n!==4){
 let width=Math.max(w,1.08*h),height=Math.max(h,width/2)
 c.drawImage(plate,(w-width)/2,(h-height)*.6,width,height)
 if(n===1)box(0,0,w,h,'#7eeeae30')
 if(n===3)box(0,0,w,h,'#273356aa')
 if(n===5)box(0,0,w,h,'#ffb05044')
 return
 }
 let g=c.createLinearGradient(0,0,0,h)
 ;[['#194968','#57a7b3','#f9d6a4','#ffe3bd','#6b93a5'],['#18586e','#53bcb9','#f9eabc','#daf3d8','#3d808a'],['#674369','#e78868','#ffcea1','#ebc196','#786478'],['#101938','#28365d','#735583','#f89870','#37435e'],['#242950','#567da3','#ffd48a','#e47e65','#534768'],['#175368','#7ac0be','#ffe4aa','#ffca87','#4c8f99']][n].forEach((v,i)=>g.addColorStop([0,.24,.46,.66,1][i],v))
 box(0,0,w,h,g)
 for(let i=0;i<36;i++){c.globalAlpha=.13+R()*.32;cloud(R()*w,(.16+R()*.55)*h,90+R()*250)}
 c.globalAlpha=1
 for(let k=0;k<4;k++){
 c.globalAlpha=.42+k*.105;city(k)
 for(let i=0;i<8;i++){c.globalAlpha=.26;cloud(R()*w,h*(.58+.1*k+R()*.12),140+R()*250)}
 }
 c.globalAlpha=1
 mist(w*.75,h*.26,w*.45,night?'#ffddeb88':'#fff4ccee')
 mist(w*.75,h*.26,w*.18,'#ffde8eee');oval(w*.75,h*.26,Math.min(w,h)*.049,Math.min(w,h)*.049,'#fffde6')
 for(let i=0;i<34;i++){let x=R()*w;c.beginPath();c.moveTo(w*.75,h*.26);c.lineTo(x,h);c.lineTo(x+R()*115,h);c.fillStyle='#fff9b911';c.fill()}
 c.globalAlpha=.8;airship(w*.177,h*.235,Math.min(w,h)/860);airship(w*.86,h*.39,.48)
 let im=c.getImageData(0,0,w,h),p=im.data
 for(let i=0;i<p.length;i+=4){let v=(R()-.5)*10;p[i]+=v;p[i+1]+=v;p[i+2]+=v}
 c.putImageData(im,0,0)
}
export function motes(t){
 d.clearRect(0,0,w,h);R=random(83)
 for(let i=0;i<170;i++){
 let x=(R()*w+t*12)%w,y=(R()*h+h-t*(8+R()*12)%h+Math.sin(t+3*i)*8+h)%h,r=.6+R()**4*3.5
 d.globalAlpha=.5+.4*Math.sin(i+t*1.3);if(r>2)mist(x,y,6*r,'#ffb43899',d);oval(x,y,r,r,'#fffac5',d)
 }
 d.globalAlpha=1
 for(let i=0;i<10;i++){let x=w*(.28+.012*i)+Math.sin(t*.1)*120,y=h*(.16+.044*Math.sin(i*9))+20*Math.cos(t*.35+i),a=Math.sin(4*t+i)*5
 d.strokeStyle='#244658bb';d.lineWidth=2;d.beginPath();d.moveTo(x-9,y-a);d.lineTo(x,y);d.lineTo(x+9,y-a);d.stroke()}
}
