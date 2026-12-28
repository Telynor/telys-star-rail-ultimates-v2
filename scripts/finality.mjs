import {npcAllegiance} from "./npc-rules.mjs";

export const ID = "telys-star-rail-ultimates";
export const PURPLE = "#b36aff";
export const CLOCK_VIDEO = `modules/${ID}/assets/finality-clock.webm`;
export const CLOCK_STILL = `modules/${ID}/assets/finality-clock-preview.png`;
export const VISUAL_MS = 4000;
export const ENERGY_MAX = 1000;
const FLAG = "finalityState";
const CONFIG = "finality";
const clamp = (v,min,max,fallback=min) => Number.isFinite(Number(v)) ? Math.min(max,Math.max(min,Number(v))) : fallback;
const esc = s => String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const key = actor => actor?.uuid ?? actor?.id ?? "";
export function normalizeConfig(raw={}) {
  return {eligible: Boolean(raw.eligible), icon:String(raw.icon??""), portrait:String(raw.portrait??""),
    x:clamp(raw.x??50,0,100,50), y:clamp(raw.y??50,0,100,50), zoom:clamp(raw.zoom??100,50,400,100),
    text:String(raw.text??""), starting:Math.round(clamp(raw.starting??0,0,ENERGY_MAX)),
    gain:Math.round(clamp(raw.gain??100,0,ENERGY_MAX)), gainMode:["manual","weakness","toughness"].includes(raw.gainMode)?raw.gainMode:"weakness",
    rounds:Math.round(clamp(raw.rounds??1,1,10))};
}
export const configFor = actor => normalizeConfig(actor?.getFlag?.(ID,CONFIG)??{});
export function normalizeState(raw={}) {
  return {leader:String(raw.leader??""), energy:Math.round(clamp(raw.energy??0,0,ENERGY_MAX)), phase:["charging","animating","turn","chorus"].includes(raw.phase)?raw.phase:"charging",
    serial:String(raw.serial??""), temporary:String(raw.temporary??""), resumeId:String(raw.resumeId??""), gmOverride:Boolean(raw.gmOverride), forced:Boolean(raw.forced), restoreEnergy:Math.round(clamp(raw.restoreEnergy??0,0,ENERGY_MAX)),
    resumeRound:Math.max(0,Number(raw.resumeRound)||0), expiresRound:Math.max(0,Number(raw.expiresRound)||0)};
}
export const stateFor = combat => normalizeState(combat?.getFlag?.(ID,FLAG)??{});
export const isFinalityTurn = combatant => Boolean(combatant?.getFlag?.(ID,"temporaryFinality"));
export const isLeader = (actor,combat=globalThis.game?.combat) => Boolean(combat?.started && key(actor) && stateFor(combat).leader===key(actor));
export const isContraTime = isLeader;
export const isNaturalCombatant=c=>Boolean(["character","npc"].includes(c?.actor?.type)&&key(c.actor)&&!isFinalityTurn(c)&&!["temporaryUltimate","actionAdvance","talentTurnCombatant","ahaInstantCombatant","elationActionCombatant"].some(flag=>c.getFlag?.(ID,flag)));
export const leaderCombatant = (combat,leader=stateFor(combat).leader) => [...(combat?.combatants??[])].find(c=>isNaturalCombatant(c)&&key(c.actor)===leader);
export function gmControlData(combat){
  const f=stateFor(combat),choices=[];
  const seenActors=new Set();
  if(combat?.started)for(const c of combat.combatants??[]){
    if(!isNaturalCombatant(c)||seenActors.has(key(c.actor)))continue;
    seenActors.add(key(c.actor));choices.push({value:key(c.actor),name:c.name||c.actor.name,type:c.actor.type});
  }
  const hasLeader=choices.some(c=>c.value===f.leader);
  return {choices,leader:hasLeader?f.leader:"",phase:f.phase,forced:f.forced,energy:f.energy,canPick:Boolean(combat?.started&&f.phase==="charging"),canForce:Boolean(combat?.started&&(f.forced||(hasLeader&&f.phase==="charging")))};
}
export function gmControlsMarkup(combat){
  const d=gmControlData(combat),status=d.forced?"Forced — "+d.phase:d.phase==="charging"?(d.leader?"Charging "+d.energy+"/1000":"No leader"):d.phase;
  return `<div class="tsru-finality-gm-controls"><label>Finality Leader<select data-finality-gm-leader ${d.canPick?"":"disabled"}><option value="">— Select a combatant —</option>${d.choices.map(c=>`<option value="${esc(c.value)}" ${d.leader===c.value?"selected":""}>${esc(c.name)} (${c.type==="npc"?"NPC":"PC"})</option>`).join("")}</select></label><button type="button" data-finality-gm-force aria-pressed="${d.forced}" class="${d.forced?"is-forced":""}" ${d.canForce?"":"disabled"}><i class="fas fa-hourglass-half"></i> ${d.forced?"End Forced Finality":"Force Finality Active"}</button><small data-finality-gm-status>${esc(status)}</small><small>GM testing: bypasses Energy, plays the clock and adds the Finality Action turn. Turn off to restore the previous Energy.</small></div>`;
}
export function bindGMControls(root,refresh=()=>{}){
  if(!root?.querySelectorAll)return;
  for(const select of root.querySelectorAll("[data-finality-gm-leader]"))select.addEventListener("change",async()=>{
    select.disabled=true;
    try{await setCombatLeader(game.combat,select.value);}catch(error){ui.notifications.warn(error.message);}finally{refresh();}
  });
  for(const button of root.querySelectorAll("[data-finality-gm-force]"))button.addEventListener("click",async()=>{
    button.disabled=true;
    try{if(!await toggleForcedFinality(game.combat))ui.notifications.warn("Choose a Finality Leader in active combat and finish any pending interrupt first.");}
    catch(error){ui.notifications.error(error.message);}finally{refresh();}
  });
}
export const ready = (actor,combat=globalThis.game?.combat) => isLeader(actor,combat)&&stateFor(combat).phase==="charging"&&stateFor(combat).energy>=ENERGY_MAX;
export function gainFor(config, {matchesWeakness,reduction}) {
  if(config.gainMode==="weakness") return matchesWeakness ? config.gain : 0;
  if(config.gainMode==="toughness") return Math.floor(Math.max(0,reduction)*config.gain/10);
  return 0;
}
export function damagePresentation(contra, color, originalLabel="") {
  if(!contra)return {label:originalLabel};
  const fill=/^#[0-9a-f]{6}$/i.test(color)?color:"#ffffff";
  // Center the blurred shadow on the glyph instead of outlining it.
  // Foundry V14 forwards this object through createScrollingText's textStyle option.
  const textStyle={fill,stroke:"#17121f",strokeThickness:1,dropShadow:true,
    dropShadowColor:PURPLE,dropShadowAlpha:1,dropShadowBlur:10,dropShadowDistance:0,
    dropShadowAngle:0,padding:14,align:"center"};
  return {label:"(Contra-Time)",fill,textStyle};
}
// Measured from the supplied 1920x1080 alpha clip at 60 fps; normalized to
// aperture radius relative to frame height. The video itself occludes hands.
const APERTURE = [[0,115],[.05,91],[.10,73],[.15,68],[.20,64],[.30,62],[.40,61],[.65,61],[.75,65],[.85,69],[.95,69],[1,63],[1.05,50],[1.15,43],[1.25,41],[1.35,38],[1.45,34],[1.50,18],[1.58,0]];
export function clockAperture(t) {
  if(t<0||t>=1.58)return {radius:0,opacity:0};
  let i=APERTURE.findIndex(([time])=>time>t);
  if(i<1)i=1;
  const [a,ra]=APERTURE[i-1], [b,rb]=APERTURE[i];
  return {radius:(ra+(rb-ra)*(t-a)/(b-a))/270,opacity:Math.min(1,t/.065,(1.58-t)/.10)};
}
function portraitImage(actor,c=configFor(actor)) {return c.portrait||actor?.img||"icons/svg/mystery-man.svg";}
function portraitMarkup(src,c) {return `<div class="tsru-finality-clock-portrait"><img src="${esc(src)}" alt="" style="object-position:${c.x}% ${c.y}%;transform:scale(${c.zoom/100});transform-origin:${c.x}% ${c.y}%"></div>`;}
export function clockPreview(actor,c=configFor(actor)) {return `<div class="tsru-finality-clock-preview">${portraitMarkup(portraitImage(actor,c),c)}<img class="tsru-finality-clock-art" src="${CLOCK_STILL}" alt="Clock framing preview"></div>`;}
export function hudMarkup(actor,combat=globalThis.game?.combat,{sample=false}={}) {
  if(!sample&&!isLeader(actor,combat))return "";
  const f=sample?{energy:750,phase:"charging"}:stateFor(combat), c=configFor(actor);
  const usable=sample||((game.user.isGM||actor.isOwner)&&ready(actor,combat));
  const label=f.phase==="charging"?`${Math.round(f.energy/10)}%`:f.phase==="chorus"?"CHORUS":"…";
  return `<div class="tsru-finality-bubble ${usable?"is-ready":""}" style="--finality-charge:${f.energy/10}%"><button type="button" data-tsru-finality-skill="${esc(key(actor))}" ${usable?"":"disabled"} title="Finality Skill — ${f.energy}/1000"><img src="${esc(c.icon||`modules/${ID}/assets/paths/Path_Finality.png`)}" alt=""><span></span><strong>${label}</strong></button></div>`;
}
let runtime=null;
let preloaded=null;
const seen=new Set();
let currentOverlay=null, currentOverlaySerial="";
export function preloadClock() {
  if(!globalThis.document)return;
  if(!preloaded){preloaded=document.createElement("video");preloaded.preload="auto";preloaded.src=CLOCK_VIDEO;preloaded.load();}
}
export function playClock(payload, {preview=false, host=document.body}={}) {
  if(!preview){if(seen.has(payload.serial))return;seen.add(payload.serial);if(seen.size>100)seen.delete(seen.values().next().value);currentOverlay?.();}
  const root=document.createElement("div");
  root.className=`tsru-finality-cinematic ${preview?"is-preview":""}`;
  root.innerHTML=`<div class="tsru-finality-clock-stage">${portraitMarkup(payload.portrait,normalizeConfig(payload))}<video playsinline preload="auto" src="${CLOCK_VIDEO}"></video></div>`;
  host.append(root);
  const video=root.querySelector("video"), portrait=root.querySelector(".tsru-finality-clock-portrait");
  let stopped=false,raf=0,frameCallback=0,visualResolve;
  const visualDone=new Promise(resolve=>visualResolve=resolve);
  const remove=()=>{visualResolve();if(stopped)return;stopped=true;cancelAnimationFrame(raf);if(frameCallback)video.cancelVideoFrameCallback?.(frameCallback);clearTimeout(timer);video.pause();video.removeAttribute("src");video.load();root.remove();if(currentOverlay===remove){currentOverlay=null;currentOverlaySerial="";}};
  const timer=setTimeout(remove,12000);
  if(!preview){currentOverlay=remove;currentOverlaySerial=payload.serial;}
  const displayFrame=time=>{
    if(stopped)return;
    const {radius,opacity}=clockAperture(time);
    // The source is 1920×1080. Normalize each axis independently so the
    // portrait aperture stretches with the clip, including mid-play resizes.
    const diameter=radius*2*1.035;
    portrait.style.width=`${diameter*100*9/16}%`;
    portrait.style.height=`${diameter*100}%`;
    portrait.style.opacity=String(opacity);
    root.dataset.finalityFrameTime=String(time);
    // A transparent video tail keeps its audio but doesn't cover or intercept gameplay.
    root.classList.toggle("is-tail",time>=VISUAL_MS/1000);if(time>=VISUAL_MS/1000)visualResolve();
  };
  const animate=()=>{if(stopped)return;displayFrame(video.currentTime);raf=requestAnimationFrame(animate);};
  const decoded=(_now,metadata)=>{if(stopped)return;displayFrame(metadata.mediaTime);frameCallback=video.requestVideoFrameCallback(decoded);};
  portrait.style.opacity="0";
  video.addEventListener("ended",remove,{once:true});video.addEventListener("error",remove,{once:true});
  video.addEventListener("loadedmetadata",()=>{const lag=preview?0:(Date.now()-payload.startedAt)/1000;if(lag>0.2&&lag<video.duration)video.currentTime=lag;},{once:true});
  video.play().catch(()=>{video.muted=true;video.play().catch(remove);});
  if(video.requestVideoFrameCallback)frameCallback=video.requestVideoFrameCallback(decoded);else animate();
  remove.visualDone=visualDone;
  return remove;
}
export function stopClock(serial=""){if(!serial||currentOverlaySerial===serial)currentOverlay?.();clearDamageMarks();}
function side(c){return c?.actor?.type==="character"?"ally":npcAllegiance(c?.actor,c?.token);}
const locks=new Map(), gains=new Map();
async function serialized(combat,fn){
  const id=combat.id,prev=locks.get(id)??Promise.resolve();
  const work=prev.catch(()=>{}).then(fn);locks.set(id,work);
  try{return await work;}finally{if(locks.get(id)===work)locks.delete(id);}
}
async function write(combat,raw){return combat.setFlag(ID,FLAG,normalizeState(raw));}
export function initRuntime(deps){runtime=deps;}
// Associate the display with the actual damaged target, not the last global roll.
// Native scrolling text uses a token center; an unrelated hit/heal cannot inherit
// the leader’s accent on another token.
const damageMarks=new Map();
const targetKey=t=>t?.document?.uuid??t?.uuid??t?.actor?.uuid??t?.actor?.id??t?.id??"";
export function clearDamageMarks(){damageMarks.clear();}
export function markDamageTargets(actor,targets,color,combat=globalThis.game?.combat){
  const contra=isContraTime(actor,combat);
  const ids=[...targets].map(targetKey).filter(Boolean);
  for(const id of ids){if(contra)damageMarks.set(id,{color,expires:Date.now()+15000});else damageMarks.delete(id);}
  return ids;
}
export function readDamageMark(origin,tokens,now=Date.now()){
  for(const token of tokens??[]){
    if(!token.center||Math.hypot(token.center.x-(origin?.x??Infinity),token.center.y-(origin?.y??Infinity))>Math.max(3,Math.min(token.w??0,token.h??0)*.2))continue;
    for(const id of [targetKey(token),key(token.actor)]){
      const mark=damageMarks.get(id);if(!mark)continue;
      damageMarks.delete(id);
      if(mark.expires>=now)return mark;
    }
  }
  return null;
}
export function receiveDamageMark(payload,combat){
  if(!combat?.started||stateFor(combat).leader!==payload.leader)return;
  for(const id of payload.ids??[])if(typeof id==="string"&&id.length<200)damageMarks.set(id,{color:payload.color,expires:Date.now()+15000});
}
export async function selectLeader(actor,combat=game.combat){
  if(!game.user.isGM||!runtime.authority()||!combat?.started||!leaderCombatant(combat,key(actor)))throw Error("Select a combatant in an active combat as GM.");
  if(!configFor(actor).eligible&&!isLeader(actor,combat))throw Error("Enable Finality Leader on this Actor first.");
  return serialized(combat,async()=>{const f=stateFor(combat);if(f.phase!=="charging")throw Error("Finish the current Finality activation first.");
    if(f.leader===key(actor))return write(combat,{});
    return write(combat,{leader:key(actor),energy:configFor(actor).starting});});
}
// The GM panel is an encounter-only override; selecting an NPC or PC never changes its saved sheet eligibility.
export async function setCombatLeader(combat,actorUuid){
  if(!game.user.isGM||!runtime?.authority()||!combat?.started)throw Error("Only the active GM can select a Finality Leader in combat.");
  return serialized(combat,async()=>{
    const f=stateFor(combat);if(f.phase!=="charging")throw Error("End the current Finality activation before changing its leader.");
    if(!actorUuid){clearDamageMarks();return write(combat,{});}
    const c=leaderCombatant(combat,actorUuid);if(!c)throw Error("Choose a PC or NPC from the current combat.");
    clearDamageMarks();
    return write(combat,{leader:actorUuid,energy:f.leader===actorUuid?f.energy:configFor(c.actor).starting,gmOverride:true});
  });
}
export async function toggleForcedFinality(combat){
  if(!game.user.isGM||!runtime?.authority()||!combat?.started)throw Error("Only the active GM can force Finality in combat.");
  const f=stateFor(combat);
  if(f.forced)return endForcedFinality(combat);
  if(f.phase!=="charging"||!leaderCombatant(combat))return false;
  return activate(combat,f.leader,game.user.id,{force:true});
}
export async function endForcedFinality(combat){
  if(!game.user.isGM||!runtime?.authority()||!combat?.started)return false;
  return serialized(combat,async()=>{
    const f=stateFor(combat);if(!f.forced)return false;
    stopClock(f.serial);runtime.send({type:"finalityCancelClock",combatId:combat.id,serial:f.serial,sourceUserId:game.user.id});
    const temporary=combat.combatants.get(f.temporary);if(temporary)await runtime.remove(temporary);
    await write(combat,{...f,energy:f.restoreEnergy,phase:"charging",forced:false,restoreEnergy:0,serial:"",temporary:"",resumeId:"",resumeRound:0,expiresRound:0});
    if(temporary)runtime.afterComplete?.(combat);
    return true;
  });
}
export async function setEnergy(combat,energy){
  if(!game.user.isGM||!runtime.authority()||!combat?.started)throw Error("Only the active GM can change Finality Energy.");
  return serialized(combat,async()=>{const f=stateFor(combat);if(!f.leader||f.phase!=="charging")return;return write(combat,{...f,energy});});
}
export async function grantGain(attacker,combat,eventId,detail){
  if(!runtime?.authority()||!combat?.started||!eventId)return;
  const old=stateFor(combat), leader=leaderCombatant(combat), source=leaderCombatant(combat,key(attacker));
  if(!leader||!source||side(source)!==side(leader)||old.phase!=="charging")return;
  const gain=gainFor(configFor(leader.actor),detail);if(gain<=0)return;
  const id=`${combat.id}:${eventId}:${key(attacker)}`;
  if(gains.has(id))return;gains.set(id,true);const timer=setTimeout(()=>gains.delete(id),120000);timer?.unref?.();
  return serialized(combat,async()=>{const f=stateFor(combat);if(f.leader!==old.leader||f.phase!=="charging")return;
    return write(combat,{...f,energy:f.energy+gain});});
}
export async function request(actorUuid){
  const combat=game.combat;
  if(!combat?.started)return;
  if(runtime.authority())return activate(combat,actorUuid,game.user.id);
  runtime.send({type:"finalityActivate",combatId:combat.id,actorUuid,sourceUserId:game.user.id});
}
export async function activate(combat,actorUuid,userId,{force=false}={}){
  if(!runtime?.authority()||!combat?.started)return false;
  const leader=leaderCombatant(combat,actorUuid),actor=leader?.actor,user=game.users.get(userId);
  if(!actor||!user||(force&&!user.isGM)||(!user.isGM&&!actor.testUserPermission(user,"OWNER")))return false;
  let playback,visualDone;
  await serialized(combat,async()=>{
    const f=stateFor(combat);if(!isLeader(actor,combat)||f.phase!=="charging"||(!force&&(!ready(actor,combat)||(!configFor(actor).eligible&&!f.gmOverride)))||runtime.busy(combat))return;
    const current=combat.combatant;if(!current)return;
    const serial=foundry.utils.randomID(), c=configFor(actor);
    await write(combat,{...f,phase:"animating",serial,energy:0,forced:force,restoreEnergy:force?f.energy:0,resumeId:current.id,resumeRound:combat.round,expiresRound:combat.round+c.rounds});
    playback={type:"finalityClock",combatId:combat.id,serial,sourceUserId:game.user.id,startedAt:Date.now()+100,portrait:portraitImage(actor,c),x:c.x,y:c.y,zoom:c.zoom};
    runtime.send(playback);visualDone=(runtime.play??playClock)(playback)?.visualDone;
  });
  if(!playback)return false;
  const wait=runtime.wait??(ms=>new Promise(resolve=>setTimeout(resolve,ms)));
  await wait(VISUAL_MS+100);
  if(visualDone)await Promise.race([visualDone,wait(3000)]);
  return serialized(combat,async()=>{
    const f=stateFor(combat);
    if(!combat.started||!game.combats.get(combat.id)||f.serial!==playback.serial||f.phase!=="animating")return false;
    if(combat.combatant?.id!==f.resumeId||combat.round!==f.resumeRound||!leaderCombatant(combat,actorUuid)){
      await write(combat,{...f,phase:"charging",energy:f.forced?f.restoreEnergy:ENERGY_MAX,forced:false,restoreEnergy:0,serial:""});return false;
    }
    let temporary;
    try{
      temporary=await runtime.insert(actor,combat,{combatantId:f.resumeId,round:f.resumeRound},leader);
      if(!temporary)throw Error("No Finality turn created");
      await write(combat,{...f,phase:"turn",temporary:temporary.id});
      await runtime.post(actor,configFor(actor).text,temporary.id);
      return true;
    }catch(error){
      if(temporary)await runtime.remove(temporary);
      await write(combat,{...f,phase:"charging",energy:f.forced?f.restoreEnergy:ENERGY_MAX,forced:false,restoreEnergy:0,serial:"",temporary:""});
      throw error;
    }
  });
}
export async function complete(combat,temporaryId,userId){
  if(!runtime?.authority()||!combat)return false;
  return serialized(combat,async()=>{
    const f=stateFor(combat),c=combat.combatants.get(temporaryId),leader=leaderCombatant(combat),user=game.users.get(userId);
    if(f.phase!=="turn"||f.temporary!==temporaryId||!user||(!user.isGM&&!leader?.actor?.testUserPermission(user,"OWNER")))return false;
    if(c)await runtime.remove(c);
    await write(combat,{...f,phase:"chorus",temporary:""});
    runtime.afterComplete?.(combat);
    return true;
  });
}
export async function requestComplete(temporaryId){
  const combat=game.combat;if(!combat)return;
  if(runtime.authority())return complete(combat,temporaryId,game.user.id);
  runtime.send({type:"finalityComplete",combatId:combat.id,temporaryId,sourceUserId:game.user.id});
}
export async function handleTurn(combat){
  if(!runtime?.authority()||!combat?.started)return false;
  const f=stateFor(combat);
  if(f.phase==="animating"&&(combat.combatant?.id!==f.resumeId||combat.round!==f.resumeRound))return false;
  if(f.phase==="animating"||f.phase==="turn"){
    // Suppress ordinary turnStart/turnEnd and resource hooks during the inserted action.
    if(f.phase==="turn"&&combat.combatant?.id!==f.temporary){
      await complete(combat,f.temporary,game.user.id);return true;
    }
    return true;
  }
  if(f.phase==="chorus"&&!f.forced&&combat.round>=f.expiresRound&&(combat.combatant?.id===f.resumeId||combat.round>f.expiresRound||!combat.combatants.get(f.resumeId)))await serialized(combat,()=>write(combat,{...stateFor(combat),phase:"charging",serial:"",resumeId:"",expiresRound:0}));
  return false;
}
export async function startCombat(combat){
  if(!runtime?.authority()||!combat?.started||stateFor(combat).leader)return;
  const eligible=[...(combat.combatants??[])].filter(c=>isNaturalCombatant(c)&&configFor(c.actor).eligible);
  if(eligible.length===1)await write(combat,{leader:key(eligible[0].actor),energy:configFor(eligible[0].actor).starting});
}
export async function removeLeaderIfMissing(combat){
  if(!runtime?.authority()||!combat?.started)return;
  const f=stateFor(combat);if(!f.leader||leaderCombatant(combat))return;
  await serialized(combat,async()=>{if(leaderCombatant(combat))return;const latest=stateFor(combat),temporary=combat.combatants.get(latest.temporary);
    if(temporary)await runtime.remove(temporary);await write(combat,{});});
}
export async function recover(combat){
  if(!runtime?.authority()||!combat?.started)return;
  const f=stateFor(combat);
  if(f.phase==="animating")await write(combat,{...f,phase:"charging",energy:f.forced?f.restoreEnergy:ENERGY_MAX,forced:false,restoreEnergy:0,serial:""});
  else if(f.phase==="turn"&&!combat.combatants.get(f.temporary))await write(combat,{...f,phase:"chorus",temporary:""});
}
export async function socket(payload){
  if(!payload?.type?.startsWith("finality"))return false;
  const combat=game.combats.get(payload.combatId);
  if(payload.type==="finalityDamageMark"&&game.users.get(payload.sourceUserId)?.isGM)receiveDamageMark(payload,combat);
  if(payload.type==="finalityClock"&&game.users.get(payload.sourceUserId)?.isGM&&game.user.id!==payload.sourceUserId&&combat?.id===game.combat?.id)playClock(payload);
  if(payload.type==="finalityCancelClock"&&game.users.get(payload.sourceUserId)?.isGM&&game.user.id!==payload.sourceUserId&&combat?.id===game.combat?.id)stopClock(payload.serial);
  if(payload.type==="finalityActivate"&&runtime?.authority())await activate(combat,payload.actorUuid,payload.sourceUserId);
  if(payload.type==="finalityComplete"&&runtime?.authority())await complete(combat,payload.temporaryId,payload.sourceUserId);
  return true;
}
export function bindSheetControls(root,actor){
  for(const button of root?.querySelectorAll?.('[data-action="open-finality-settings"]')??[]){
    if(button.dataset.finalityBound)continue;button.dataset.finalityBound="true";
    button.addEventListener("click",event=>{event.preventDefault();openConfig(actor);});
  }
}
export function openConfig(actor){
  if(!game.user.isGM)return;
  const c=configFor(actor), combat=game.combat, f=stateFor(combat), selected=isLeader(actor,combat);
  const input=(name,label,type="text",min="",max="")=>`<label>${label}<input name="${name}" type="${type}" value="${esc(c[name])}" ${min!==""?`min="${min}" max="${max}"`:""}></label>`;
  const content=`<form class="tsru-finality-config"><label><input type="checkbox" name="eligible" ${c.eligible?"checked":""}> Eligible to become Finality Leader</label><div data-finality-preview>${clockPreview(actor,c)}</div><div class="tsru-finality-grid">${input("portrait","Clock portrait")}<button type="button" data-pick="portrait"><i class="fas fa-file-image"></i> Browse</button>${input("icon","Skill bubble art")}<button type="button" data-pick="icon"><i class="fas fa-file-image"></i> Browse</button>${input("x","Portrait X (%)","number",0,100)}${input("y","Portrait Y (%)","number",0,100)}${input("zoom","Zoom (%)","number",50,400)}${input("starting","Starting Energy","number",0,1000)}<label>Energy generation<select name="gainMode">${[["manual","Manual"],["weakness","Weakness hit"],["toughness","Per 10 Toughness reduced"]].map(([v,l])=>`<option value="${v}" ${c.gainMode===v?"selected":""}>${l}</option>`).join("")}</select></label>${input("gain","Energy per qualifying event","number",0,1000)}${input("rounds","Chorus cycles","number",1,10)}</div><label>Finality Action text<textarea name="text" rows="5">${esc(c.text)}</textarea></label><button type="button" data-clock-play><i class="fas fa-play"></i> Play clock preview</button>${combat?.started?`<fieldset><legend>Current Combat</legend><p>${selected?"This Actor is the Finality Leader.":"Assign this Actor as leader."}</p><button type="button" data-set-leader>${selected?"Clear leader":"Save and make leader"}</button>${selected?`<label>Energy <input type="number" min="0" max="1000" name="currentEnergy" value="${f.energy}"></label><button type="button" data-set-energy>Set Energy</button>`:""}</fieldset>`:""}</form>`;
  const read=html=>{const form=(html.jquery?html[0]:html).querySelector(".tsru-finality-config");const data=new FormData(form);return normalizeConfig({...Object.fromEntries(data),eligible:form.elements.eligible.checked});};
  const save=async html=>actor.setFlag(ID,CONFIG,read(html));
  const dialog=new Dialog({title:`Finality — ${actor.name}`,content,buttons:{save:{label:"Save",callback:save},cancel:{label:"Cancel"}},render:html=>{
    const root=html.jquery?html[0]:html;
    const refresh=()=>{root.querySelector("[data-finality-preview]").innerHTML=clockPreview(actor,read(html));};
    root.querySelector(".tsru-finality-config").addEventListener("input",refresh);
    root.querySelectorAll("[data-pick]").forEach(button=>button.onclick=()=>{const field=root.querySelector(`[name="${button.dataset.pick}"]`);new FilePicker({type:"image",current:field.value,callback:path=>{field.value=path;refresh();}}).browse();});
    root.querySelector("[data-clock-play]").onclick=()=>{const draft=read(html);playClock({...draft,portrait:portraitImage(actor,draft),serial:"preview",startedAt:Date.now()},{preview:true,host:document.body});};
    const sel=root.querySelector("[data-set-leader]");if(sel)sel.onclick=async()=>{try{await save(html);await selectLeader(actor);dialog.close();}catch(e){ui.notifications.error(e.message);}};
    const energy=root.querySelector("[data-set-energy]");if(energy)energy.onclick=async()=>{try{await setEnergy(game.combat,root.querySelector("[name=currentEnergy]").value);ui.notifications.info("Finality Energy updated.");}catch(e){ui.notifications.error(e.message);}};
  }},{width:600,height:"auto",resizable:true});
  dialog.render(true);return dialog;
}
