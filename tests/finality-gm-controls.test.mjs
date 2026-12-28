import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import Handlebars from "handlebars";
import * as f from "../scripts/finality.mjs";
const collection=items=>Object.assign(items,{get:id=>items.find(c=>c.id===id)});
function world({wait=()=>Promise.resolve(),busy=()=>false}={}){
 const users=collection([{id:"gm",isGM:true},{id:"owner",isGM:false},{id:"stranger",isGM:false}]);
 const actor=(id,type="character",eligible=false)=>({id,uuid:"Actor."+id,name:id,img:id+".png",type,isOwner:id==="hero",prototypeToken:{disposition:type==="npc"?-1:1},flags:{finality:{eligible,starting:230,text:"<p>Rewrite time!</p>"}},getFlag(_,k){return this.flags[k]},testUserPermission:u=>id==="hero"&&u.id==="owner"});
 const hero=actor("hero"),npc=actor("enemy","npc"),other=actor("other","character",true);
 const entry=(actor,i,flags={})=>({id:actor.id+"-turn",actor,name:actor.name,initiative:i,flags,getFlag(_,k){return this.flags[k]}});
 const tempAha=entry(actor("aha"),99,{ahaInstantCombatant:true}),tempUlt=entry(actor("ult"),30,{temporaryUltimate:true});
 const combat={id:"battle",started:true,round:2,flags:{},combatants:collection([entry(npc,20),entry(hero,10),entry(other,5),tempAha,tempUlt]),getFlag(_,k){return this.flags[k]},async setFlag(_,k,v){this.flags[k]=structuredClone(v)}};
 combat.combatant=combat.combatants[0];const resume=combat.combatant,log=[];
 globalThis.game={combat,combats:collection([combat]),users,user:users[0]};
 globalThis.foundry={utils:{randomID:()=>String(log.length)+"-serial"}};
 f.initRuntime({authority:()=>game.user.isGM,send:p=>log.push(["socket",p]),busy,play:p=>log.push(["play",p]),wait,
  async insert(actor,c,r,source){log.push(["insert",source.id,r]);const t={...entry(actor,15,{temporaryFinality:true}),id:"finality-temp",parent:c};c.combatants.push(t);c.combatant=t;return t},
  async remove(t){log.push(["remove",t.id]);combat.combatants.splice(combat.combatants.indexOf(t),1);combat.combatant=resume;combat.round=2},
  async post(actor,text,id){log.push(["post",actor.id,text,id])}});
 return {hero,npc,other,combat,resume,log,users};
}
const flush=()=>new Promise(resolve=>setImmediate(resolve));
test("GM picker lists only natural PC/NPC combatants and never rewrites sheet eligibility",async()=>{
 const {hero,npc,combat}=world();
 assert.deepEqual(f.gmControlData(combat).choices.map(x=>x.value),[npc.uuid,hero.uuid,"Actor.other"]);
 assert.equal(f.gmControlData(null).canPick,false);
 await f.setCombatLeader(combat,npc.uuid);
 assert.equal(f.isLeader(npc,combat),true);assert.equal(npc.flags.finality.eligible,false);
 assert.equal(f.stateFor(combat).gmOverride,true);assert.equal(f.stateFor(combat).energy,230);
 assert.match(f.gmControlsMarkup(combat),/value="Actor.enemy" selected/);
 await f.setCombatLeader(combat,hero.uuid);assert.equal(f.isLeader(npc,combat),false);
 await f.setCombatLeader(combat,"");assert.equal(f.isLeader(hero,combat),false);assert.equal(f.gmControlData(combat).canForce,false);
});
test("forcing bypasses Energy, plays once, inserts action, holds Chorus, then restores pre-test Energy",async()=>{
 const {hero,combat,resume,log}=world();
 await f.setCombatLeader(combat,hero.uuid);await f.setEnergy(combat,317);
 assert.equal(await f.toggleForcedFinality(combat),true);
 const state=f.stateFor(combat);assert.equal(state.phase,"turn");assert.equal(state.forced,true);assert.equal(state.energy,0);assert.equal(state.restoreEnergy,317);
 assert.equal(log.filter(x=>x[0]==="play").length,1);assert.equal(log.filter(x=>x[0]==="insert").length,1);
 assert.deepEqual(log.find(x=>x[0]==="post").slice(1),["hero","<p>Rewrite time!</p>","finality-temp"]);
 assert.match(f.gmControlsMarkup(combat),/End Forced Finality/);
 await f.complete(combat,"finality-temp","gm");assert.equal(combat.combatant,resume);
 combat.round=9;await f.handleTurn(combat);assert.equal(f.stateFor(combat).phase,"chorus");
 assert.equal(await f.toggleForcedFinality(combat),true);
 assert.equal(f.stateFor(combat).phase,"charging");assert.equal(f.stateFor(combat).energy,317);assert.equal(f.stateFor(combat).forced,false);
 assert.equal(f.isLeader(hero,combat),true);assert.equal(hero.flags.finality.eligible,false);
});
test("turning forced mode off during the cinematic cancels the queued insertion and refunds",async()=>{
 let resolveWait;const {hero,combat,log,resume}=world({wait:()=>new Promise(resolve=>resolveWait=resolve)});
 await f.setCombatLeader(combat,hero.uuid);
 const activation=f.toggleForcedFinality(combat);await flush();
 assert.equal(f.stateFor(combat).phase,"animating");assert.equal(await f.toggleForcedFinality(combat),true);
 resolveWait();assert.equal(await activation,false);assert.equal(combat.combatant,resume);
 assert.equal(f.stateFor(combat).energy,230);assert.equal(log.some(x=>x[0]==="insert"),false);
 assert.ok(log.some(x=>x[0]==="socket"&&x[1].type==="finalityCancelClock"));
});
test("ending while the extra turn is active removes it and resumes the interrupted turn",async()=>{
 const {npc,combat,resume}=world();await f.setCombatLeader(combat,npc.uuid);await f.toggleForcedFinality(combat);
 assert.equal(f.isFinalityTurn(combat.combatant),true);await f.toggleForcedFinality(combat);
 assert.equal(combat.combatant.id,resume.id);assert.equal(combat.combatants.get("finality-temp"),undefined);assert.equal(f.stateFor(combat).energy,230);
});
test("GM-only privilege and existing interrupt locks are respected",async()=>{
 const {hero,combat,users}=world({busy:()=>true});
 await f.setCombatLeader(combat,hero.uuid);assert.equal(await f.toggleForcedFinality(combat),false);assert.equal(f.stateFor(combat).energy,230);
 game.user=users[1];await assert.rejects(f.setCombatLeader(combat,hero.uuid),/active GM/);await assert.rejects(f.toggleForcedFinality(combat),/active GM/);
 assert.equal(await f.activate(combat,hero.uuid,"owner",{force:true}),false);
});
test("both GM templates render the actual control markup and sheet has searchable Finality button",()=>{
 const {combat}=world();
 Handlebars.registerHelper("checked",value=>value?"checked":"");
 const markup=f.gmControlsMarkup(combat);
 for(const path of ["gm-panel","dm-combat-menu"]){
   const html=Handlebars.compile(readFileSync(new URL("../templates/"+path+".hbs",import.meta.url),"utf8"))({finalityControls:markup,finalityTab:true,hasCombat:true});
   assert.match(html,/data-finality-gm-leader/);assert.match(html,/data-finality-gm-force/);
 }
 const sheet=readFileSync(new URL("../templates/ultimate-tab.hbs",import.meta.url),"utf8");
 assert.match(sheet,/data-settings-page="combat">\s*<h3><i class="fas fa-hourglass-half"><\/i> Finality<\/h3>/);
 assert.match(sheet,/data-action="open-finality-settings"/);
});
