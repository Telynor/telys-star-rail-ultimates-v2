import { test } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {readFileSync} from "node:fs";
import * as finality from "../scripts/finality.mjs";
const code=readFileSync(new URL("../scripts/module.js",import.meta.url),"utf8");
const part=(from,to)=>code.slice(code.indexOf(from),code.indexOf(to,code.indexOf(from)));
const damageCode=part("function installDamageScrollingTextOverride()","async function broadcastDamageResult")+part("async function showBreakResult(payload)","async function broadcastWeaknessBreak");
const actor={uuid:"Actor.leader"},combat={started:true,getFlag:()=>({leader:actor.uuid})};
function world(){
 finality.clearDamageMarks();
 const calls=[],token={center:{x:100,y:100},w:100,h:100,document:{uuid:"Token.test"},actor:{uuid:"Actor.victim"}},other={center:{x:500,y:500},w:100,h:100,document:{uuid:"Token.other"}};
 const canvas={interface:{createScrollingText:async(origin,content,options)=>calls.push({origin,content,options})},tokens:{get:()=>token,placeables:[token,other]},scene:{id:"scene"}};
 const context={canvas,state:{},finality,Date,console,MODULE_ID:"test",game:{actors:{get:()=>null}},CONST:{TEXT_ANCHOR_POINTS:{CENTER:0,TOP:1}},clamp:(n,a,b)=>Math.min(b,Math.max(a,n)),suppressBossTransitionText:()=>false,damageDisplayStyle:()=>({fontSize:42,bold:true,gradient:false,topColor:"#fff",bottomColor:"#fff"}),loadSplashFont:async()=>"Arial",safePopupColor:(c,f)=>c||f,breakDisplayTarget:()=>token,renderBrokenTokenOverlay:async()=>{}};
 vm.createContext(context); vm.runInContext(damageCode+"\ninstallDamageScrollingTextOverride();",context);
 return {calls,token,other,canvas,context};
}
function glow(style,fill){
 assert.equal(style.fill,fill);assert.equal(style.dropShadow,true);assert.equal(style.dropShadowColor,"#b36aff");assert.equal(style.dropShadowDistance,0);assert.ok(style.dropShadowBlur>=8);assert.notEqual(style.stroke,"#b36aff");assert.ok(style.padding>=style.dropShadowBlur);
}
test("Contra-Time uses solid element fill and a centered soft glow",()=>glow(finality.damagePresentation(true,"#ffcc66").textStyle,"#ffcc66"));
test("native Foundry scrolling text receives glow in the documented textStyle object, never on unrelated or heal text",async()=>{
 const {calls,token,other,canvas}=world();finality.markDamageTargets(actor,[token],"#ffcc66",combat);
 await canvas.interface.createScrollingText(other.center,"-11");
 await canvas.interface.createScrollingText(token.center,"+5");
 await canvas.interface.createScrollingText(token.center,"-42",{textStyle:{fontStyle:"italic"}});
 assert.equal(calls[0].content,"-11");assert.equal(calls[0].options.textStyle,undefined);
 assert.equal(calls[1].content,"+5");assert.equal(calls[1].options.textStyle,undefined);
 assert.equal(calls[2].content,"(Contra-Time)\n-42");glow(calls[2].options.textStyle,"#ffcc66");
 assert.equal(calls[2].options.textStyle.fontStyle,"italic");assert.equal(calls[2].options.textStyle.fontSize,42);
 await canvas.interface.createScrollingText(token.center,"-43");assert.equal(calls[3].content,"-43");
});
test("explicit damage popup uses the same purple glow",async()=>{
 const {calls,context}=world();await context.showBreakResult({sceneId:"scene",tokenId:"test",damage:42,plainDamage:true,contraTime:true,color:"#66e0ff"});
 assert.equal(calls[0].content,"(Contra-Time)\n42");glow(calls[0].options.textStyle,"#66e0ff");
});
test("ordinary popup keeps its previous presentation",async()=>{
 const {calls,context}=world();await context.showBreakResult({sceneId:"scene",tokenId:"test",damage:42,plainDamage:true,critical:true,color:"#66e0ff"});
 assert.equal(calls[0].content,"CRIT Hit\n42");assert.equal(calls[0].options.textStyle,undefined);assert.equal(calls[0].options.strokeThickness,2);
});
test("portrait styling is blurred with zero offset, rather than four crisp directional shadows",()=>{
 const css=readFileSync(new URL("../styles/finality.css",import.meta.url),"utf8");
 const line=css.split("\n").find(l=>l.includes(".tsru-finality-leader .tsru-combat-party-portrait img"));
 assert.match(line,/drop-shadow\(0 0 4px/);assert.match(line,/drop-shadow\(0 0 10px/);assert.doesNotMatch(line,/drop-shadow\(-?1\.5px/);
});
