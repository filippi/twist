import * as T from 'three'
import {LineSegments2} from 'three/addons/lines/LineSegments2.js'
import {LineSegmentsGeometry} from 'three/addons/lines/LineSegmentsGeometry.js'
import {LineMaterial} from 'three/addons/lines/LineMaterial.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {V} from './art.js'
export function build(paths,links){
 let root=new T.Group(),segments=[],batches=new Map()
 const ink=0x172b37,paper=0xfff8de,stair=0xfdf6e4,gold=0xf9aa25
 function mesh(g,p,c=paper,edge=true){
 g.translate(p.x,p.y,p.z)
 if(edge){let e=new T.EdgesGeometry(g,32);segments.push(...e.attributes.position.array);e.dispose()}
 if(!batches.has(c))batches.set(c,[])
 batches.get(c).push(g.index?g.toNonIndexed():g)
 }
 function box(p,w,h,d,c,edge){mesh(new T.BoxGeometry(w,h,d),p,c,edge)}
 const w=.85,H=.62
 for(let path of paths){
 for(let i=1;i<path.length;i++){
 let a=path[i-1],b=path[i],mid=a.clone().lerp(b,.5),dx=Math.abs(b.x-a.x),dz=Math.abs(b.z-a.z),dy=b.y-a.y
 let axis=b.clone().sub(a);axis.y=0;axis.normalize()
 let before=i==1?w/2:0,after=i===path.length-1?w/2:0
 if(dy){
 let count=Math.round(Math.abs(dy)/.15),length=(dx+dz)/count
 for(let j=0;j<=count;j++){
 let p=a.clone().lerp(b,j/count)
 box(p.add(V(0,-H/2,0)),dx?length+.002:w,H,dz?length+.002:w,stair)
 }
 }else{
 let l=dx+dz+before+after
 mid.addScaledVector(axis,(after-before)*.5)
 box(mid.add(V(0,-H/2,0)),dx?l:w,H,dz?l:w)
 }
 if(i<path.length-1){
 // Vertical graphite spines anchor the impossible turns.
 let h=i%2?2.45:1.55
 box(b.clone().add(V(0,-H-h/2,0)),.52,h,.52)
 box(b.clone().add(V(0,-H-h-.05,0)),.53,.1,.53,ink,false)
 }
 }
 }
 const start=paths[0][0],finish=paths.at(-1).at(-1)
 function disc(p,r,c,h){mesh(new T.CylinderGeometry(r,r,.017,48),p.clone().add(V(0,h,0)),c,false)}
 disc(start,.29,ink,.012);disc(start,.24,paper,.025)
 for(let i=0;i<links.length;i++){
 for(let p of [paths[i].at(-1),paths[i+1][0]]){
 disc(p,.347,ink,.021);disc(p,.285,gold,.035);disc(p,.21,ink,.05)
 }
 let m=links[i].mask
 if(m)box(m.clone().add(V(0,-.8,0)),1.12,4.7,1.12)
 }
 // Painted yellow portal with a dark rim and a single glowing porthole.
 for(let [r,c,z] of [[.435,ink,0],[.37,gold,.045]]){
 let s=new T.Shape();s.moveTo(-r,0);s.lineTo(-r,.91);s.absarc(0,.91,r,Math.PI,0,true);s.lineTo(r,0);s.closePath()
 mesh(new T.ExtrudeGeometry(s,{depth:.07,bevelEnabled:false}),finish.clone().add(V(0,0,z)),c,false)
 }
 mesh(new T.TorusGeometry(.125,.018,8,32),finish.clone().add(V(0,.89,.13)),ink,false)
 mesh(new T.SphereGeometry(.055,12,8),finish.clone().add(V(.23,.48,.12)),ink,false)
 for(let [color,gs] of batches){
 let mat=new T.MeshStandardMaterial({color,roughness:.92,emissive:color===gold?0xff7000:color===ink?0:0xfff4ce,emissiveIntensity:color===gold?.75:.11,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1})
 let m=new T.Mesh(mergeGeometries(gs),mat);m.castShadow=m.receiveShadow=true;root.add(m)
 }
 let lines=new LineSegments2(new LineSegmentsGeometry().setPositions(segments),new LineMaterial({color:0x142839,linewidth:Math.max(1.25,Math.min(innerWidth,innerHeight)*.00235),toneMapped:false,alphaToCoverage:true}))
 lines.renderOrder=3;lines.name='graphite';root.add(lines);return root
}
