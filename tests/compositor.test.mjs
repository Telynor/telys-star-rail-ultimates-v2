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
