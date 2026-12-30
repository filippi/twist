import {Vector3} from 'three'
export const dir=(a,b)=>new Vector3(Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b))
export function offset(a,b,depth,height){
 return dir(a,b).multiplyScalar(depth).add(new Vector3(0,height,0))
}
export function error(p,q,link,az,el){
 let axis=dir(az,el),d=q.clone().sub(p);d.y-=link.h
 return d.addScaledVector(axis,-d.dot(axis)).length()
}
export function height(p,q,u){
 let count=Math.round(Math.abs(q.y-p.y)/.15)
 return count?p.y+(q.y-p.y)*Math.min(count,Math.floor(u*count+.5))/count:p.y
}
