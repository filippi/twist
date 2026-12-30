import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {random} from './sky.js'
export const V=(...a)=>new T.Vector3(...a),Y=V(0,1,0)
const stone=0xffe6bc,teal=0x187577,iron=0x234454,gold=0xd99342,red=0xc44124,light=0xffd469
const materials=new Map()
function mat(color){
 if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,metalness:color===gold?.65:color===iron?.45:.03,roughness:color===gold?.29:.77,emissive:color===light?0xff9a22:0,emissiveIntensity:2}))
 return materials.get(color)
}
let root,R
const geo=new T.BoxGeometry(1,1,1,3,3,3),round=new RoundedBoxGeometry(1,1,1,1,.05),sphere=new T.SphereGeometry(1,18,12),tube=new T.CylinderGeometry(1,1,1,32,12)
function obj(g,c,x,y,z,w=1,h=1,b=1){
 const o=new T.Mesh(g,mat(c));o.position.set(x,y,z);o.scale.set(w,h,b);o.castShadow=o.receiveShadow=true;root.add(o);return o
}
const box=(x,y,z,w,h,b,c=stone,s=false)=>obj(s?round:geo,c,x,y,z,w,h,b)
const ball=(x,y,z,w,h,b,c)=>obj(sphere,c,x,y,z,w,h,b)
const cyl=(x,y,z,w,h,c)=>obj(tube,c,x,y,z,w,h,w)
function rod(a,b,s,col){let m=a.clone().lerp(b,.5),o=cyl(...m.toArray(),s,a.distanceTo(b),col);o.quaternion.setFromUnitVectors(Y,b.clone().sub(a).normalize());return o}
function pipe(points,r,c){obj(new T.TubeGeometry(new T.CatmullRomCurve3(points),18,r,7,false),c,0,0,0)}
function ring(x,y,z,r,s,c){return obj(new T.TorusGeometry(r,s,8,36),c,x,y,z)}
// Diffuse transfer from large surfaces, approximated with disks facing each vertex.
function radiosity(g,patches){
 const {position:p,normal:n}=g.attributes, data=new Float32Array(p.count*4)
 const v=V(),normal=V(),delta=V()
 for(let i=0;i<p.count;i++){
 v.fromBufferAttribute(p,i);normal.fromBufferAttribute(n,i)
 let occ=0,warm=0
 for(let [center,r] of patches){
 delta.subVectors(center,v)
 let d=delta.length(),cos=normal.dot(delta)/(d+.0001)
 if(cos<-.15||d<r*.8)continue
 let f=Math.max(0,cos+.15)*Math.min(.92,r*r/(d*d+.01))
 occ+=f;warm+=f*Math.max(0,-delta.y/(d+.001))
 }
 let lum=Math.exp(-occ*1.35)
 data.set([lum+.19*warm,lum+.088*warm,lum+.03*warm,1],4*i)
 }
 g.setAttribute('color',new T.BufferAttribute(data,4))
}
function texture(m){
 m.vertexColors=true
 m.onBeforeCompile=shader=>{
 shader.vertexShader='varying vec3 vLocal;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLocal=position;')
 shader.fragmentShader='varying vec3 vLocal;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
 #include <color_fragment>
 vec3 q=floor(vLocal*140.);
 float grain=fract(52.982*fract(dot(q,vec3(.06711,.005837,.011))));
 float stain=sin(vLocal.x*8.+sin(4.*vLocal.y))*sin(vLocal.z*10.+vLocal.y*3.);
 diffuseColor.rgb*=.91+.13*grain+.06*stain;
 `)
 }
}
function batch(bake=false){
 root.updateMatrixWorld(true)
 const by=new Map(),patches=[]
 if(bake)for(let o of root.children){
 let r=Math.min(o.scale.x,o.scale.z)*.95
 if(o.geometry===tube&&r>.55)for(let i=0;i<o.scale.y;i+=r*1.3)
 patches.push([o.position.clone().addScaledVector(Y,o.scale.y*.5-i-.35*r),r])
 else if(o.geometry===round)patches.push([o.position.clone(),.45])
 }
 for(let o of [...root.children]){
 if(!by.has(o.material))by.set(o.material,[])
 let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
 g.applyMatrix4(o.matrix);by.get(o.material).push(g);root.remove(o)
 }
 for(let [m,gs] of by){
 let g=mergeGeometries(gs)
 if(bake){radiosity(g,patches);m=m.clone();texture(m)}
 let o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;root.add(o)
 }
}
function tower(x,y,z,r,roof=false){
 let H=2.1+R()*2
 cyl(x,y-H*.5,z,r,H,stone)
 for(let i=0;!roof&&i<11;i++){
 let h=.35+R()*1.35
 for(let j=0;j<h;j+=.17){
 let a=i*2.39+Math.sin(j*4)*.06,s=.09+R()*.08
 obj(new T.IcosahedronGeometry(s,0),[0x4c7729,0x829e33,0x235340][Math.floor(R()*3)],x+(r+.08)*Math.sin(a),y-.23-j,z+(r+.08)*Math.cos(a))
 }}
 for(let i=0;i<4;i++)cyl(x,y-.15-i*.7,z,r*1.04,.075,i==0?gold:0xb9794e)
 for(let i=0;i<14;i++){
 let a=i*6.283/14,X=x+r*Math.sin(a),Z=z+r*Math.cos(a)
 box(X,y-.56,Z,.14,.4,.046,i%4?iron:light).rotation.y=a
 if(i%3==0)cyl(X,y-H/2,Z,.045,H,gold)
 }
 for(let i=0;i<4;i++)cyl(x,y-H-.17*i,z,r*(1-i*.17),.2,i%2?iron:teal)
 cyl(x,y-H-.96,z,r*.21,.65,gold);ball(x,y-H-1.32,z,.105,.17,.105,light)
 if(roof){
 ball(x,y,z,r*1.05,r*1.03,r*1.05,teal)
 for(let i=0;i<10;i++){let a=i*.628;pipe([0,.4,.8,1.2,1.55].map(b=>V(x+r*1.06*Math.sin(a)*Math.cos(b),y+r*1.04*Math.sin(b),z+r*1.06*Math.cos(a)*Math.cos(b))),.019,gold)}
 cyl(x,y+r,z,.08,.54,gold);ball(x,y+r+.36,z,.07,.07,.07,light)
 }
}
function trees(x,y,z,n){
 for(let i=0;i<n;i++){let h=.3+R()**2*1.6
 let X=x+R()*.65,Z=z+R()*.5
 cyl(X,y+h*.32,Z,.035,h*.75,0x71442b);ball(X,y+h*.63,Z,.11+h*.047,h*.6,.11+h*.047,[0x225d49,0x7d952f,0x498343][i%3])}
 for(let i=0;i<25;i++){
 let X=x+R()*.9,Z=z+R()*.72,s=.08+R()*.14
 obj(new T.IcosahedronGeometry(s,0),i%4?0x5b892e:0xd67427,X,y-.12-R()**3*.65,Z)}
}
function road(a,b){
 let l=a.distanceTo(b),v=b.clone().sub(a).normalize(),side=V(v.z,0,-v.x),rot=Math.atan2(v.x,v.z)
 function block(t,s,y,w,h,d,c,bevel){let p=a.clone().addScaledVector(v,t).addScaledVector(side,s);box(p.x,p.y+y,p.z,w,h,d,c,bevel).rotation.y=rot}
 block(l/2,0,-.34,1.18,.4,l+.04,0xc58254)
 block(l/2,0,-.58,1.23,.1,l+.07,iron)
 let n=Math.ceil(l/.55)
 for(let i=0;i<n;i++)block((i+.5)*l/n,0,-.1,1.37,.2,l/n-.01,[stone,0xffefcf,0xffdfae][i%3],true)
 for(let d of [-1,1]){
 block(l/2,.61*d,-.025,.038,.06,l,gold)
 block(l/2,.61*d,-.46,.07,.072,l,gold)
 for(let i=0;i<n;i++)block(i*l/n,.61*d,-.35,.06,.33,.06,iron)
 let end=a.clone().addScaledVector(side,d*.47).add(V(0,-.68,0))
 rod(end,end.clone().addScaledVector(v,l),.095,teal)
 }
 if(l>1.5){
 for(let j=0;j<2;j++){let p=a.clone().lerp(b,j?.87:.13)
 box(p.x,p.y-1.3,p.z,.8,1.8,.69,stone).rotation.y=rot
 box(p.x,p.y-2.23,p.z,.86,.14,.79,gold).rotation.y=rot
 cyl(p.x,p.y-2.47,p.z,.27,.39,iron)}
 for(let j of [-.31,.31]){
 let o=obj(new T.TorusGeometry(l*.36,.12,8,32,Math.PI),stone,...a.clone().lerp(b,.5).addScaledVector(side,j).add(V(0,-.72-l*.36,0)).toArray());o.rotation.y=rot+Math.PI/2
 }
 }
}
export function build(paths,links){
 root=new T.Group();R=random(923)
 let start=paths[0][0],finish=paths.at(-1).at(-1)
 for(let path of paths){
 for(let i=1;i<path.length;i++)road(path[i-1],path[i])
 for(let p of path.slice(1,-1)){tower(p.x,p.y-.1,p.z,.65);box(p.x,p.y-.06,p.z,1.39,.17,1.37,stone)}
 }
 for(let p of [start,finish]){
 let {x,y,z}=p
 tower(x,y-.14,z,1.12);cyl(x,y-.12,z,1.22,.21,stone)
 for(let a of [-1,1]){
 trees(x+(p===finish?.49:-.3),y,z+a*.73-.16,3)
 for(let i=0;i<3;i++){let X=x+a*(.23+.18*i)
 pipe([V(X,y-.63,z+1.12),V(X,y-1.5,z+1.24),V(X,y-2.3,z+1.1),V(X,y-2.5,z+.75)],.068,i%2?iron:gold)}
 }
 }
 let {x,y,z}=finish
 tower(x,y+1.95,z-.78,.8,true)
 box(x,y+.74,z+.11,1.27,1.5,.15,iron)
 ball(x,y+1.35,z+.105,.64,.65,.1,iron)
 for(let i=0;i<5;i++)box(x+(i-2)*.175,y+.62,z+.316,.026,1.2,.02,gold)
 box(x,y+.36,z+.34,.86,.047,.08,gold)
 ring(x,y+1.23,z+.36,.23,.039,iron)
 ball(x,y+1.23,z+.36,.13,.13,.08,red)
 for(let i of [-1,1]){
 cyl(x+i*.53,y+.68,z+.24,.105,1.36,stone);cyl(x+i*.53,y+.24,z+.24,.14,.45,teal)
 }
 box(x,y+.61,z+.25,.88,1.22,.09,light);ball(x,y+1.2,z+.25,.44,.44,.06,light)
 obj(new T.TorusGeometry(.53,.095,9,24,Math.PI),gold,x,y+1.2,z+.25)
 for(let i=0;i<3;i++){let X=start.x-.83-i*.21,h=1+R()*1.2
 cyl(X,start.y-1+h*.5,start.z-.61,.105,h+2,iron);cyl(X,start.y+h,start.z-.61,.14,.12,gold)}
 for(let i=0;i<links.length;i++){
 let a=paths[i].at(-1),b=paths[i+1][0],link=links[i]
 for(let p of [a,b]){
 ring(p.x,p.y+.045,p.z,.32,.045,light).rotation.x=Math.PI/2
 cyl(p.x,p.y+.01,p.z,.29,.035,iron)
 }
 if(link.mask){let m=link.mask;tower(m.x,m.y+1,m.z,.84,true)}
 }
 batch(true);return root
}
export function hero(){
 root=new T.Group();R=random(3)
 ball(0,.61,0,.416,.432,.39,0xfff6dc)
 for(let i=0;i<210;i++){
 let a=R()*6.28,b=R()*2-1,v=V(Math.sin(a)*Math.sqrt(1-b*b),b,Math.cos(a)*Math.sqrt(1-b*b))
 if(v.z>.56||b<-.55)continue
 let o=ball(...v.clone().multiplyScalar(.415).add(V(0,.61,0)).toArray(),.025,.064+R()*.055,.024,i%6?0xfff6dc:0xf9cd7b)
 o.quaternion.setFromUnitVectors(Y,v)
 }
 ring(0,.33,0,.327,.072,red).rotation.x=Math.PI/2
 pipe([V(-.22,.35,0),V(-.52,.36,0),V(-.75,.48,0),V(-.97,.44,0)],.068,red)
 batch()
 let eyes=[],legs=[]
 for(let a of [-1,1]){
 legs.push(ball(.15*a,.11,0,.1,.132,.14,iron))
 let e=ball(.15*a,.66,.354,.078,.115,.045,0x121b28)
 let gl=ball(.15*a-.016,.697,.396,.023,.023,.018,0xffffff)
 eyes.push(e);e.attach(gl)
 ball(.26*a,.55,.291,.06,.034,.022,0xf29473)
 }
 root.userData={eyes,legs};return root
}
