import test from "node:test";import assert from "node:assert/strict";
import {GEOMETRY,PARTICLES} from "../scripts/geometry.mjs";
import {shardTransform,viewportSize,normalizedTime,durationMs,SHATTER_SECONDS} from "../scripts/compositor.mjs";
import {registerTransition,TRANSITION_ID,DEFAULT_DURATION,createGlassFilter} from "../scripts/main.mjs";
test("35 faces cover whole outgoing screen",()=>{
 const area=GEOMETRY.shards.reduce((sum,p)=>sum+p.vertices.reduce((a,v,i)=>{const n=p.vertices[(i+1)%p.vertices.length];return a+v[0]*n[1]-v[1]*n[0];},0)/2,0);
 assert.equal(GEOMETRY.shards.length,35);assert.ok(Math.abs(area-1)<1e-5);
});
test("identity at explosion, clear by end",()=>{
 for(const p of GEOMETRY.shards){const m=shardTransform(p,0);assert.deepEqual([m.a,m.b,m.c,m.d,m.e,m.f,m.alpha].map(x=>Math.round(x*1000)/1000+0),[1,0,0,1,0,0,1]);assert.equal(shardTransform(p,1.2).alpha,0);}
});
test("motion is finite and non-singular",()=>{
 for(const p of GEOMETRY.shards)for(let dt=0;dt<1.2;dt+=.033){const m=shardTransform(p,dt);assert.ok(Object.values(m).every(Number.isFinite));assert.ok(Math.abs(m.a*m.d-m.b*m.c)>.008);}
});
test("viewport scale fills current screen, including ultrawide and portrait",()=>{
 for(const [w,h] of [[1920,1080],[2560,1080],[800,600],[600,1000],[3840,2160]]){
   const [a,b]=viewportSize(w,h);assert.ok(Math.abs(a/b-w/h)<.005);assert.ok(a*b<=8300000);
 }
});
test("native HD and 4K viewport resolution retained",()=>{assert.deepEqual(viewportSize(2560,1440),[2560,1440]);assert.deepEqual(viewportSize(3840,2160),[3840,2160]);assert.ok(viewportSize(5120,2880)[0]<5120);});
test("duration mapping and glass particles",()=>{
 assert.equal(durationMs(undefined),4500);assert.equal(normalizedTime(4500,4500),4.5);assert.equal(normalizedTime(2250,9000),1.125);
 assert.equal(PARTICLES.length,310);assert.equal(PARTICLES.filter(p=>p.burst).length,155);assert.ok(PARTICLES.filter(p=>p.burst).every(p=>p.birth>=SHATTER_SECONDS));
});
test("native registry adds one unique entry and retains existing transitions",()=>{
 class Base {static TYPES={FADE:"fade"};}
 const existing={id:"glitch"};const config={Canvas:{sceneTransitions:{glitch:existing}}};
 assert.equal(registerTransition(config,{canvas:{rendering:{filters:{TextureTransitionFilter:Base}}}}),true);
 assert.equal(config.Canvas.sceneTransitions.glitch,existing);
 const def=config.Canvas.sceneTransitions[TRANSITION_ID];assert.equal(def.id,TRANSITION_ID);assert.equal(def.defaultDuration,DEFAULT_DURATION);assert.equal(def.filterType,"fade");assert.ok(def.filterClass.prototype instanceof Base);
 assert.equal(registerTransition({},{}),false);
});

import {NETWORK,visibleIntervals,edgeProgress} from "../scripts/fracture.mjs";
test("unique contiguous geometry has no hanging endpoints inside viewport",()=>{
 assert.equal(NETWORK.edges.length,61);assert.equal(NETWORK.adj.size,47);
 assert.equal(new Set(NETWORK.edges.map(e=>e.id)).size,61);
 for(const edge of NETWORK.edges)assert.equal(edge.faces.length,2);
 const seen=new Set([NETWORK.roots[0]]),stack=[NETWORK.roots[0]];
 while(stack.length){const a=stack.pop();for(const e of NETWORK.adj.get(a)){const b=e.keys[0]===a?e.keys[1]:e.keys[0];if(!seen.has(b)){seen.add(b);stack.push(b);}}}
 assert.equal(seen.size,NETWORK.adj.size);
 for(const [key,edges] of NETWORK.adj)if(edges.length===1){const [x,y]=key.split(",").map(Number);assert.ok(x===0||x===960||y===0||y===540,"interior dead-end "+key);}
});
test("all growing cracks connect to already-reached junctions",()=>{
 const previous=new Map();
 for(let i=0;i<=160;i++){
   const t=i/100,seen=new Set(NETWORK.roots),stack=[...seen];
   while(stack.length){const a=stack.pop();for(const e of NETWORK.adj.get(a)){
    if(edgeProgress(e,t)<1-1e-8)continue;
    const b=e.keys[0]===a?e.keys[1]:e.keys[0];if(!seen.has(b)){seen.add(b);stack.push(b);}
   }}
   for(const e of NETWORK.edges){
    const f=edgeProgress(e,t);assert.ok(f+1e-8>=(previous.get(e.id)??0));previous.set(e.id,f);
    for(const [a,b] of visibleIntervals(e,t)){
     assert.ok(a===0||b===1,"isolated crack segment");
     assert.ok((a===0&&seen.has(e.keys[0]))||(b===1&&seen.has(e.keys[1])),"unconnected growth");
    }
   }
 }
 assert.ok(NETWORK.edges.every(e=>edgeProgress(e,1.6)===1));
 assert.ok(Math.max(...NETWORK.edges.filter(e=>!e.primary).map(e=>e.weight))<Math.min(...NETWORK.edges.filter(e=>e.primary).map(e=>e.weight)));
});

import {createStartupGuard,queueNativeStartupCancel} from "../scripts/startup.mjs";
test("initial active Glass Shatter scene skips before or after canvasReady",()=>{
 for(const readyFirst of [false,true]){
  const guard=createStartupGuard(TRANSITION_ID);
  const scene={id:"scene-a",transition:{type:TRANSITION_ID}};
  if(readyFirst)guard.noteReady(scene);
  assert.equal(guard.claimStartupSkip(),true);
  if(!readyFirst)guard.noteReady(scene);
  assert.equal(guard.claimStartupSkip(),false,"one startup skip only");
  guard.noteTearDown();guard.noteReady({id:"scene-b",transition:{type:TRANSITION_ID}});
  assert.equal(guard.claimStartupSkip(),false,"real scene activation must play");
 }
});
test("normal first scene and a later Glass Shatter scene never skip",()=>{
 const guard=createStartupGuard(TRANSITION_ID);guard.noteReady({id:"scene-a",transition:{type:"fade"}});
 assert.equal(guard.claimStartupSkip(),false);
 guard.noteTearDown();guard.noteReady({id:"scene-b",transition:{type:TRANSITION_ID}});
 assert.equal(guard.claimStartupSkip(),false);
});
test("joining/reloading gets a fresh per-client startup guard",()=>{
 const a=createStartupGuard(TRANSITION_ID);a.noteReady({id:"a",transition:{type:"fade"}});
 const b=createStartupGuard(TRANSITION_ID);b.noteReady({id:"b",transition:{type:TRANSITION_ID}});
 assert.equal(a.claimStartupSkip(),false);assert.equal(b.claimStartupSkip(),true);
});
test("startup cancels only its native animation, guarded against a newer activation",async()=>{
 let cancelled=0;const c={isRunning:true,promise:Promise.resolve(),cancel(){cancelled++;return Promise.resolve();}};
 assert.equal(queueNativeStartupCancel(c),true);await Promise.resolve();assert.equal(cancelled,1);
 assert.equal(queueNativeStartupCancel(c),true);c.promise=Promise.resolve("new");await Promise.resolve();assert.equal(cancelled,1);
 c.isRunning=false;assert.equal(queueNativeStartupCancel(c),false);
});
