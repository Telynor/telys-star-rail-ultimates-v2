/**
 * A single planar crack network derived from the exact shared boundaries of
 * the 35 shards. Edges are unique, junctions coincide, and all terminal nodes
 * lie at the frame boundary. Growth follows graph distances, never independent
 * interior beams appearing out of nowhere.
 */
import {GEOMETRY} from "./geometry.mjs";
export const CRACK_W=960,CRACK_H=540;
const eps=.012;
const key=([x,y])=>x.toFixed(3)+","+y.toFixed(3);
const read=k=>k.split(",").map(Number);
const length=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
function on(a,b,p){const dx=b[0]-a[0],dy=b[1]-a[1],len2=dx*dx+dy*dy;if(len2<eps*eps)return false;const t=((p[0]-a[0])*dx+(p[1]-a[1])*dy)/len2;return t>=-1e-5&&t<=1+1e-5&&Math.abs((p[0]-a[0])*dy-(p[1]-a[1])*dx)/Math.sqrt(len2)<eps;}
export function buildCrackNetwork(g=GEOMETRY){
  const all=new Map();
  const paths=g.paths.map(p=>p.map(([x,y])=>[x*CRACK_W,y*CRACK_H]));
  for(const [i,p] of g.shards.entries()){
    const points=p.vertices.map(([x,y])=>key([x*CRACK_W,y*CRACK_H]));
    for(let j=0;j<points.length;j++){
      const a=points[j],b=points[(j+1)%points.length];if(a===b)continue;
      const e=[a,b].sort(),id=e.join("|");if(!all.has(id))all.set(id,{id,keys:e,faces:[]});all.get(id).faces.push(i);
    }
  }
  const edges=[...all.values()].filter(e=>e.faces.length===2).map(e=>{
    const [a,b]=e.keys.map(read),matches=[];
    for(let n=0;n<paths.length;n++)if(paths[n].slice(1).some((q,j)=>on(paths[n][j],q,a)&&on(paths[n][j],q,b)))matches.push(n);
    const primary=matches.some(n=>n<3),len=length(a,b),theta=Math.atan2(b[1]-a[1],b[0]-a[0]);
    const weight=primary?1.55+0.28*Math.abs(Math.cos(theta)):0.59+0.44*Math.abs(Math.cos(theta*1.7+len*.017))+.35*clamp(len/160);
    return {...e,a,b,len,primary,weight,theta};
  });
  const adj=new Map();
  for(const edge of edges)for(const k of edge.keys){if(!adj.has(k))adj.set(k,[]);adj.get(k).push(edge);}
  function distances(seeds,allowed){
    const d=new Map([...adj.keys()].map(k=>[k,Infinity]));for(const s of seeds)if(d.has(s))d.set(s,0);
    const todo=new Set(adj.keys());
    while(todo.size){
      let next=null,min=Infinity;for(const k of todo)if(d.get(k)<min){next=k;min=d.get(k);}
      if(next===null)break;todo.delete(next);
      for(const e of adj.get(next)){if(!allowed(e))continue;const b=e.keys[0]===next?e.keys[1]:e.keys[0];if(min+e.len<d.get(b))d.set(b,min+e.len);}
    }
    return d;
  }
  const roots=[key(paths[0][0]),key(paths[1][0])],early=distances(roots,e=>e.primary);
  const seeds=[...adj.keys()].filter(k=>Number.isFinite(early.get(k)));
  const later=distances(seeds,()=>true);
  // Arrival times are attached to junctions, not paths; the unit front
  // moves out from an already-created junction along each adjoining edge.
  const earlyMax=Math.max(...seeds.map(k=>early.get(k))),laterMax=Math.max(...[...later.values()].filter(Number.isFinite));
  const earlySpeed=earlyMax/.63,lateSpeed=laterMax/.36;
  for(const e of edges){
    const d=e.primary?early:later,start=e.primary?.22:1.13,speed=e.primary?earlySpeed:lateSpeed;
    e.aTime=start+d.get(e.keys[0])/speed;e.bTime=start+d.get(e.keys[1])/speed;e.speed=speed;
  }
  return {edges,adj,roots,earlySpeed,lateSpeed};
}
export const NETWORK=buildCrackNetwork();
export function visibleIntervals(edge,t) {
  const a=clamp((t-edge.aTime)*edge.speed/edge.len),b=clamp((t-edge.bTime)*edge.speed/edge.len);
  if(a+b>=1-1e-8)return [[0,1]];
  const out=[];if(a>1e-6)out.push([0,a]);if(b>1e-6)out.push([1-b,1]);return out;
}
export function edgePoint(edge,u){return [edge.a[0]+(edge.b[0]-edge.a[0])*u,edge.a[1]+(edge.b[1]-edge.a[1])*u];}
export function edgeProgress(edge,t){return visibleIntervals(edge,t).reduce((s,[a,b])=>s+b-a,0);}
